import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  canonicalStringify,
  CODE_PATTERN,
  generateVerificationCode,
  PrescriptionsService,
} from './prescriptions.service';

const SECRET = 'test-secret';
const issuedAt = new Date('2026-12-05T10:00:00.000Z');
const record = {
  consultationId: 1,
  doctorId: 2,
  patientId: 3,
  medication: 'Amoxicillin',
  dosage: '500mg 3x daily',
  instructions: 'Take with food',
  issuedAt,
};
const dto = {
  consultationId: 1,
  medication: 'Amoxicillin',
  dosage: '500mg 3x daily',
  instructions: 'Take with food',
};

describe('PrescriptionsService', () => {
  let prisma: any;
  let service: PrescriptionsService;

  beforeEach(() => {
    process.env.JWT_SECRET = SECRET;
    prisma = {
      consultation: { findUnique: jest.fn() },
      prescription: { create: jest.fn(), findUnique: jest.fn(), findMany: jest.fn() },
    };
    service = new PrescriptionsService(prisma);
  });

  describe('code generation', () => {
    it('matches the code format', () => {
      expect(generateVerificationCode(record, 'A1B2C3D4', SECRET)).toMatch(CODE_PATTERN);
    });
    it('is deterministic for the same record, salt and secret', () => {
      expect(generateVerificationCode(record, 'A1B2C3D4', SECRET)).toBe(
        generateVerificationCode({ ...record }, 'A1B2C3D4', SECRET),
      );
    });
    it('changes when the salt, the contents or the secret change', () => {
      const base = generateVerificationCode(record, 'A1B2C3D4', SECRET);
      expect(generateVerificationCode(record, 'FFFFFFFF', SECRET).split('-')[1]).not.toBe(base.split('-')[1]);
      expect(generateVerificationCode({ ...record, dosage: 'changed' }, 'A1B2C3D4', SECRET)).not.toBe(base);
      expect(generateVerificationCode(record, 'A1B2C3D4', 'other')).not.toBe(base);
    });
    it('ignores object key order', () => {
      expect(canonicalStringify({ b: 1, a: 2 })).toBe(canonicalStringify({ a: 2, b: 1 }));
    });
  });

  describe('issue', () => {
    it('throws 404 when the consultation does not exist', async () => {
      prisma.consultation.findUnique.mockResolvedValue(null);
      await expect(service.issue({ id: 2, role: 'DOCTOR' }, dto)).rejects.toThrow(NotFoundException);
    });
    it('throws 403 when the doctor is not the assigned doctor', async () => {
      prisma.consultation.findUnique.mockResolvedValue({ id: 1, doctorId: 99, patientId: 3, status: 'IN_PROGRESS' });
      await expect(service.issue({ id: 2, role: 'DOCTOR' }, dto)).rejects.toThrow(ForbiddenException);
    });
    it('rejects a cancelled consultation', async () => {
      prisma.consultation.findUnique.mockResolvedValue({ id: 1, doctorId: 2, patientId: 3, status: 'CANCELLED' });
      await expect(service.issue({ id: 2, role: 'DOCTOR' }, dto)).rejects.toThrow(BadRequestException);
    });
    it('creates the prescription with a valid code for the assigned doctor', async () => {
      prisma.consultation.findUnique.mockResolvedValue({ id: 1, doctorId: 2, patientId: 3, status: 'IN_PROGRESS' });
      prisma.prescription.create.mockImplementation(({ data }) => Promise.resolve({ id: 10, ...data }));
      const result = await service.issue({ id: 2, role: 'DOCTOR' }, dto);
      expect(result.verificationCode).toMatch(CODE_PATTERN);
      expect(prisma.prescription.create.mock.calls[0][0].data.doctorId).toBe(2);
    });
  });

  describe('immutability', () => {
    it('has no update or delete methods', () => {
      const methods = Object.getOwnPropertyNames(PrescriptionsService.prototype);
      expect(methods.filter((m) => /update|delete|remove|edit/i.test(m))).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('allows the patient or the issuing doctor and blocks others', async () => {
      prisma.prescription.findUnique.mockResolvedValue({ id: 1, doctorId: 2, consultation: { patientId: 3 } });
      await expect(service.findOne(1, { id: 3, role: 'PATIENT' })).resolves.toBeDefined();
      await expect(service.findOne(1, { id: 2, role: 'DOCTOR' })).resolves.toBeDefined();
      await expect(service.findOne(1, { id: 77, role: 'PATIENT' })).rejects.toThrow(ForbiddenException);
    });
  });

  describe('verify', () => {
    const salt = 'A1B2C3D4';
    const code = generateVerificationCode(record, salt, SECRET);
    const stored = {
      consultationId: 1,
      doctorId: 2,
      medication: record.medication,
      dosage: record.dosage,
      instructions: record.instructions,
      issuedAt,
      verificationCode: code,
      doctor: { name: 'Dr. Amina Otieno' },
      consultation: { patientId: 3, department: { name: 'General Medicine' } },
    };

    it('returns minimal data for a real code', async () => {
      prisma.prescription.findUnique.mockResolvedValue(stored);
      const result = await service.verify(code.toLowerCase());
      expect(result).toEqual({
        valid: true,
        issuedAt,
        doctorName: 'Dr. Amina Otieno',
        department: 'General Medicine',
      });
    });
    it('throws 404 for a well-formed code that does not exist', async () => {
      prisma.prescription.findUnique.mockResolvedValue(null);
      await expect(service.verify('AAAAAAAA-BBBBBBBBBBBBBBBB')).rejects.toThrow(NotFoundException);
    });
    it('throws 404 for a malformed code without touching the database', async () => {
      await expect(service.verify('not-a-code')).rejects.toThrow(NotFoundException);
      expect(prisma.prescription.findUnique).not.toHaveBeenCalled();
    });
    it('throws 404 when the stored record no longer matches its code', async () => {
      prisma.prescription.findUnique.mockResolvedValue({ ...stored, dosage: 'tampered' });
      await expect(service.verify(code)).rejects.toThrow(NotFoundException);
    });
  });
});
