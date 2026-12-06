import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { PaymentCallbackDto } from './dto/payment-callback.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATIENT)
  @Post('initiate')
  initiate(@Request() req, @Body() dto: InitiatePaymentDto) {
    return this.service.initiate(req.user, dto);
  }

  // PUBLIC: called by the payment provider, protected by the x-webhook-secret header.
  @Post('callback')
  @HttpCode(200)
  callback(@Headers('x-webhook-secret') secret: string, @Body() dto: PaymentCallbackDto) {
    return this.service.handleCallback(secret, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATIENT, Role.DOCTOR, Role.ADMIN)
  @Get(':id/status')
  status(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.service.getStatus(id, req.user);
  }

  // DEMO ONLY: disabled unless ALLOW_PAYMENT_SIMULATION=true on the server.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATIENT)
  @Post(':id/simulate')
  @HttpCode(200)
  simulate(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.service.simulatePaid(id, req.user);
  }
}
