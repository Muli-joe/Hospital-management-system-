import { IsOptional, IsString } from 'class-validator';

export class InitiatePaymentDto {
  // TODO: add validated fields
  @IsOptional()
  @IsString()
  placeholder?: string;
}
