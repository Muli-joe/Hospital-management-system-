
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  ConsultationStatus,
  PaymentStatus,
  Role,
} from '@prisma/client';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';

export interface CodeRecord {
  consultationId: number;
  doctorId: number;
  patientId: number;
  medication: string;
  dosage: string;
  instructions?: string | null;
  issuedAt: Date;
}

export interface AuthUser {
  id: number;
  role: Role | string;
}

export const CODE_PATTERN = /^[A-F0-9]{8}-[A-F0-9]{16}$/;

export function canonicalStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;

    return `{${Object.keys(obj)
      .sort()
      .map(
        (k) =>
          `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`,
      )
      .join(',')}}`;
  }

  return JSON.stringify(value ?? null);
}

export function generateVerificationCode(
  record: CodeRecord,
  salt: string,
  secret: string,
): string {
  const payload = canonicalStringify({
    consultationId: record.consultationId,
    doctorId: record.doctorId,
    patientId: record.patientId,
    medication: record.medication,
    dosage: record.dosage,
    instructions: record.instructions ?? '',
    issuedAt: record.issuedAt.toISOString(),
    salt,
  });

  const mac = createHmac('sha256', secret)
    .update(payload)
    .digest('hex')
    .toUpperCase()
    .slice(0, 16);

  return `${salt}-${mac}`;
}

@Injectable()
export class PrescriptionsService {
  constructor(private prisma: PrismaService) {}

  private secret(): string {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new InternalServerErrorException(
        'Server is not configured for prescriptions',
      );
    }

    return secret;
  }

  // Doctor-only. Only the assigned doctor may issue,
  // and payment must be confirmed.
  async issue(doctor: AuthUser, dto: CreatePrescriptionDto) {
    const consultation = await this.prisma.consultation.findUnique({
      where: { id: dto.consultationId },
      include: {
        payment: { select: { status: true } },
      },
    });

    if (!consultation) {
      throw new NotFoundException('Consultation not found');
    }

    if (consultation.doctorId !== doctor.id) {
      throw new ForbiddenException(
        'Only the assigned doctor can issue a prescription',
      );
    }

    if (consultation.status === ConsultationStatus.CANCELLED) {
      throw new BadRequestException(
        'A prescription cannot be issued for a cancelled consultation',
      );
    }

    if (consultation.payment?.status !== PaymentStatus.PAID) {
      throw new ForbiddenException(
        'Payment must be confirmed before issuing a prescription',
      );
    }

    const issuedAt = new Date();
    const salt = randomBytes(4).toString('hex').toUpperCase();

    const verificationCode = generateVerificationCode(
      {
        consultationId: consultation.id,
        doctorId: doctor.id,
        patientId: consultation.patientId,
        medication: dto.medication,
        dosage: dto.dosage,
        instructions: dto.instructions,
        issuedAt,
      },
      salt,
      this.secret(),
    );

    return this.prisma.prescription.create({
      data: {
        verificationCode,
        consultationId: consultation.id,
        doctorId: doctor.id,
        medication: dto.medication,
        dosage: dto.dosage,
        instructions: dto.instructions,
        issuedAt,
      },
    });
  }

  // Patients see their own prescriptions; doctors see the ones they issued.
  async findMine(user: AuthUser) {
    const where =
      user.role === Role.DOCTOR
        ? { doctorId: user.id }
        : { consultation: { patientId: user.id } };

    return this.prisma.prescription.findMany({
      where,
      orderBy: { issuedAt: 'desc' },
      include: {
        doctor: { select: { id: true, name: true } },
      },
    });
  }

  async findOne(id: number, user: AuthUser) {
    const prescription = await this.prisma.prescription.findUnique({
      where: { id },
      include: {
        doctor: { select: { id: true, name: true } },
        consultation: {
          select: {
            patientId: true,
            patient: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!prescription) {
      throw new NotFoundException('Prescription not found');
    }

    if (
      prescription.consultation.patientId !== user.id &&
      prescription.doctorId !== user.id
    ) {
      throw new ForbiddenException(
        'You do not have access to this prescription',
      );
    }

    return prescription;
  }

  // Public verification endpoint. Returns minimal, non-sensitive data.
  async verify(code: string) {
    const invalid = () =>
      new NotFoundException({
        valid: false,
        message: 'Prescription not found',
      });

    const normalised = (code || '').trim().toUpperCase();

    if (!CODE_PATTERN.test(normalised)) {
      throw invalid();
    }

    const record = await this.prisma.prescription.findUnique({
      where: { verificationCode: normalised },
      include: {
        doctor: { select: { name: true } },
        consultation: {
          select: {
            patientId: true,
            department: { select: { name: true } },
          },
        },
      },
    });

    if (!record) {
      throw invalid();
    }

    const salt = normalised.split('-')[0];

    const expected = generateVerificationCode(
      {
        consultationId: record.consultationId,
        doctorId: record.doctorId,
        patientId: record.consultation.patientId,
        medication: record.medication,
        dosage: record.dosage,
        instructions: record.instructions,
        issuedAt: record.issuedAt,
      },
      salt,
      this.secret(),
    );

    const a = Buffer.from(expected);
    const b = Buffer.from(normalised);

    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw invalid();
    }

    return {
      valid: true,
      issuedAt: record.issuedAt,
      doctorName: record.doctor.name,
      department: record.consultation.department.name,
    };
  }

  // Prescriptions are immutable: no update or delete method.
}
