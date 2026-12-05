import { Transform } from 'class-transformer';
import { IsString, IsUrl, MaxLength } from 'class-validator';

export class UpdateCallLinkDto {
  // https only, so patients are never sent to an insecure or non-web address.
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  @IsUrl({ protocols: ['https'], require_protocol: true, require_tld: true })
  virtualCallLink: string;
}
