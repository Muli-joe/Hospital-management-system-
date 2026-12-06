import { PaymentStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

export class AdminPaymentsQueryDto {
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;
}
