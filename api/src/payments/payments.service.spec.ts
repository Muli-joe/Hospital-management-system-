import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { canTransition, PaymentsService } from './payments.service';

const SECRET = 'hook-secret';
const patient = { id: 3, role: 'PATIENT' };

describe('PaymentsService', () => {
  let prisma: any;
  let service: PaymentsService;

  beforeEach(() => {
    process.env.PAYMENT_WEBHOOK_SECRET = SECRET;
    prisma = {
      consultation: { findUnique: jest.fn() },
      payment: {
        create: jest.fn(),
        update: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
    };
    service = new PaymentsService(prisma);
  });

  describe('canTransition', () => {
    it('allows only PENDING -> PAID and PENDING -> FAILED', () => {
      expect(canTransition('PENDING', 'PAID')).toBe(true);
      expect(canTransition('PENDING', 'FAILED')).toBe(true);
      expect(canTransition('PAID', 'PENDING')).toBe(false);
      expect(canTransition('PAID', 'FAILED')).toBe(false);
      expect(canTransition('FAILED', 'PAID')).toBe(false);
      expect(canTransition('FAILED', 'PENDING')).toBe(false);
      expect(canTransition('PENDING', 'PENDING')).toBe(false);
    });
  });

  describe('initiate', () => {
    const consultation = (overrides = {}) => ({
      id: 1,
      patientId: 3,
      status: 'OPEN',
      department: { fee: 500 },
      payment: null,
      ...overrides,
    });

    it('404 when the consultation does not exist', async () => {
      prisma.consultation.findUnique.mockResolvedValue(null);
      await expect(service.initiate(patient, { consultationId: 1 })).rejects.toThrow(NotFoundException);
    });
    it('403 when paying for someone else consultation', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation({ patientId: 99 }));
      await expect(service.initiate(patient, { consultationId: 1 })).rejects.toThrow(ForbiddenException);
    });
    it('400 for a cancelled consultation', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation({ status: 'CANCELLED' }));
      await expect(service.initiate(patient, { consultationId: 1 })).rejects.toThrow(BadRequestException);
    });
    it('creates a PENDING payment at the department fee', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      prisma.payment.create.mockImplementation(({ data }) => Promise.resolve({ id: 7, status: 'PENDING', ...data }));
      const result = await service.initiate(patient, { consultationId: 1 });
      const data = prisma.payment.create.mock.calls[0][0].data;
      expect(data.amount).toBe(500);
      expect(data.reference).toMatch(/^PAY-[A-F0-9]{16}$/);
      expect(result.status).toBe('PENDING');
    });
    it('returns the existing PENDING payment instead of creating another', async () => {
      const existing = { id: 7, status: 'PENDING', reference: 'PAY-X' };
      prisma.consultation.findUnique.mockResolvedValue(consultation({ payment: existing }));
      await expect(service.initiate(patient, { consultationId: 1 })).resolves.toBe(existing);
      expect(prisma.payment.create).not.toHaveBeenCalled();
    });
    it('409 when the consultation is already paid', async () => {
      prisma.consultation.findUnique.mockResolvedValue(
        consultation({ payment: { id: 7, status: 'PAID', reference: 'PAY-X' } }),
      );
      await expect(service.initiate(patient, { consultationId: 1 })).rejects.toThrow(ConflictException);
    });
    it('retries a FAILED payment with a new reference', async () => {
      prisma.consultation.findUnique.mockResolvedValue(
        consultation({ payment: { id: 7, status: 'FAILED', reference: 'PAY-OLD' } }),
      );
      prisma.payment.update.mockImplementation(({ data }) => Promise.resolve({ id: 7, ...data }));
      const result = await service.initiate(patient, { consultationId: 1 });
      expect(result.status).toBe('PENDING');
      expect(result.reference).not.toBe('PAY-OLD');
    });
  });

  describe('getStatus', () => {
    const payment = { id: 1, reference: 'PAY-X', amount: 500, status: 'PAID', consultationId: 1, updatedAt: new Date(), consultation: { patientId: 3, doctorId: 2 } };
    it('allows the patient, the assigned doctor and an admin', async () => {
      prisma.payment.findUnique.mockResolvedValue(payment);
      await expect(service.getStatus(1, { id: 3, role: 'PATIENT' })).resolves.toMatchObject({ status: 'PAID' });
      await expect(service.getStatus(1, { id: 2, role: 'DOCTOR' })).resolves.toBeDefined();
      await expect(service.getStatus(1, { id: 50, role: 'ADMIN' })).resolves.toBeDefined();
    });
    it('blocks other users', async () => {
      prisma.payment.findUnique.mockResolvedValue(payment);
      await expect(service.getStatus(1, { id: 77, role: 'PATIENT' })).rejects.toThrow(ForbiddenException);
    });
  });

  describe('handleCallback', () => {
    const dto = { reference: 'PAY-X', status: 'PAID' as const };

    it('401 for a wrong or missing secret', async () => {
      await expect(service.handleCallback('wrong', dto)).rejects.toThrow(UnauthorizedException);
      await expect(service.handleCallback(undefined, dto)).rejects.toThrow(UnauthorizedException);
      expect(prisma.payment.findUnique).not.toHaveBeenCalled();
    });
    it('404 for an unknown reference', async () => {
      prisma.payment.findUnique.mockResolvedValue(null);
      await expect(service.handleCallback(SECRET, dto)).rejects.toThrow(NotFoundException);
    });
    it('moves PENDING to PAID', async () => {
      prisma.payment.findUnique.mockResolvedValue({ id: 1, status: 'PENDING' });
      prisma.payment.updateMany.mockResolvedValue({ count: 1 });
      await expect(service.handleCallback(SECRET, dto)).resolves.toEqual({ received: true, status: 'PAID', duplicate: false });
    });
    it('moves PENDING to FAILED', async () => {
      prisma.payment.findUnique.mockResolvedValue({ id: 1, status: 'PENDING' });
      prisma.payment.updateMany.mockResolvedValue({ count: 1 });
      await expect(service.handleCallback(SECRET, { reference: 'PAY-X', status: 'FAILED' })).resolves.toMatchObject({ status: 'FAILED' });
    });
    it('treats a duplicate PAID callback as a no-op (no double credit)', async () => {
      prisma.payment.findUnique.mockResolvedValue({ id: 1, status: 'PAID' });
      await expect(service.handleCallback(SECRET, dto)).resolves.toEqual({ received: true, status: 'PAID', duplicate: true });
      expect(prisma.payment.updateMany).not.toHaveBeenCalled();
    });
    it('rejects PAID -> FAILED and FAILED -> PAID with 409', async () => {
      prisma.payment.findUnique.mockResolvedValue({ id: 1, status: 'PAID' });
      await expect(service.handleCallback(SECRET, { reference: 'PAY-X', status: 'FAILED' })).rejects.toThrow(ConflictException);
      prisma.payment.findUnique.mockResolvedValue({ id: 1, status: 'FAILED' });
      await expect(service.handleCallback(SECRET, dto)).rejects.toThrow(ConflictException);
    });
    it('rejects PAID -> PENDING', async () => {
      prisma.payment.findUnique.mockResolvedValue({ id: 1, status: 'PAID' });
      await expect(service.handleCallback(SECRET, { reference: 'PAY-X', status: 'PENDING' })).rejects.toThrow(ConflictException);
    });
    it('handles a race where another callback already applied the same status', async () => {
      prisma.payment.findUnique
        .mockResolvedValueOnce({ id: 1, status: 'PENDING' })
        .mockResolvedValueOnce({ id: 1, status: 'PAID' });
      prisma.payment.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.handleCallback(SECRET, dto)).resolves.toMatchObject({ duplicate: true });
    });
  });
});
