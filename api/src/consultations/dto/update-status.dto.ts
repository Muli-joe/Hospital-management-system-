import { ConsultationStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateStatusDto {
  @IsEnum(ConsultationStatus)
  status: ConsultationStatus;
}
