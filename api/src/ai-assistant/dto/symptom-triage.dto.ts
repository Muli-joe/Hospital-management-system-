import { IsOptional, IsString } from 'class-validator';

export class SymptomTriageDto {
  // TODO: add validated fields
  @IsOptional()
  @IsString()
  placeholder?: string;
}
