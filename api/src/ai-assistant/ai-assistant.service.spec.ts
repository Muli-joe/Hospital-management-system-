import {
  AiAssistantService,
  buildSystemPrompt,
  detectEmergency,
  parseModelOutput,
} from './ai-assistant.service';

const departments = ['General Medicine', 'Pediatrics', 'Dermatology'];

describe('detectEmergency', () => {
  it.each([
    'I have crushing chest pain',
    "I can't breathe properly",
    'my dad has slurred speech and his face is drooping',
    'she is vomiting blood',
    'he is unconscious',
    'I think I took an overdose',
    'I want to kill myself',
    'my throat is closing after eating nuts',
  ])('flags: %s', (msg) => {
    expect(detectEmergency(msg).emergency).toBe(true);
  });

  it.each([
    'I have a mild headache since yesterday',
    'I want to book a dermatologist for a rash',
    'sore throat and a runny nose',
    'my child has a fever of 38',
  ])('does not flag: %s', (msg) => {
    expect(detectEmergency(msg).emergency).toBe(false);
  });

  it('reports the category', () => {
    expect(detectEmergency('I want to end my life').categories).toContain('self-harm');
  });
});

describe('buildSystemPrompt', () => {
  it('forbids diagnosing and prescribing and lists the departments', () => {
    const prompt = buildSystemPrompt(departments);
    expect(prompt).toMatch(/Never diagnose/);
    expect(prompt).toMatch(/Never prescribe/);
    expect(prompt).toContain('Pediatrics');
  });
});

describe('parseModelOutput', () => {
  it('parses JSON, including inside a code fence', () => {
    const raw = '```json\n{"reply":"Hello","notes":["cough 3 days"],"suggestedDepartment":"general medicine","emergency":false}\n```';
    expect(parseModelOutput(raw, departments)).toEqual({
      reply: 'Hello',
      notes: ['cough 3 days'],
      suggestedDepartment: 'General Medicine',
      emergency: false,
    });
  });
  it('drops a department that does not exist', () => {
    const raw = '{"reply":"Hi","notes":[],"suggestedDepartment":"Cardiology","emergency":false}';
    expect(parseModelOutput(raw, departments).suggestedDepartment).toBeNull();
  });
  it('throws on unreadable output', () => {
    expect(() => parseModelOutput('just some text', departments)).toThrow();
    expect(() => parseModelOutput('{"notes":[]}', departments)).toThrow();
  });
});

describe('AiAssistantService.guide', () => {
  let prisma: any;
  let service: AiAssistantService;
  let provider: jest.SpyInstance;

  beforeEach(() => {
    prisma = { department: { findMany: jest.fn().mockResolvedValue(departments.map((name) => ({ name }))) } };
    service = new AiAssistantService(prisma);
    provider = jest.spyOn(service as any, 'callProvider');
    process.env.AI_API_KEY = 'test-key';
  });

  it('returns the emergency flag and never calls the AI for a red flag', async () => {
    const result = await service.guide({ message: 'I have severe chest pain' });
    expect(result.emergency).toBe(true);
    expect(result.source).toBe('safety-check');
    expect(result.reply).toMatch(/emergency/i);
    expect(provider).not.toHaveBeenCalled();
  });

  it('returns the AI guidance for a normal message', async () => {
    provider.mockResolvedValue(
      '{"reply":"A doctor can review this.","notes":["rash for 2 days"],"suggestedDepartment":"Dermatology","emergency":false}',
    );
    const result = await service.guide({ message: 'I have a rash for 2 days' });
    expect(result).toEqual({
      reply: 'A doctor can review this.',
      emergency: false,
      notes: ['rash for 2 days'],
      suggestedDepartment: 'Dermatology',
      source: 'ai',
    });
  });

  it('sets the emergency flag when the model reports one', async () => {
    provider.mockResolvedValue('{"reply":"x","notes":[],"suggestedDepartment":null,"emergency":true}');
    const result = await service.guide({ message: 'I feel very strange and weak' });
    expect(result.emergency).toBe(true);
    expect(result.reply).toMatch(/emergency/i);
  });

  it('falls back safely when the provider fails', async () => {
    provider.mockRejectedValue(new Error('timeout'));
    const result = await service.guide({ message: 'I have a cough' });
    expect(result.source).toBe('fallback');
    expect(result.emergency).toBe(false);
    expect(result.reply).toMatch(/not available/i);
  });

  it('falls back when the model output is unreadable', async () => {
    provider.mockResolvedValue('I think you have the flu.');
    const result = await service.guide({ message: 'I have a cough' });
    expect(result.source).toBe('fallback');
  });

  it('falls back when no API key is configured', async () => {
    provider.mockRestore();
    delete process.env.AI_API_KEY;
    const result = await service.guide({ message: 'I have a cough' });
    expect(result.source).toBe('fallback');
  });

  it('still works if the departments cannot be loaded', async () => {
    prisma.department.findMany.mockRejectedValue(new Error('db down'));
    provider.mockResolvedValue('{"reply":"Ok","notes":[],"suggestedDepartment":null,"emergency":false}');
    await expect(service.guide({ message: 'I have a cough' })).resolves.toMatchObject({ source: 'ai' });
  });
});
