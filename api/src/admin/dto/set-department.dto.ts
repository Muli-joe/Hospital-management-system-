import { Type } from 'class-transformer';
import { IsInt, ValidateIf } from 'class-validator';

export class SetDepartmentDto {
  // A department id, or null to remove the doctor's department.
  @ValidateIf((o) => o.departmentId !== null)
  @Type(() => Number)
  @IsInt()
  departmentId: number | null;
}
