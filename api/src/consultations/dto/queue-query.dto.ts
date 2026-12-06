import { PaymentStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

export class QueueQueryDto {
  // Optional filter: only cases whose payment has this status.
  @IsOptional()
  @IsEnum(PaymentStatus)
  payment?: PaymentStatus;
}
