import { Controller } from '@nestjs/common';
import { DepartmentsService } from './departments.service';

@Controller('departments')
export class DepartmentsController {
  constructor(private readonly service: DepartmentsService) {}
  // TODO: implement endpoints (see README / docs/architecture-notes.md)
}
