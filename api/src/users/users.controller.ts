
import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
  Req,
  Param,
  ParseIntPipe,
  Query,
  DefaultValuePipe,
} from '@nestjs/common';

import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // PUBLIC VERIFIED DOCTOR DIRECTORY
  @Get('doctors')
  async getDoctorDirectory() {
    return this.usersService.getDoctorDirectory();
  }

  // UPDATE THE LOGGED-IN DOCTOR'S PROFILE
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR')
  @Patch('doctor/me')
  async updateDoctorProfile(
    @Req() req: { user: { id: number } },
    @Body() updateDoctorProfileDto: UpdateDoctorProfileDto,
  ) {
    return this.usersService.updateDoctorProfile(
      req.user.id,
      updateDoctorProfileDto,
    );
  }

  // GET MY PROFILE
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMyProfile(@Req() req: { user: { id: number } }) {
    return this.usersService.getMyProfile(req.user.id);
  }

  // UPDATE MY PROFILE
  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async updateMyProfile(
    @Req() req: { user: { id: number } },
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.usersService.updateMyProfile(
      req.user.id,
      updateProfileDto,
    );
  }

  // GET ALL USERS WITH PAGINATION (ADMIN ONLY)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get()
  async getAllUsers(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.usersService.getAllUsers(page, limit);
  }

  // GET USER BY ID (ADMIN ONLY)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get(':id')
  async getUserById(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.getUserById(id);
  }
}
