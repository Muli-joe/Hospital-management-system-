
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ConsultationStatus,
  PaymentStatus,
  Prisma,
  Role,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateConsultationDto } from './dto/create-consultation.dto';
import { QueueQueryDto } from './dto/queue-query.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { UpdateCallLinkDto } from './dto/update-call-link.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

export interface AuthUser {
  id: number;
  role: Role | string;
}

const S = ConsultationStatus;

export const TRANSITIONS: Record<ConsultationStatus, ConsultationStatus[]> = {
  [S.OPEN]: [S.IN_PROGRESS, S.CANCELLED],
  [S.IN_PROGRESS]: [S.PHYSICAL_VISIT_RECOMMENDED, S.COMPLETED, S.CANCELLED],
  [S.PHYSICAL_VISIT_RECOMMENDED]: [S.COMPLETED, S.CANCELLED],
  [S.COMPLETED]: [],
  [S.CANCELLED]: [],
};

export function canTransition(
  from: ConsultationStatus,
  to: ConsultationStatus,
): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

const INCLUDE = {
  department: { select: { id: true, name: true } },
  patient: { select: { id: true, name: true } },
  doctor: { select: { id: true, name: true, specialty: true } },
  payment: { select: { id: true, status: true } },
} satisfies Prisma.ConsultationInclude;

@Injectable()
export class ConsultationsService {
  constructor(private readonly prisma: PrismaService) {}

  private isParticipant(
    c: { patientId: number; doctorId: number | null },
    user: AuthUser,
  ) {
    return c.patientId === user.id || c.doctorId === user.id;
  }

  private async assertCanClaim(doctorId: number, departmentId: number) {
    const doctor = await this.prisma.user.findUnique({
      where: { id: doctorId },
      select: { verified: true, departmentId: true },
    });

    if (!doctor?.verified) {
      throw new ForbiddenException('Your doctor account is not verified yet');
    }

    if (doctor.departmentId !== departmentId) {
      throw new ForbiddenException(
        'This consultation belongs to another department',
      );
    }
  }

  private async load(id: number) {
    const c = await this.prisma.consultation.findUnique({
      where: { id },
      include: { payment: { select: { id: true, status: true } } },
    });

    if (!c) {
      throw new NotFoundException('Consultation not found');
    }

    return c;
  }

  private assertPaid(c: { payment: { status: PaymentStatus } | null }) {
    if (c.payment?.status !== PaymentStatus.PAID) {
      throw new ForbiddenException(
        'Payment must be confirmed before the doctor can proceed',
      );
    }
  }

  // ---------- intake ----------

  async create(user: AuthUser, dto: CreateConsultationDto) {
    const department = await this.prisma.department.findUnique({
      where: { id: dto.departmentId },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    return this.prisma.consultation.create({
      data: {
        symptoms: dto.symptoms,
        departmentId: department.id,
        patientId: user.id,
      },
      include: INCLUDE,
    });
  }

  // ---------- lists ----------

  async findMine(user: AuthUser) {
    const where =
      user.role === Role.DOCTOR
        ? { doctorId: user.id }
        : { patientId: user.id };

    return this.prisma.consultation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: INCLUDE,
    });
  }

  // Doctors see their own active cases and paid, unclaimed cases
  // belonging to their department.
  async queue(user: AuthUser, query: QueueQueryDto) {
    const doctor = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { verified: true, departmentId: true },
    });

    if (!doctor?.verified) {
      throw new ForbiddenException('Your doctor account is not verified yet');
    }

    const mine: Prisma.ConsultationWhereInput = {
      doctorId: user.id,
      status: { notIn: [S.COMPLETED, S.CANCELLED] },
    };

    const open: Prisma.ConsultationWhereInput[] =
      doctor.departmentId != null
        ? [
            {
              doctorId: null,
              status: S.OPEN,
              departmentId: doctor.departmentId,
              payment: { is: { status: PaymentStatus.PAID } },
            },
          ]
        : [];

    const where: Prisma.ConsultationWhereInput = {
      OR: [mine, ...open],
      ...(query.payment
        ? { payment: { is: { status: query.payment } } }
        : {}),
    };

    return this.prisma.consultation.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: INCLUDE,
    });
  }

  // ---------- one consultation ----------

  async findOne(id: number, user: AuthUser) {
    const c = await this.prisma.consultation.findUnique({
      where: { id },
      include: INCLUDE,
    });

    if (!c) {
      throw new NotFoundException('Consultation not found');
    }

    if (this.isParticipant(c, user)) {
      return c;
    }

    // A doctor can preview only a paid, unclaimed case
    // in their verified department.
    if (
      user.role === Role.DOCTOR &&
      c.doctorId === null &&
      c.status === S.OPEN
    ) {
      this.assertPaid(c);
      await this.assertCanClaim(user.id, c.departmentId);
      return c;
    }

    throw new ForbiddenException(
      'You do not have access to this consultation',
    );
  }

  // ---------- messages ----------

  async getMessages(id: number, user: AuthUser) {
    const c = await this.load(id);

    if (!this.isParticipant(c, user)) {
      throw new ForbiddenException(
        'You do not have access to this consultation',
      );
    }

    return this.prisma.message.findMany({
      where: { consultationId: id },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });
  }

  async sendMessage(id: number, user: AuthUser, dto: SendMessageDto) {
    const c = await this.load(id);

    if (!this.isParticipant(c, user)) {
      throw new ForbiddenException(
        'You do not have access to this consultation',
      );
    }

    if (
      c.status === S.COMPLETED ||
      c.status === S.CANCELLED
    ) {
      throw new BadRequestException('This consultation is closed');
    }

    // Patients may send information while arranging payment.
    // Doctors may respond only after payment is confirmed.
    if (user.role === Role.DOCTOR) {
      this.assertPaid(c);
    }

    return this.prisma.message.create({
      data: {
        content: dto.content,
        consultationId: id,
        senderId: user.id,
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });
  }

  // ---------- status ----------

  async updateStatus(
    id: number,
    user: AuthUser,
    dto: UpdateStatusDto,
  ) {
    const c = await this.load(id);
    const to = dto.status;

    if (user.role === Role.PATIENT) {
      if (c.patientId !== user.id) {
        throw new ForbiddenException(
          'You do not have access to this consultation',
        );
      }

      if (to !== S.CANCELLED || c.status !== S.OPEN) {
        throw new ForbiddenException(
          'Patients can only cancel an open consultation',
        );
      }
    } else if (user.role === Role.DOCTOR) {
      if (c.doctorId === null) {
        // Claiming an unassigned case requires confirmed payment.
        if (c.status !== S.OPEN || to !== S.IN_PROGRESS) {
          throw new ForbiddenException(
            'Start the consultation before changing its status',
          );
        }

        this.assertPaid(c);
        await this.assertCanClaim(user.id, c.departmentId);

        const result = await this.prisma.consultation.updateMany({
          where: {
            id,
            doctorId: null,
            status: S.OPEN,
            payment: { is: { status: PaymentStatus.PAID } },
          },
          data: {
            doctorId: user.id,
            status: S.IN_PROGRESS,
          },
        });

        if (result.count === 0) {
          throw new ConflictException(
            'This consultation may already have been taken or its payment is not confirmed',
          );
        }

        return this.prisma.consultation.findUnique({
          where: { id },
          include: INCLUDE,
        });
      }

      if (c.doctorId !== user.id) {
        throw new ForbiddenException(
          'This consultation is assigned to another doctor',
        );
      }

      this.assertPaid(c);
    } else {
      throw new ForbiddenException(
        'You cannot change a consultation status',
      );
    }

    if (!canTransition(c.status, to)) {
      throw new BadRequestException(
        `Cannot change a ${c.status} consultation to ${to}`,
      );
    }

    return this.prisma.consultation.update({
      where: { id },
      data: { status: to },
      include: INCLUDE,
    });
  }

  // ---------- virtual call link ----------

  private assertAssignedDoctor(c: { doctorId: number | null }, user: AuthUser) {
    if (user.role !== Role.DOCTOR || c.doctorId !== user.id) {
      throw new ForbiddenException('Only the assigned doctor can manage the call link');
    }
  }

  async setCallLink(id: number, user: AuthUser, dto: UpdateCallLinkDto) {
    const c = await this.load(id);
    this.assertAssignedDoctor(c, user);
    if (c.status !== S.IN_PROGRESS) {
      throw new BadRequestException('A call link can only be added while the consultation is in progress');
    }
    return this.prisma.consultation.update({
      where: { id },
      data: { virtualCallLink: dto.virtualCallLink },
      include: INCLUDE,
    });
  }

  async clearCallLink(id: number, user: AuthUser) {
    const c = await this.load(id);
    this.assertAssignedDoctor(c, user);
    return this.prisma.consultation.update({
      where: { id },
      data: { virtualCallLink: null },
      include: INCLUDE,
    });
  }
}
