import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConsultationStatus, PaymentStatus, Prisma, Role } from '@prisma/client';
import { randomBytes, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { PaymentCallbackDto } from './dto/payment-callback.dto';

export interface AuthUser {
  id: number;
  role: Role | string;
}

// The only allowed status changes: PENDING -> PAID and PENDING -> FAILED.
export function canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return from === PaymentStatus.PENDING && (to === PaymentStatus.PAID || to === PaymentStatus.FAILED);
}

function newReference(): string {
  return `PAY-${randomBytes(8).toString('hex').toUpperCase()}`;
}

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  // Patient starts a payment for their own consultation, at the department fee.
  async initiate(user: AuthUser, dto: InitiatePaymentDto) {
    const consultation = await this.prisma.consultation.findUnique({
      where: { id: dto.consultationId },
      include: { department: { select: { fee: true } }, payment: true },
    });
    if (!consultation) throw new NotFoundException('Consultation not found');
    if (consultation.patientId !== user.id) {
      throw new ForbiddenException('You can only pay for your own consultations');
    }
    if (consultation.status === ConsultationStatus.CANCELLED) {
      throw new BadRequestException('This consultation was cancelled');
    }

    const existing = consultation.payment;
    if (existing) {
      if (existing.status === PaymentStatus.PAID) {
        throw new ConflictException('This consultation is already paid');
      }
      if (existing.status === PaymentStatus.PENDING) return existing; // idempotent
      // FAILED: retry with a fresh reference on the same row.
      return this.prisma.payment.update({
        where: { id: existing.id },
        data: {
          reference: newReference(),
          status: PaymentStatus.PENDING,
          amount: consultation.department.fee,
        },
      });
    }

    try {
      return await this.prisma.payment.create({
        data: {
          reference: newReference(),
          amount: consultation.department.fee,
          consultationId: consultation.id,
        },
      });
    } catch (e) {
      // Two simultaneous initiates: the unique consultationId makes the second one fail.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const payment = await this.prisma.payment.findUnique({ where: { consultationId: consultation.id } });
        if (payment) return payment;
      }
      throw e;
    }
  }

  // The patient who owns it, the assigned doctor, or an admin.
  async getStatus(id: number, user: AuthUser) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: { consultation: { select: { patientId: true, doctorId: true } } },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    const allowed =
      user.role === Role.ADMIN ||
      payment.consultation.patientId === user.id ||
      payment.consultation.doctorId === user.id;
    if (!allowed) throw new ForbiddenException('You do not have access to this payment');

    return {
      id: payment.id,
      reference: payment.reference,
      amount: payment.amount,
      status: payment.status,
      consultationId: payment.consultationId,
      updatedAt: payment.updatedAt,
    };
  }

  private checkSecret(provided?: string) {
    const expected = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!expected || !provided) throw new UnauthorizedException('Invalid webhook secret');
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid webhook secret');
    }
  }

  // Public webhook, protected by a shared secret. Safe to receive more than once.
  async handleCallback(secret: string | undefined, dto: PaymentCallbackDto) {
    this.checkSecret(secret);

    const payment = await this.prisma.payment.findUnique({ where: { reference: dto.reference } });
    if (!payment) throw new NotFoundException('Unknown payment reference');

    // Duplicate delivery: same outcome already recorded, nothing to change.
    if (payment.status === dto.status) {
      return { received: true, status: payment.status, duplicate: true };
    }
    if (!canTransition(payment.status, dto.status)) {
      throw new ConflictException(`Cannot change a ${payment.status} payment to ${dto.status}`);
    }

    // Only update if it is still PENDING, so two parallel callbacks cannot both win.
    const result = await this.prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: { status: dto.status },
    });
    if (result.count === 0) {
      const current = await this.prisma.payment.findUnique({ where: { id: payment.id } });
      if (current && current.status === dto.status) {
        return { received: true, status: current.status, duplicate: true };
      }
      throw new ConflictException('Payment was already updated');
    }
    return { received: true, status: dto.status, duplicate: false };
  }

  // DEMO ONLY. Lets a patient mark their own payment as paid. Off unless ALLOW_PAYMENT_SIMULATION=true.
  async simulatePaid(id: number, user: AuthUser) {
    if (process.env.ALLOW_PAYMENT_SIMULATION !== 'true') throw new NotFoundException('Not found');

    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: { consultation: { select: { patientId: true } } },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.consultation.patientId !== user.id) {
      throw new ForbiddenException('You can only pay for your own consultations');
    }
    // Same idempotent transition rules as the real webhook.
    return this.handleCallback(process.env.PAYMENT_WEBHOOK_SECRET, {
      reference: payment.reference,
      status: PaymentStatus.PAID,
    });
  }
}
