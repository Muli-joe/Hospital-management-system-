
import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  // CREATE DEPARTMENT
  async createDepartment(createDepartmentDto: CreateDepartmentDto) {
    const name = createDepartmentDto.name.trim();

    const existingDepartment = await this.prisma.department.findUnique({
      where: { name },
    });

    if (existingDepartment) {
      throw new ConflictException(
        'A department with this name already exists.',
      );
    }

    return this.prisma.department.create({
      data: {
        name,
        description: createDepartmentDto.description?.trim(),
        fee: createDepartmentDto.fee,
      },
    });
  }

  // GET ALL DEPARTMENTS
  async getAllDepartments() {
    return this.prisma.department.findMany({
      orderBy: {
        name: 'asc',
      },
    });
  }

  // GET DEPARTMENT BY ID
  async getDepartmentById(id: number) {
    const department = await this.prisma.department.findUnique({
      where: { id },
    });

    if (!department) {
      throw new NotFoundException('Department not found.');
    }

    return department;
  }

  // UPDATE DEPARTMENT
  async updateDepartment(
    id: number,
    updateDepartmentDto: UpdateDepartmentDto,
  ) {
    const existingDepartment = await this.prisma.department.findUnique({
      where: { id },
    });

    if (!existingDepartment) {
      throw new NotFoundException('Department not found.');
    }

    if (Object.keys(updateDepartmentDto).length === 0) {
      throw new BadRequestException(
        'Provide at least one field to update.',
      );
    }

    if (updateDepartmentDto.name !== undefined) {
      const name = updateDepartmentDto.name.trim();

      const departmentWithName = await this.prisma.department.findUnique({
        where: { name },
      });

      if (departmentWithName && departmentWithName.id !== id) {
        throw new ConflictException(
          'A department with this name already exists.',
        );
      }
    }

    return this.prisma.department.update({
      where: { id },
      data: {
        ...(updateDepartmentDto.name !== undefined && {
          name: updateDepartmentDto.name.trim(),
        }),
        ...(updateDepartmentDto.description !== undefined && {
          description: updateDepartmentDto.description.trim(),
        }),
        ...(updateDepartmentDto.fee !== undefined && {
          fee: updateDepartmentDto.fee,
        }),
      },
    });
  }

  // DELETE DEPARTMENT
  async deleteDepartment(id: number) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            doctors: true,
            consultations: true,
          },
        },
      },
    });

    if (!department) {
      throw new NotFoundException('Department not found.');
    }

    if (
      department._count.doctors > 0 ||
      department._count.consultations > 0
    ) {
      throw new ConflictException(
        'This department cannot be deleted because it has associated doctors or consultations.',
      );
    }

    await this.prisma.department.delete({
      where: { id },
    });

    return {
      message: 'Department deleted successfully.',
    };
  }
}
