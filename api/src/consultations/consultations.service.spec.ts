import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { canTransition, ConsultationsService } from './consultations.service';

const patient = { id: 3, role: 'PATIENT' };
const otherPatient = { id: 4, role: 'PATIENT' };
const doctor = { id: 2, role: 'DOCTOR' };
const otherDoctor = { id: 9, role: 'DOCTOR' };
const admin = { id: 1, role: 'ADMIN' };

const consultation = (o: any = {}) => ({
  id: 1,
  patientId: 3,
  doctorId: 2,
  departmentId: 1,
  status: 'IN_PROGRESS',
  ...o,
});

describe('ConsultationsService', () => {
  let prisma: any;
  let service: ConsultationsService;

  beforeEach(() => {
    prisma = {
      consultation: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
      department: { findUnique: jest.fn() },
      user: { findUnique: jest.fn() },
      message: { findMany: jest.fn(), create: jest.fn() },
    };
    service = new ConsultationsService(prisma);
  });

  describe('canTransition', () => {
    it('allows the valid moves', () => {
      expect(canTransition('OPEN', 'IN_PROGRESS')).toBe(true);
      expect(canTransition('OPEN', 'CANCELLED')).toBe(true);
      expect(canTransition('IN_PROGRESS', 'PHYSICAL_VISIT_RECOMMENDED')).toBe(true);
      expect(canTransition('IN_PROGRESS', 'COMPLETED')).toBe(true);
      expect(canTransition('PHYSICAL_VISIT_RECOMMENDED', 'COMPLETED')).toBe(true);
    });
    it('rejects invalid and final-state moves', () => {
      expect(canTransition('OPEN', 'COMPLETED')).toBe(false);
      expect(canTransition('OPEN', 'PHYSICAL_VISIT_RECOMMENDED')).toBe(false);
      expect(canTransition('COMPLETED', 'IN_PROGRESS')).toBe(false);
      expect(canTransition('CANCELLED', 'OPEN')).toBe(false);
      expect(canTransition('PHYSICAL_VISIT_RECOMMENDED', 'IN_PROGRESS')).toBe(false);
    });
  });

  describe('create', () => {
    it('404 for an unknown department', async () => {
      prisma.department.findUnique.mockResolvedValue(null);
      await expect(service.create(patient, { departmentId: 99, symptoms: 'cough' })).rejects.toThrow(NotFoundException);
    });
    it('creates the consultation for the logged-in patient', async () => {
      prisma.department.findUnique.mockResolvedValue({ id: 1 });
      prisma.consultation.create.mockResolvedValue({ id: 5 });
      await service.create(patient, { departmentId: 1, symptoms: 'cough' });
      expect(prisma.consultation.create.mock.calls[0][0].data).toEqual({
        symptoms: 'cough',
        departmentId: 1,
        patientId: 3,
      });
    });
  });

  describe('queue', () => {
    it('403 for an unverified doctor', async () => {
      prisma.user.findUnique.mockResolvedValue({ verified: false, departmentId: 1 });
      await expect(service.queue(doctor, {})).rejects.toThrow(ForbiddenException);
    });
    it('returns own active cases and unclaimed cases in the doctor department', async () => {
      prisma.user.findUnique.mockResolvedValue({ verified: true, departmentId: 1 });
      prisma.consultation.findMany.mockResolvedValue([]);
      await service.queue(doctor, {});
      const where = prisma.consultation.findMany.mock.calls[0][0].where;
      expect(where.OR).toHaveLength(2);
      expect(where.OR[0].doctorId).toBe(2);
      expect(where.OR[1]).toEqual({ doctorId: null, status: 'OPEN', departmentId: 1 });
      expect(where.payment).toBeUndefined();
    });
    it('filters by payment status', async () => {
      prisma.user.findUnique.mockResolvedValue({ verified: true, departmentId: 1 });
      prisma.consultation.findMany.mockResolvedValue([]);
      await service.queue(doctor, { payment: 'PAID' as any });
      expect(prisma.consultation.findMany.mock.calls[0][0].where.payment).toEqual({ is: { status: 'PAID' } });
    });
    it('shows only own cases when the doctor has no department', async () => {
      prisma.user.findUnique.mockResolvedValue({ verified: true, departmentId: null });
      prisma.consultation.findMany.mockResolvedValue([]);
      await service.queue(doctor, {});
      expect(prisma.consultation.findMany.mock.calls[0][0].where.OR).toHaveLength(1);
    });
  });

  describe('findOne', () => {
    it('allows the patient and the assigned doctor', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      await expect(service.findOne(1, patient)).resolves.toBeDefined();
      await expect(service.findOne(1, doctor)).resolves.toBeDefined();
    });
    it('blocks another patient and another doctor', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      await expect(service.findOne(1, otherPatient)).rejects.toThrow(ForbiddenException);
      await expect(service.findOne(1, otherDoctor)).rejects.toThrow(ForbiddenException);
    });
    it('lets a verified doctor in the same department preview an unclaimed case', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation({ doctorId: null, status: 'OPEN' }));
      prisma.user.findUnique.mockResolvedValue({ verified: true, departmentId: 1 });
      await expect(service.findOne(1, otherDoctor)).resolves.toBeDefined();
    });
    it('blocks a doctor from another department previewing a case', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation({ doctorId: null, status: 'OPEN' }));
      prisma.user.findUnique.mockResolvedValue({ verified: true, departmentId: 2 });
      await expect(service.findOne(1, otherDoctor)).rejects.toThrow(ForbiddenException);
    });
    it('404 when it does not exist', async () => {
      prisma.consultation.findUnique.mockResolvedValue(null);
      await expect(service.findOne(1, patient)).rejects.toThrow(NotFoundException);
    });
  });

  describe('messages', () => {
    it('lets the patient and the assigned doctor send a message', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      prisma.message.create.mockResolvedValue({ id: 1 });
      await service.sendMessage(1, patient, { content: 'hello' });
      await service.sendMessage(1, doctor, { content: 'hi' });
      expect(prisma.message.create.mock.calls[0][0].data).toEqual({ content: 'hello', consultationId: 1, senderId: 3 });
      expect(prisma.message.create.mock.calls[1][0].data.senderId).toBe(2);
    });
    it('blocks non-participants from sending and reading', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      await expect(service.sendMessage(1, otherPatient, { content: 'x' })).rejects.toThrow(ForbiddenException);
      await expect(service.sendMessage(1, otherDoctor, { content: 'x' })).rejects.toThrow(ForbiddenException);
      await expect(service.getMessages(1, otherPatient)).rejects.toThrow(ForbiddenException);
      expect(prisma.message.create).not.toHaveBeenCalled();
    });
    it('blocks sending on a completed or cancelled consultation', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation({ status: 'COMPLETED' }));
      await expect(service.sendMessage(1, patient, { content: 'x' })).rejects.toThrow(BadRequestException);
      prisma.consultation.findUnique.mockResolvedValue(consultation({ status: 'CANCELLED' }));
      await expect(service.sendMessage(1, doctor, { content: 'x' })).rejects.toThrow(BadRequestException);
    });
    it('returns the thread for a participant, oldest first', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      prisma.message.findMany.mockResolvedValue([]);
      await service.getMessages(1, patient);
      expect(prisma.message.findMany.mock.calls[0][0].orderBy).toEqual({ createdAt: 'asc' });
    });
    it('404 when the consultation does not exist', async () => {
      prisma.consultation.findUnique.mockResolvedValue(null);
      await expect(service.getMessages(1, patient)).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    it('404 when it does not exist', async () => {
      prisma.consultation.findUnique.mockResolvedValue(null);
      await expect(service.updateStatus(1, doctor, { status: 'COMPLETED' as any })).rejects.toThrow(NotFoundException);
    });

    describe('patient', () => {
      it('can cancel their own OPEN consultation', async () => {
        prisma.consultation.findUnique.mockResolvedValue(consultation({ doctorId: null, status: 'OPEN' }));
        prisma.consultation.update.mockResolvedValue({});
        await service.updateStatus(1, patient, { status: 'CANCELLED' as any });
        expect(prisma.consultation.update.mock.calls[0][0].data).toEqual({ status: 'CANCELLED' });
      });
      it('cannot cancel once it is in progress, or set another status', async () => {
        prisma.consultation.findUnique.mockResolvedValue(consultation());
        await expect(service.updateStatus(1, patient, { status: 'CANCELLED' as any })).rejects.toThrow(ForbiddenException);
        prisma.consultation.findUnique.mockResolvedValue(consultation({ doctorId: null, status: 'OPEN' }));
        await expect(service.updateStatus(1, patient, { status: 'COMPLETED' as any })).rejects.toThrow(ForbiddenException);
      });
      it('cannot change someone else consultation', async () => {
        prisma.consultation.findUnique.mockResolvedValue(consultation({ doctorId: null, status: 'OPEN' }));
        await expect(service.updateStatus(1, otherPatient, { status: 'CANCELLED' as any })).rejects.toThrow(ForbiddenException);
      });
    });

    describe('doctor claiming', () => {
      const open = () => consultation({ doctorId: null, status: 'OPEN' });

      it('claims an unassigned OPEN case in their department', async () => {
        prisma.consultation.findUnique.mockResolvedValue(open());
        prisma.user.findUnique.mockResolvedValue({ verified: true, departmentId: 1 });
        prisma.consultation.updateMany.mockResolvedValue({ count: 1 });
        await service.updateStatus(1, doctor, { status: 'IN_PROGRESS' as any });
        expect(prisma.consultation.updateMany.mock.calls[0][0]).toEqual({
          where: { id: 1, doctorId: null, status: 'OPEN' },
          data: { doctorId: 2, status: 'IN_PROGRESS' },
        });
      });
      it('409 when another doctor claimed it first', async () => {
        prisma.consultation.findUnique.mockResolvedValue(open());
        prisma.user.findUnique.mockResolvedValue({ verified: true, departmentId: 1 });
        prisma.consultation.updateMany.mockResolvedValue({ count: 0 });
        await expect(service.updateStatus(1, doctor, { status: 'IN_PROGRESS' as any })).rejects.toThrow(ConflictException);
      });
      it('403 for an unverified doctor or another department', async () => {
        prisma.consultation.findUnique.mockResolvedValue(open());
        prisma.user.findUnique.mockResolvedValue({ verified: false, departmentId: 1 });
        await expect(service.updateStatus(1, doctor, { status: 'IN_PROGRESS' as any })).rejects.toThrow(ForbiddenException);
        prisma.user.findUnique.mockResolvedValue({ verified: true, departmentId: 5 });
        await expect(service.updateStatus(1, doctor, { status: 'IN_PROGRESS' as any })).rejects.toThrow(ForbiddenException);
        expect(prisma.consultation.updateMany).not.toHaveBeenCalled();
      });
      it('403 when an unassigned case is moved to anything but IN_PROGRESS', async () => {
        prisma.consultation.findUnique.mockResolvedValue(open());
        await expect(service.updateStatus(1, doctor, { status: 'COMPLETED' as any })).rejects.toThrow(ForbiddenException);
      });
    });

    describe('assigned doctor', () => {
      it('escalates IN_PROGRESS to PHYSICAL_VISIT_RECOMMENDED', async () => {
        prisma.consultation.findUnique.mockResolvedValue(consultation());
        prisma.consultation.update.mockResolvedValue({});
        await service.updateStatus(1, doctor, { status: 'PHYSICAL_VISIT_RECOMMENDED' as any });
        expect(prisma.consultation.update.mock.calls[0][0].data).toEqual({ status: 'PHYSICAL_VISIT_RECOMMENDED' });
      });
      it('completes a consultation', async () => {
        prisma.consultation.findUnique.mockResolvedValue(consultation());
        prisma.consultation.update.mockResolvedValue({});
        await expect(service.updateStatus(1, doctor, { status: 'COMPLETED' as any })).resolves.toBeDefined();
      });
      it('400 for an invalid transition', async () => {
        prisma.consultation.findUnique.mockResolvedValue(consultation({ status: 'COMPLETED' }));
        await expect(service.updateStatus(1, doctor, { status: 'IN_PROGRESS' as any })).rejects.toThrow(BadRequestException);
        prisma.consultation.findUnique.mockResolvedValue(consultation());
        await expect(service.updateStatus(1, doctor, { status: 'OPEN' as any })).rejects.toThrow(BadRequestException);
      });
      it('403 when the case belongs to another doctor', async () => {
        prisma.consultation.findUnique.mockResolvedValue(consultation());
        await expect(service.updateStatus(1, otherDoctor, { status: 'COMPLETED' as any })).rejects.toThrow(ForbiddenException);
      });
    });

    it('403 for an admin', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      await expect(service.updateStatus(1, admin, { status: 'COMPLETED' as any })).rejects.toThrow(ForbiddenException);
    });
  });
});
