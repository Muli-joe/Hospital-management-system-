import { PaymentStatus } from '@prisma/client';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class PaymentCallbackDto {
  @IsString()
  @IsNotEmpty()
  reference: string;

  // The webhook can only report a final outcome, never PENDING.
  @IsIn([PaymentStatus.PAID, PaymentStatus.FAILED])
  status: PaymentStatus;
}
