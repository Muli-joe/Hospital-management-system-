import { IsOptional, IsString } from 'class-validator';

export class SendMessageDto {
  // TODO: add validated fields
  @IsOptional()
  @IsString()
  placeholder?: string;
}
