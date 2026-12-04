import { IsOptional, IsString } from 'class-validator';

export class UpdateDoctorProfileDto {
  // TODO: add validated fields
  @IsOptional()
  @IsString()
  placeholder?: string;
}
