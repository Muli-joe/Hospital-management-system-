import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let prisma: any;
  let service: AdminService;

  beforeEach(() => {
    prisma = {
      user: { findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn().mockResolvedValue({}) },
      department: { findUnique: jest.fn(), findMany: jest.fn() },
      payment: { findMany: jest.fn(), groupBy: jest.fn() },
      consultation: { groupBy: jest.fn() },
    };
    service = new AdminService(prisma);
  });

  describe('listDoctors', () => {
    it('lists only doctors', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      await service.listDoctors();
      expect(prisma.user.findMany.mock.calls[0][0].where).toEqual({ role: 'DOCTOR' });
    });
  });

  describe('setVerified', () => {
    it('404 for an unknown user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.setVerified(1, true)).rejects.toThrow(NotFoundException);
    });
    it('400 for a non-doctor account', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, role: 'PATIENT' });
      await expect(service.setVerified(1, true)).rejects.toThrow(BadRequestException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
    it('verifies and un-verifies a doctor', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, role: 'DOCTOR' });
      await service.setVerified(1, true);
      expect(prisma.user.update.mock.calls[0][0].data).toEqual({ verified: true });
      await service.setVerified(1, false);
      expect(prisma.user.update.mock.calls[1][0].data).toEqual({ verified: false });
    });
  });

  describe('setDepartment', () => {
    it('400 for a non-doctor account', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, role: 'ADMIN' });
      await expect(service.setDepartment(1, 2)).rejects.toThrow(BadRequestException);
    });
    it('404 for an unknown department', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, role: 'DOCTOR' });
      prisma.department.findUnique.mockResolvedValue(null);
      await expect(service.setDepartment(1, 99)).rejects.toThrow(NotFoundException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
    it('assigns a department', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, role: 'DOCTOR' });
      prisma.department.findUnique.mockResolvedValue({ id: 2 });
      await service.setDepartment(1, 2);
      expect(prisma.user.update.mock.calls[0][0].data).toEqual({ departmentId: 2 });
    });
    it('removes the department with null, without looking one up', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, role: 'DOCTOR' });
      await service.setDepartment(1, null);
      expect(prisma.department.findUnique).not.toHaveBeenCalled();
      expect(prisma.user.update.mock.calls[0][0].data).toEqual({ departmentId: null });
    });
  });

  describe('listPayments', () => {
    const row = {
      id: 1,
      reference: 'PAY-X',
      amount: '500.00',
      status: 'PAID',
      consultationId: 4,
      createdAt: new Date('2026-12-05T10:00:00Z'),
      updatedAt: new Date('2026-12-05T10:05:00Z'),
      consultation: { status: 'IN_PROGRESS', department: { name: 'General Medicine' }, patient: { name: 'Test Patient' }, doctor: null },
    };
    it('applies no filter by default and the status filter when given', async () => {
      prisma.payment.findMany.mockResolvedValue([]);
      await service.listPayments();
      expect(prisma.payment.findMany.mock.calls[0][0].where).toEqual({});
      await service.listPayments('PAID' as any);
      expect(prisma.payment.findMany.mock.calls[1][0].where).toEqual({ status: 'PAID' });
    });
    it('returns flat rows with a numeric amount and a null doctor when unassigned', async () => {
      prisma.payment.findMany.mockResolvedValue([row]);
      const [p] = await service.listPayments();
      expect(p).toMatchObject({
        reference: 'PAY-X',
        amount: 500,
        departmentName: 'General Medicine',
        patientName: 'Test Patient',
        doctorName: null,
        consultationStatus: 'IN_PROGRESS',
      });
    });
  });

  describe('metrics', () => {
    it('totals payments, revenue and escalations', async () => {
      prisma.payment.groupBy.mockResolvedValue([
        { status: 'PAID', _count: { _all: 2 }, _sum: { amount: 1500 } },
        { status: 'PENDING', _count: { _all: 1 }, _sum: { amount: 500 } },
      ]);
      prisma.consultation.groupBy
        .mockResolvedValueOnce([
          { status: 'OPEN', _count: { _all: 3 } },
          { status: 'PHYSICAL_VISIT_RECOMMENDED', _count: { _all: 1 } },
        ])
        .mockResolvedValueOnce([{ departmentId: 1, _count: { _all: 1 } }]);
      prisma.department.findMany.mockResolvedValue([{ id: 1, name: 'General Medicine' }]);

      const m = await service.metrics();
      expect(m.payments.totalCount).toBe(3);
      expect(m.payments.revenue).toBe(1500);
      expect(m.payments.byStatus.FAILED).toEqual({ count: 0, amount: 0 });
      expect(m.consultations.total).toBe(4);
      expect(m.consultations.byStatus.COMPLETED).toBe(0);
      expect(m.escalations.currentlyRecommended).toBe(1);
      expect(m.escalations.ratePercent).toBe(25);
      expect(m.escalations.byDepartment).toEqual([{ departmentId: 1, name: 'General Medicine', count: 1 }]);
    });
    it('handles an empty system', async () => {
      prisma.payment.groupBy.mockResolvedValue([]);
      prisma.consultation.groupBy.mockResolvedValue([]);
      prisma.department.findMany.mockResolvedValue([]);
      const m = await service.metrics();
      expect(m.payments.revenue).toBe(0);
      expect(m.escalations.ratePercent).toBe(0);
    });
  });
});
