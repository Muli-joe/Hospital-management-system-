import { IsOptional, IsString } from 'class-validator';

export class CreateDepartmentDto {
  // TODO: add validated fields
  @IsOptional()
  @IsString()
  placeholder?: string;
}
