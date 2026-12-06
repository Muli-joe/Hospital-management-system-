import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';

describe('UsersService doctor features', () => {
  let prisma: any;
  let service: UsersService;

  beforeEach(() => {
    prisma = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new UsersService(prisma);
  });

  describe('getDoctorDirectory', () => {
    it('returns only verified doctors and only public directory fields', async () => {
      prisma.user.findMany.mockResolvedValue([]);

      await service.getDoctorDirectory();

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { role: Role.DOCTOR, verified: true },
        select: {
          id: true,
          name: true,
          specialty: true,
          bio: true,
          department: { select: { id: true, name: true, fee: true } },
        },
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('updateDoctorProfile', () => {
    it('updates only the authenticated doctor profile fields', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 2, role: Role.DOCTOR });
      prisma.user.update.mockResolvedValue({ id: 2, name: 'Dr. Amina' });

      await service.updateDoctorProfile(2, {
        name: '  Dr. Amina  ',
        specialty: '  Pediatrics ',
        bio: '  Pediatric care  ',
      });

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 2 },
          data: {
            name: 'Dr. Amina',
            specialty: 'Pediatrics',
            bio: 'Pediatric care',
          },
        }),
      );
    });

    it('rejects empty updates and non-doctor users', async () => {
      await expect(service.updateDoctorProfile(2, {})).rejects.toThrow(
        BadRequestException,
      );

      prisma.user.findUnique.mockResolvedValue({ id: 3, role: Role.PATIENT });
      await expect(
        service.updateDoctorProfile(3, { specialty: 'Pediatrics' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('returns not found when the logged-in user no longer exists', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateDoctorProfile(99, { specialty: 'Pediatrics' }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
  });
});