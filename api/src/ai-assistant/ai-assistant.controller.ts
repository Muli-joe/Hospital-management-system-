import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AiAssistantService } from './ai-assistant.service';
import { SymptomTriageDto } from './dto/symptom-triage.dto';

@Controller('ai-assistant')
export class AiAssistantController {
  constructor(private readonly service: AiAssistantService) {}

  // Any logged-in user. Returns { reply, emergency, notes, suggestedDepartment, source }.
  @UseGuards(JwtAuthGuard)
  @Post('guide')
  @HttpCode(200)
  guide(@Body() dto: SymptomTriageDto) {
    return this.service.guide(dto);
  }
}
