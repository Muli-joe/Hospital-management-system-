import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePrescriptionDto {
  @Type(() => Number)
  @IsInt()
  consultationId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  medication: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  dosage: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  instructions?: string;
}
