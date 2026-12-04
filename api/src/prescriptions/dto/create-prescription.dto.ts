import { IsOptional, IsString } from 'class-validator';

export class CreatePrescriptionDto {
  // TODO: add validated fields
  @IsOptional()
  @IsString()
  placeholder?: string;
}
