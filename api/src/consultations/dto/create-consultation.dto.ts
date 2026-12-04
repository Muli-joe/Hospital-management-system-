import { IsOptional, IsString } from 'class-validator';

export class CreateConsultationDto {
  // TODO: add validated fields
  @IsOptional()
  @IsString()
  placeholder?: string;
}
