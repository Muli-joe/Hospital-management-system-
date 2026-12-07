
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getDoctorDirectory() {
    return this.prisma.user.findMany({
      where: { role: Role.DOCTOR, verified: true },
      select: {
        id: true,
        name: true,
        specialty: true,
        bio: true,
        department: {
          select: {
            id: true,
            name: true,
            fee: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async updateDoctorProfile(
    userId: number,
    updateDoctorProfileDto: UpdateDoctorProfileDto,
  ) {
    if (Object.keys(updateDoctorProfileDto).length === 0) {
      throw new BadRequestException('Provide at least one field to update.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }
    if (user.role !== Role.DOCTOR) {
      throw new BadRequestException('Only doctor accounts can update a doctor profile.');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(updateDoctorProfileDto.name !== undefined && {
          name: updateDoctorProfileDto.name.trim(),
        }),
        ...(updateDoctorProfileDto.specialty !== undefined && {
          specialty: updateDoctorProfileDto.specialty.trim(),
        }),
        ...(updateDoctorProfileDto.bio !== undefined && {
          bio: updateDoctorProfileDto.bio.trim(),
        }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        verified: true,
        specialty: true,
        bio: true,
        departmentId: true,
        createdAt: true,
      },
    });
  }

  // GET MY PROFILE
  async getMyProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        verified: true,
        specialty: true,
        bio: true,
        departmentId: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  // UPDATE MY PROFILE
  async updateMyProfile(
    userId: number,
    updateProfileDto: UpdateProfileDto,
  ) {
    if (updateProfileDto.name === undefined) {
      throw new BadRequestException('Provide a name to update.');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found.');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        name: updateProfileDto.name.trim(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        verified: true,
        specialty: true,
        bio: true,
        departmentId: true,
        createdAt: true,
      },
    });
  }

  // GET ALL USERS WITH PAGINATION (ADMIN ONLY)
  async getAllUsers(page = 1, limit = 10) {
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException(
        'Page must be at least 1 and limit must be between 1 and 100.',
      );
    }

    const skip = (page - 1) * limit;

    const [users, totalUsers] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          verified: true,
          specialty: true,
          departmentId: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.prisma.user.count(),
    ]);

    return {
      data: users,
      pagination: {
        totalUsers,
        currentPage: page,
        pageSize: limit,
        totalPages: Math.ceil(totalUsers / limit),
      },
    };
  }

  // GET USER BY ID (ADMIN ONLY)
  async getUserById(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        verified: true,
        specialty: true,
        bio: true,
        departmentId: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }
}
