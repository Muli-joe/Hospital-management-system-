import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PaymentsService } from './payments.service';

describe('PaymentsService simulatePaid (demo only)', () => {
  let prisma: any;
  let service: PaymentsService;

  beforeEach(() => {
    process.env.PAYMENT_WEBHOOK_SECRET = 'hook-secret';
    process.env.ALLOW_PAYMENT_SIMULATION = 'true';
    prisma = { payment: { findUnique: jest.fn(), updateMany: jest.fn() } };
    service = new PaymentsService(prisma);
  });

  afterAll(() => {
    delete process.env.ALLOW_PAYMENT_SIMULATION;
  });

  it('is disabled unless the flag is true', async () => {
    process.env.ALLOW_PAYMENT_SIMULATION = 'false';
    await expect(service.simulatePaid(1, { id: 3, role: 'PATIENT' })).rejects.toThrow(NotFoundException);
    expect(prisma.payment.findUnique).not.toHaveBeenCalled();
  });

  it('404 for an unknown payment', async () => {
    prisma.payment.findUnique.mockResolvedValue(null);
    await expect(service.simulatePaid(1, { id: 3, role: 'PATIENT' })).rejects.toThrow(NotFoundException);
  });

  it('403 for someone else payment', async () => {
    prisma.payment.findUnique.mockResolvedValue({ id: 1, reference: 'PAY-X', consultation: { patientId: 99 } });
    await expect(service.simulatePaid(1, { id: 3, role: 'PATIENT' })).rejects.toThrow(ForbiddenException);
  });

  it('marks the owner payment as PAID', async () => {
    prisma.payment.findUnique
      .mockResolvedValueOnce({ id: 1, reference: 'PAY-X', status: 'PENDING', consultation: { patientId: 3 } })
      .mockResolvedValueOnce({ id: 1, reference: 'PAY-X', status: 'PENDING' });
    prisma.payment.updateMany.mockResolvedValue({ count: 1 });
    await expect(service.simulatePaid(1, { id: 3, role: 'PATIENT' })).resolves.toEqual({
      received: true,
      status: 'PAID',
      duplicate: false,
    });
  });
});
