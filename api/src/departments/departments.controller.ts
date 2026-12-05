
import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  UseGuards,
  Param,
  ParseIntPipe,
} from '@nestjs/common';

import { DepartmentsService } from './departments.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('departments')
export class DepartmentsController {
  constructor(
    private readonly departmentsService: DepartmentsService,
  ) {}

  // GET ALL DEPARTMENTS (PUBLIC)
  @Get()
  async getAllDepartments() {
    return this.departmentsService.getAllDepartments();
  }

  // GET DEPARTMENT BY ID (PUBLIC)
  @Get(':id')
  async getDepartmentById(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.departmentsService.getDepartmentById(id);
  }

  // CREATE DEPARTMENT (ADMIN ONLY)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Post()
  async createDepartment(
    @Body() createDepartmentDto: CreateDepartmentDto,
  ) {
    return this.departmentsService.createDepartment(
      createDepartmentDto,
    );
  }

  // UPDATE DEPARTMENT (ADMIN ONLY)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch(':id')
  async updateDepartment(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDepartmentDto: UpdateDepartmentDto,
  ) {
    return this.departmentsService.updateDepartment(
      id,
      updateDepartmentDto,
    );
  }

  // DELETE DEPARTMENT (ADMIN ONLY)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  async deleteDepartment(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.departmentsService.deleteDepartment(id);
  }
}
