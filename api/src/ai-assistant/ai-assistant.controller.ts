import { Controller } from '@nestjs/common';
import { AiAssistantService } from './ai-assistant.service';

@Controller('ai-assistant')
export class AiAssistantController {
  constructor(private readonly service: AiAssistantService) {}
  // TODO: implement endpoints (see README / docs/architecture-notes.md)
}
