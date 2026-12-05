import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class MedicationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  dosage: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  frequency: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  duration: string;
}

export class CreatePrescriptionDto {
  @Type(() => Number)
  @IsInt()
  consultationId: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => MedicationDto)
  medications: MedicationDto[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
