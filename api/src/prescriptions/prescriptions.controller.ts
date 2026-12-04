import { Controller } from '@nestjs/common';
import { PrescriptionsService } from './prescriptions.service';

@Controller('prescriptions')
export class PrescriptionsController {
  constructor(private readonly service: PrescriptionsService) {}
  // TODO: implement endpoints (see README / docs/architecture-notes.md)
}
