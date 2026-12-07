import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ConsultationsService } from './consultations.service';
import { CreateConsultationDto } from './dto/create-consultation.dto';
import { QueueQueryDto } from './dto/queue-query.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { UpdateCallLinkDto } from './dto/update-call-link.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('consultations')
export class ConsultationsController {
  constructor(private readonly service: ConsultationsService) {}

  @Roles(Role.PATIENT)
  @Post()
  create(@Request() req, @Body() dto: CreateConsultationDto) {
    return this.service.create(req.user, dto);
  }

  @Roles(Role.PATIENT, Role.DOCTOR)
  @Get()
  findMine(@Request() req) {
    return this.service.findMine(req.user);
  }

  // Keep 'queue' above ':id' so it is not read as an id.
  @Roles(Role.DOCTOR)
  @Get('queue')
  queue(@Request() req, @Query() query: QueueQueryDto) {
    return this.service.queue(req.user, query);
  }

  @Roles(Role.PATIENT, Role.DOCTOR)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.service.findOne(id, req.user);
  }

  @Roles(Role.PATIENT, Role.DOCTOR)
  @Get(':id/messages')
  getMessages(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.service.getMessages(id, req.user);
  }

  @Roles(Role.PATIENT, Role.DOCTOR)
  @Post(':id/messages')
  sendMessage(@Param('id', ParseIntPipe) id: number, @Request() req, @Body() dto: SendMessageDto) {
    return this.service.sendMessage(id, req.user, dto);
  }

  @Roles(Role.PATIENT, Role.DOCTOR)
  @Patch(':id/status')
  updateStatus(@Param('id', ParseIntPipe) id: number, @Request() req, @Body() dto: UpdateStatusDto) {
    return this.service.updateStatus(id, req.user, dto);
  }

  @Roles(Role.DOCTOR)
  @Patch(':id/call-link')
  setCallLink(@Param('id', ParseIntPipe) id: number, @Request() req, @Body() dto: UpdateCallLinkDto) {
    return this.service.setCallLink(id, req.user, dto);
  }

  @Roles(Role.DOCTOR)
  @Delete(':id/call-link')
  clearCallLink(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.service.clearCallLink(id, req.user);
  }
}
