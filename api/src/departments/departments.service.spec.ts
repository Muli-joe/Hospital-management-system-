import { ConflictException, NotFoundException } from '@nestjs/common';
import { DepartmentsService } from './departments.service';

describe('DepartmentsService', () => {
  let service: DepartmentsService;
  const prisma = {
    department: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
    user: { count: jest.fn() },
    consultation: { count: jest.fn() },
  };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new DepartmentsService(prisma as any);
  });

  const decimal = (n: number) => ({ valueOf: () => String(n), toString: () => String(n) });

  it('findAll returns fee as a plain number', async () => {
    prisma.department.findMany.mockResolvedValue([{ id: 1, name: 'General', description: null, fee: decimal(500) }]);
    const result = await service.findAll();
    expect(result[0].fee).toBe(500);
    expect(typeof result[0].fee).toBe('number');
  });

  it('findOne throws 404 when missing', async () => {
    prisma.department.findUnique.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('create trims the name and maps a duplicate name to 409', async () => {
    prisma.department.create.mockRejectedValue({ code: 'P2002' });
    await expect(service.create({ name: '  Pediatrics ', fee: 700 })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.department.create.mock.calls[0][0].data.name).toBe('Pediatrics');
  });

  it('update maps a missing row to 404', async () => {
    prisma.department.update.mockRejectedValue({ code: 'P2025' });
    await expect(service.update(5, { fee: 900 })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('remove is blocked while doctors are assigned', async () => {
    prisma.department.findUnique.mockResolvedValue({ id: 1 });
    prisma.user.count.mockResolvedValue(2);
    prisma.consultation.count.mockResolvedValue(0);
    await expect(service.remove(1)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.department.delete).not.toHaveBeenCalled();
  });

  it('remove is blocked while consultations exist', async () => {
    prisma.department.findUnique.mockResolvedValue({ id: 1 });
    prisma.user.count.mockResolvedValue(0);
    prisma.consultation.count.mockResolvedValue(3);
    await expect(service.remove(1)).rejects.toBeInstanceOf(ConflictException);
  });

  it('remove deletes an unused department', async () => {
    prisma.department.findUnique.mockResolvedValue({ id: 1 });
    prisma.user.count.mockResolvedValue(0);
    prisma.consultation.count.mockResolvedValue(0);
    await service.remove(1);
    expect(prisma.department.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });

  it('remove throws 404 for an unknown department', async () => {
    prisma.department.findUnique.mockResolvedValue(null);
    await expect(service.remove(42)).rejects.toBeInstanceOf(NotFoundException);
  });
});
