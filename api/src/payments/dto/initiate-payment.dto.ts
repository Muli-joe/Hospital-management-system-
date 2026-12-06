import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';

export class InitiatePaymentDto {
  @Type(() => Number)
  @IsInt()
  consultationId: number;
}
