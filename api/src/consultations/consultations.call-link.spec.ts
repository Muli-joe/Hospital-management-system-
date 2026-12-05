import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConsultationsService } from './consultations.service';

const doctor = { id: 2, role: 'DOCTOR' };
const otherDoctor = { id: 9, role: 'DOCTOR' };
const patient = { id: 3, role: 'PATIENT' };
const dto = { virtualCallLink: 'https://meet.example.com/room-123' };

const consultation = (o: any = {}) => ({ id: 1, patientId: 3, doctorId: 2, status: 'IN_PROGRESS', ...o });

describe('ConsultationsService call link', () => {
  let prisma: any;
  let service: ConsultationsService;

  beforeEach(() => {
    prisma = { consultation: { findUnique: jest.fn(), update: jest.fn().mockResolvedValue({}) } };
    service = new ConsultationsService(prisma);
  });

  describe('setCallLink', () => {
    it('lets the assigned doctor attach a link to an in-progress consultation', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      await service.setCallLink(1, doctor, dto);
      expect(prisma.consultation.update.mock.calls[0][0].data).toEqual({ virtualCallLink: dto.virtualCallLink });
    });
    it('404 when the consultation does not exist', async () => {
      prisma.consultation.findUnique.mockResolvedValue(null);
      await expect(service.setCallLink(1, doctor, dto)).rejects.toThrow(NotFoundException);
    });
    it('403 for another doctor, a patient, or an unassigned case', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      await expect(service.setCallLink(1, otherDoctor, dto)).rejects.toThrow(ForbiddenException);
      await expect(service.setCallLink(1, patient, dto)).rejects.toThrow(ForbiddenException);
      prisma.consultation.findUnique.mockResolvedValue(consultation({ doctorId: null, status: 'OPEN' }));
      await expect(service.setCallLink(1, doctor, dto)).rejects.toThrow(ForbiddenException);
      expect(prisma.consultation.update).not.toHaveBeenCalled();
    });
    it('400 when the consultation is not in progress', async () => {
      for (const status of ['OPEN', 'PHYSICAL_VISIT_RECOMMENDED', 'COMPLETED', 'CANCELLED']) {
        prisma.consultation.findUnique.mockResolvedValue(consultation({ status }));
        await expect(service.setCallLink(1, doctor, dto)).rejects.toThrow(BadRequestException);
      }
    });
  });

  describe('clearCallLink', () => {
    it('lets the assigned doctor remove the link', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      await service.clearCallLink(1, doctor);
      expect(prisma.consultation.update.mock.calls[0][0].data).toEqual({ virtualCallLink: null });
    });
    it('403 for anyone else', async () => {
      prisma.consultation.findUnique.mockResolvedValue(consultation());
      await expect(service.clearCallLink(1, otherDoctor)).rejects.toThrow(ForbiddenException);
      await expect(service.clearCallLink(1, patient)).rejects.toThrow(ForbiddenException);
    });
  });
});
