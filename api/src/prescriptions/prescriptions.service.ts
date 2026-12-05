import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConsultationStatus, Prisma, Role } from '@prisma/client';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';

export interface CodeRecord {
  consultationId: number;
  doctorId: number;
  patientId: number;
  medications: unknown;
  notes?: string | null;
  issuedAt: Date;
}

export interface AuthUser {
  id: number;
  role: Role | string;
}

// Code format: <8 hex salt>-<16 hex HMAC>, e.g. A1B2C3D4-0F1E2D3C4B5A6978
export const CODE_PATTERN = /^[A-F0-9]{8}-[A-F0-9]{16}$/;

// JSON with sorted keys, so the same record always serialises the same way.
// Postgres jsonb does not keep key order, so a plain JSON.stringify is not safe.
export function canonicalStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

// Deterministic for the same record, salt and secret.
export function generateVerificationCode(record: CodeRecord, salt: string, secret: string): string {
  const payload = canonicalStringify({
    consultationId: record.consultationId,
    doctorId: record.doctorId,
    patientId: record.patientId,
    medications: record.medications,
    notes: record.notes ?? '',
    issuedAt: record.issuedAt.toISOString(),
    salt,
  });
  const mac = createHmac('sha256', secret).update(payload).digest('hex').toUpperCase().slice(0, 16);
  return `${salt}-${mac}`;
}

@Injectable()
export class PrescriptionsService {
  constructor(private prisma: PrismaService) {}

  private secret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new InternalServerErrorException('Server is not configured for prescriptions');
    return secret;
  }

  // Doctor-only (enforced in the controller). Only the assigned doctor may issue.
  async issue(doctor: AuthUser, dto: CreatePrescriptionDto) {
    const consultation = await this.prisma.consultation.findUnique({
      where: { id: dto.consultationId },
    });
    if (!consultation) throw new NotFoundException('Consultation not found');
    if (consultation.doctorId !== doctor.id) {
      throw new ForbiddenException('Only the assigned doctor can issue a prescription');
    }
    if (
      consultation.status === ConsultationStatus.PENDING_PAYMENT ||
      consultation.status === ConsultationStatus.CANCELLED
    ) {
      throw new BadRequestException('A prescription cannot be issued for this consultation');
    }

    const medications = dto.medications.map((m) => ({
      name: m.name,
      dosage: m.dosage,
      frequency: m.frequency,
      duration: m.duration,
    }));
    const issuedAt = new Date();
    const salt = randomBytes(4).toString('hex').toUpperCase();
    const code = generateVerificationCode(
      {
        consultationId: consultation.id,
        doctorId: doctor.id,
        patientId: consultation.patientId,
        medications,
        notes: dto.notes,
        issuedAt,
      },
      salt,
      this.secret(),
    );

    return this.prisma.prescription.create({
      data: {
        code,
        consultationId: consultation.id,
        doctorId: doctor.id,
        patientId: consultation.patientId,
        medications: medications as Prisma.InputJsonValue,
        notes: dto.notes,
        createdAt: issuedAt,
      },
    });
  }

  // Patients see their own, doctors see the ones they issued.
  async findMine(user: AuthUser) {
    const where = user.role === Role.DOCTOR ? { doctorId: user.id } : { patientId: user.id };
    return this.prisma.prescription.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { doctor: { select: { id: true, fullName: true, specialty: true } } },
    });
  }

  async findOne(id: number, user: AuthUser) {
    const prescription = await this.prisma.prescription.findUnique({
      where: { id },
      include: {
        doctor: { select: { id: true, fullName: true, specialty: true } },
        patient: { select: { id: true, fullName: true } },
      },
    });
    if (!prescription) throw new NotFoundException('Prescription not found');
    if (prescription.patientId !== user.id && prescription.doctorId !== user.id) {
      throw new ForbiddenException('You do not have access to this prescription');
    }
    return prescription;
  }

  // Public. Returns minimal, non-sensitive data. Unknown, malformed or tampered codes all
  // give the same 404 so the endpoint reveals nothing.
  async verify(code: string) {
    const invalid = () => new NotFoundException({ valid: false, message: 'Prescription not found' });
    const normalised = (code || '').trim().toUpperCase();
    if (!CODE_PATTERN.test(normalised)) throw invalid();

    const record = await this.prisma.prescription.findUnique({
      where: { code: normalised },
      include: {
        doctor: { select: { fullName: true } },
        consultation: { select: { department: { select: { name: true } } } },
      },
    });
    if (!record) throw invalid();

    // Recompute from the stored record to detect tampering in the database.
    const salt = normalised.split('-')[0];
    const expected = generateVerificationCode(
      {
        consultationId: record.consultationId,
        doctorId: record.doctorId,
        patientId: record.patientId,
        medications: record.medications,
        notes: record.notes,
        issuedAt: record.createdAt,
      },
      salt,
      this.secret(),
    );
    const a = Buffer.from(expected);
    const b = Buffer.from(normalised);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw invalid();

    return {
      valid: true,
      issuedAt: record.createdAt,
      doctorName: record.doctor.fullName,
      department: record.consultation.department.name,
    };
  }

  // Prescriptions are immutable: there is intentionally no update or delete method.
}
