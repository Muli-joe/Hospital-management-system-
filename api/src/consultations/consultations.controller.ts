import { Controller } from '@nestjs/common';
import { ConsultationsService } from './consultations.service';

@Controller('consultations')
export class ConsultationsController {
  constructor(private readonly service: ConsultationsService) {}
  // TODO: implement endpoints (see README / docs/architecture-notes.md)
}
