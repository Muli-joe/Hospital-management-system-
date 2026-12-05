import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

const select = { id: true, name: true, description: true, fee: true } as const;

type Row = { id: number; name: string; description: string | null; fee: unknown };
// Prisma returns Decimal; the API exposes fee as a plain number.
const toDto = (d: Row) => ({ ...d, fee: Number(d.fee) });

const prismaCode = (e: unknown) => (e as { code?: string })?.code;

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const rows = await this.prisma.department.findMany({ select, orderBy: { name: 'asc' } });
    return rows.map(toDto);
  }

  async findOne(id: number) {
    const row = await this.prisma.department.findUnique({ where: { id }, select });
    if (!row) throw new NotFoundException('Department not found');
    return toDto(row);
  }

  async create(dto: CreateDepartmentDto) {
    try {
      const row = await this.prisma.department.create({
        data: { ...dto, name: dto.name.trim() },
        select,
      });
      return toDto(row);
    } catch (e) {
      if (prismaCode(e) === 'P2002') throw new ConflictException('A department with this name already exists');
      throw e;
    }
  }

  async update(id: number, dto: UpdateDepartmentDto) {
    const data = { ...dto, ...(dto.name !== undefined && { name: dto.name.trim() }) };
    try {
      const row = await this.prisma.department.update({ where: { id }, data, select });
      return toDto(row);
    } catch (e) {
      if (prismaCode(e) === 'P2025') throw new NotFoundException('Department not found');
      if (prismaCode(e) === 'P2002') throw new ConflictException('A department with this name already exists');
      throw e;
    }
  }

  async remove(id: number) {
    const existing = await this.prisma.department.findUnique({ where: { id }, select });
    if (!existing) throw new NotFoundException('Department not found');

    // Don't silently orphan doctors or wipe history: block deletion while the department is in use.
    const [doctors, consultations] = await Promise.all([
      this.prisma.user.count({ where: { departmentId: id } }),
      this.prisma.consultation.count({ where: { departmentId: id } }),
    ]);
    if (doctors > 0 || consultations > 0) {
      throw new ConflictException('Department is in use by doctors or consultations and cannot be deleted');
    }

    await this.prisma.department.delete({ where: { id } });
  }
}
