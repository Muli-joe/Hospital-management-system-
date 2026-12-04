import { IsOptional, IsString } from 'class-validator';

export class UpdateStatusDto {
  // TODO: add validated fields
  @IsOptional()
  @IsString()
  placeholder?: string;
}
