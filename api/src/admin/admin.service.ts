import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConsultationStatus, PaymentStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const DOCTOR_SELECT = {
  id: true,
  name: true,
  email: true,
  verified: true,
  specialty: true,
  departmentId: true,
  createdAt: true,
  department: { select: { id: true, name: true } },
} as const;

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- doctors ----------

  // Pending (unverified) doctors first, then newest.
  listDoctors() {
    return this.prisma.user.findMany({
      where: { role: Role.DOCTOR },
      orderBy: [{ verified: 'asc' }, { createdAt: 'desc' }],
      select: DOCTOR_SELECT,
    });
  }

  private async loadDoctor(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!user) throw new NotFoundException('User not found.');
    if (user.role !== Role.DOCTOR) throw new BadRequestException('Only doctor accounts can be managed here.');
    return user;
  }

  async setVerified(id: number, verified: boolean) {
    await this.loadDoctor(id);
    return this.prisma.user.update({ where: { id }, data: { verified }, select: DOCTOR_SELECT });
  }

  async setDepartment(id: number, departmentId: number | null) {
    await this.loadDoctor(id);
    if (departmentId !== null) {
      const department = await this.prisma.department.findUnique({
        where: { id: departmentId },
        select: { id: true },
      });
      if (!department) throw new NotFoundException('Department not found.');
    }
    return this.prisma.user.update({ where: { id }, data: { departmentId }, select: DOCTOR_SELECT });
  }

  // ---------- payments ----------

  // Latest 200 payments, optionally filtered by status.
  async listPayments(status?: PaymentStatus) {
    const rows = await this.prisma.payment.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        consultation: {
          select: {
            status: true,
            department: { select: { name: true } },
            patient: { select: { name: true } },
            doctor: { select: { name: true } },
          },
        },
      },
    });

    return rows.map((p) => ({
      id: p.id,
      reference: p.reference,
      amount: Number(p.amount),
      status: p.status,
      consultationId: p.consultationId,
      consultationStatus: p.consultation.status,
      departmentName: p.consultation.department.name,
      patientName: p.consultation.patient.name,
      doctorName: p.consultation.doctor?.name ?? null,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));
  }

  // ---------- metrics ----------

  async metrics() {
    const [paymentGroups, consultationGroups, escalationGroups, departments] = await Promise.all([
      this.prisma.payment.groupBy({ by: ['status'], _count: { _all: true }, _sum: { amount: true } }),
      this.prisma.consultation.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.consultation.groupBy({
        by: ['departmentId'],
        where: { status: ConsultationStatus.PHYSICAL_VISIT_RECOMMENDED },
        _count: { _all: true },
      }),
      this.prisma.department.findMany({ select: { id: true, name: true } }),
    ]);

    const byPaymentStatus: Record<string, { count: number; amount: number }> = {};
    for (const s of Object.values(PaymentStatus)) byPaymentStatus[s] = { count: 0, amount: 0 };
    let paymentCount = 0;
    for (const g of paymentGroups) {
      byPaymentStatus[g.status] = { count: g._count._all, amount: Number(g._sum.amount ?? 0) };
      paymentCount += g._count._all;
    }

    const byConsultationStatus: Record<string, number> = {};
    for (const s of Object.values(ConsultationStatus)) byConsultationStatus[s] = 0;
    let consultationCount = 0;
    for (const g of consultationGroups) {
      byConsultationStatus[g.status] = g._count._all;
      consultationCount += g._count._all;
    }

    const escalated = byConsultationStatus[ConsultationStatus.PHYSICAL_VISIT_RECOMMENDED] ?? 0;
    const names = new Map(departments.map((d) => [d.id, d.name]));

    return {
      payments: {
        totalCount: paymentCount,
        revenue: byPaymentStatus[PaymentStatus.PAID].amount,
        byStatus: byPaymentStatus,
      },
      consultations: { total: consultationCount, byStatus: byConsultationStatus },
      // Counts cases currently marked "physical visit recommended". There is no status
      // history, so cases completed after an escalation are no longer counted.
      escalations: {
        currentlyRecommended: escalated,
        ratePercent: consultationCount ? Math.round((escalated / consultationCount) * 1000) / 10 : 0,
        byDepartment: escalationGroups
          .map((g) => ({
            departmentId: g.departmentId,
            name: names.get(g.departmentId) ?? 'Unknown',
            count: g._count._all,
          }))
          .sort((a, b) => b.count - a.count),
      },
    };
  }
}
