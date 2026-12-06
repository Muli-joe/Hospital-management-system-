import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminService } from './admin.service';
import { AdminPaymentsQueryDto } from './dto/admin-payments-query.dto';
import { SetDepartmentDto } from './dto/set-department.dto';
import { SetVerifiedDto } from './dto/set-verified.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('doctors')
  listDoctors() {
    return this.service.listDoctors();
  }

  @Patch('doctors/:id/verify')
  setVerified(@Param('id', ParseIntPipe) id: number, @Body() dto: SetVerifiedDto) {
    return this.service.setVerified(id, dto.verified);
  }

  @Patch('doctors/:id/department')
  setDepartment(@Param('id', ParseIntPipe) id: number, @Body() dto: SetDepartmentDto) {
    return this.service.setDepartment(id, dto.departmentId);
  }

  @Get('payments')
  listPayments(@Query() query: AdminPaymentsQueryDto) {
    return this.service.listPayments(query.status);
  }

  @Get('metrics')
  metrics() {
    return this.service.metrics();
  }
}
