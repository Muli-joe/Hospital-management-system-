import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { AiAssistantService } from '../src/ai-assistant/ai-assistant.service';
import request = require('supertest');
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';

describe('MediConnect platform modules (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;
  let ai: AiAssistantService;
  let departmentId: number;
  let otherDepartmentId: number;
  let patientId: number;
  let otherPatientId: number;
  let doctorId: number;
  let otherDoctorId: number;
  let adminId: number;
  let consultationId: number;
  let assignedConsultationId: number;
  let tokens: Record<string, string>;
  const suffix = randomUUID().replace(/-/g, '').slice(0, 12);
  const createdEmails: string[] = [];

  const auth = (role: string) => ({ Authorization: `Bearer ${tokens[role]}` });

  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error('DATABASE_URL is missing. Check .env.test.');
    const parsed = new URL(databaseUrl);
    if (!['localhost', '127.0.0.1'].includes(parsed.hostname) || parsed.pathname.replace('/', '') !== 'mediconnect_test') {
      throw new Error('E2E tests must use the local mediconnect_test database.');
    }
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing from .env.test.');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
    jwt = app.get(JwtService);
    ai = app.get(AiAssistantService);

    const passwordHash = await bcrypt.hash('TestPassword123!', 4);
    const makeUser = async (role: 'PATIENT' | 'DOCTOR' | 'ADMIN', label: string, extra: any = {}) => {
      const email = `e2e-${label}-${suffix}@example.test`;
      createdEmails.push(email);
      return prisma.user.create({
        data: { name: `E2E ${label}`, email, passwordHash, role, ...extra },
      });
    };

    const dept = await prisma.department.create({ data: { name: `E2E Department ${suffix}`, fee: 125.5 } });
    departmentId = dept.id;
    const otherDept = await prisma.department.create({ data: { name: `E2E Other Department ${suffix}`, fee: 90 } });
    otherDepartmentId = otherDept.id;

    const patient = await makeUser('PATIENT', 'patient'); patientId = patient.id;
    const otherPatient = await makeUser('PATIENT', 'other-patient'); otherPatientId = otherPatient.id;
    const doctor = await makeUser('DOCTOR', 'doctor', { verified: true, departmentId, specialty: 'General Medicine' }); doctorId = doctor.id;
    const otherDoctor = await makeUser('DOCTOR', 'other-doctor', { verified: true, departmentId: otherDepartmentId }); otherDoctorId = otherDoctor.id;
    const admin = await makeUser('ADMIN', 'admin'); adminId = admin.id;

    tokens = {};
    for (const [key, user] of Object.entries({ patient, otherPatient, doctor, otherDoctor, admin })) {
      tokens[key] = await jwt.signAsync({ sub: user.id, email: user.email, role: user.role });
    }

    const openConsultation = await prisma.consultation.create({
      data: { symptoms: 'Persistent headache', patientId, departmentId },
    });
    consultationId = openConsultation.id;
    const assigned = await prisma.consultation.create({
      data: { symptoms: 'Recurring cough', patientId, doctorId, departmentId, status: 'IN_PROGRESS' },
    });
    assignedConsultationId = assigned.id;

    // Provider is mocked: tests never call an external AI service.
    jest.spyOn(ai as any, 'callProvider').mockResolvedValue(JSON.stringify({
      reply: 'A doctor can review these symptoms after you start a consultation.',
      notes: ['Mild headache'],
      suggestedDepartment: dept.name,
      emergency: false,
    }));
  }, 30000);

  afterAll(async () => {
    if (prisma) {
      const userIds = [patientId, otherPatientId, doctorId, otherDoctorId, adminId].filter(Boolean);
      const consultationIds = [consultationId, assignedConsultationId].filter(Boolean);
      await prisma.message.deleteMany({ where: { consultationId: { in: consultationIds } } });
      await prisma.prescription.deleteMany({ where: { consultationId: { in: consultationIds } } });
      await prisma.payment.deleteMany({ where: { consultationId: { in: consultationIds } } });
      await prisma.consultation.deleteMany({ where: { id: { in: consultationIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
      await prisma.department.deleteMany({ where: { id: { in: [departmentId, otherDepartmentId].filter(Boolean) } } });
    }
    await app?.close();
  }, 30000);

  describe('Users', () => {
    it('returns the authenticated user profile without password hashes', async () => {
      const res = await request(app.getHttpServer()).get('/users/me').set(auth('patient')).expect(200);
      expect(res.body.id).toBe(patientId);
      expect(res.body.email).toContain(`patient-${suffix}`);
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('updates only the authenticated user name', async () => {
      const res = await request(app.getHttpServer()).patch('/users/me').set(auth('patient')).send({ name: '  Updated Patient  ' }).expect(200);
      expect(res.body.name).toBe('Updated Patient');
      expect(res.body.email).toContain(`patient-${suffix}`);
    });

    it('rejects profile updates without a name', async () => {
      await request(app.getHttpServer()).patch('/users/me').set(auth('patient')).send({}).expect(400);
    });

    it('restricts user listing and lookup to administrators', async () => {
      await request(app.getHttpServer()).get('/users').set(auth('patient')).expect(403);
      const list = await request(app.getHttpServer()).get('/users?page=1&limit=5').set(auth('admin')).expect(200);
      expect(list.body).toHaveProperty('data');
      expect(list.body).toHaveProperty('pagination');
      await request(app.getHttpServer()).get(`/users/${patientId}`).set(auth('admin')).expect(200);
    });
  });

  describe('Departments', () => {
    it('allows public department listing and lookup', async () => {
      const list = await request(app.getHttpServer()).get('/departments').expect(200);
      expect(list.body.some((d: any) => d.id === departmentId)).toBe(true);
      await request(app.getHttpServer()).get(`/departments/${departmentId}`).expect(200);
    });

    it('allows only administrators to create departments', async () => {
      await request(app.getHttpServer()).post('/departments').set(auth('patient')).send({ name: `Blocked ${suffix}`, fee: 10 }).expect(403);
      const res = await request(app.getHttpServer()).post('/departments').set(auth('admin')).send({ name: `Created ${suffix}`, fee: 10 }).expect(201);
      expect(res.body.name).toBe(`Created ${suffix}`);
      await prisma.department.delete({ where: { id: res.body.id } });
    });

    it('rejects duplicate department names and allows admin updates', async () => {
      await request(app.getHttpServer()).post('/departments').set(auth('admin')).send({ name: `E2E Department ${suffix}`, fee: 10 }).expect(409);
      const res = await request(app.getHttpServer()).patch(`/departments/${departmentId}`).set(auth('admin')).send({ description: 'Updated by E2E' }).expect(200);
      expect(res.body.description).toBe('Updated by E2E');
    });

    it('prevents deleting a department that has doctors or consultations', async () => {
      await request(app.getHttpServer()).delete(`/departments/${departmentId}`).set(auth('admin')).expect(409);
    });
  });

  describe('Consultations', () => {
    it('enforces authentication and role restrictions on consultation endpoints', async () => {
  // Unauthenticated users cannot create consultations.
  await request(app.getHttpServer())
    .post('/consultations')
    .send({ departmentId, symptoms: 'Headache' })
    .expect(401);

  // Doctors cannot create patient consultations.
  await request(app.getHttpServer())
    .post('/consultations')
    .set(auth('doctor'))
    .send({ departmentId, symptoms: 'Headache' })
    .expect(403);

  // Patients cannot access the doctor's consultation queue.
  await request(app.getHttpServer())
    .get('/consultations/queue')
    .set(auth('patient'))
    .expect(403);
    });

    it('allows a patient to create and list their consultation', async () => {
      const res = await request(app.getHttpServer()).post('/consultations').set(auth('patient')).send({ departmentId, symptoms: '  Fever and fatigue  ' }).expect(201);
      expect(res.body.patient.id).toBe(patientId);
      expect(res.body.symptoms).toBe('Fever and fatigue');
      expect(res.body.status).toBe('OPEN');
      const mine = await request(app.getHttpServer()).get('/consultations').set(auth('patient')).expect(200);
      expect(mine.body.some((c: any) => c.id === res.body.id)).toBe(true);
      await prisma.consultation.delete({ where: { id: res.body.id } });
    });

    it('allows the assigned department doctor to claim an open case and exchange messages', async () => {
      const queue = await request(app.getHttpServer()).get('/consultations/queue').set(auth('doctor')).expect(200);
      expect(queue.body.some((c: any) => c.id === consultationId)).toBe(true);
      const preview = await request(app.getHttpServer()).get(`/consultations/${consultationId}`).set(auth('doctor')).expect(200);
      expect(preview.body.id).toBe(consultationId);
      await request(app.getHttpServer()).patch(`/consultations/${consultationId}/status`).set(auth('doctor')).send({ status: 'IN_PROGRESS' }).expect(200);
      const sent = await request(app.getHttpServer()).post(`/consultations/${consultationId}/messages`).set(auth('doctor')).send({ content: 'Please describe when this started.' }).expect(201);
      expect(sent.body.content).toBe('Please describe when this started.');
      const messages = await request(app.getHttpServer()).get(`/consultations/${consultationId}/messages`).set(auth('patient')).expect(200);
      expect(messages.body.length).toBeGreaterThan(0);
      // The assigned doctor can recommend a physical hospital visit.
        const escalation = await request(app.getHttpServer())
        .patch(`/consultations/${assignedConsultationId}/status`)
        .set(auth('doctor'))
        .send({ status: 'PHYSICAL_VISIT_RECOMMENDED' })
        .expect(200);

    expect(escalation.body.status).toBe('PHYSICAL_VISIT_RECOMMENDED');
    });

    it('blocks access by non-participants and doctors from another department', async () => {
      await request(app.getHttpServer()).get(`/consultations/${assignedConsultationId}`).set(auth('otherPatient')).expect(403);
      await request(app.getHttpServer()).get(`/consultations/${consultationId}`).set(auth('otherDoctor')).expect(403);
    });

    it('allows the owner to cancel an open consultation but rejects invalid transitions', async () => {
      const c = await prisma.consultation.create({ data: { symptoms: 'Temporary symptom', patientId, departmentId } });
      await request(app.getHttpServer()).patch(`/consultations/${c.id}/status`).set(auth('otherPatient')).send({ status: 'CANCELLED' }).expect(403);
      await request(app.getHttpServer()).patch(`/consultations/${c.id}/status`).set(auth('patient')).send({ status: 'CANCELLED' }).expect(200);
      await request(app.getHttpServer()).post(`/consultations/${c.id}/messages`).set(auth('patient')).send({ content: 'After close' }).expect(400);
      await prisma.consultation.delete({ where: { id: c.id } });
    });
  });

  describe('Prescriptions', () => {
    it('allows only doctors to issue prescriptions and only the assigned doctor may issue', async () => {
      await request(app.getHttpServer()).post('/prescriptions').set(auth('patient')).send({ consultationId: assignedConsultationId, medication: 'Example', dosage: 'Once daily' }).expect(403);
      await request(app.getHttpServer()).post('/prescriptions').set(auth('otherDoctor')).send({ consultationId: assignedConsultationId, medication: 'Example', dosage: 'Once daily' }).expect(403);
      const res = await request(app.getHttpServer()).post('/prescriptions').set(auth('doctor')).send({ consultationId: assignedConsultationId, medication: 'Example medication', dosage: 'Once daily', instructions: 'Follow clinician directions' }).expect(201);
      expect(res.body.verificationCode).toMatch(/^[A-F0-9]{8}-[A-F0-9]{16}$/);
      const verification = await request(app.getHttpServer()).get(`/prescriptions/verify/${res.body.verificationCode}`).expect(200);
      expect(verification.body.valid).toBe(true);
      expect(verification.body).not.toHaveProperty('medication');
      await request(app.getHttpServer()).get(`/prescriptions/${res.body.id}`).set(auth('otherPatient')).expect(403);
      await request(app.getHttpServer()).get(`/prescriptions/${res.body.id}`).set(auth('patient')).expect(200);
    });

    it('returns the same not-found response for malformed or unknown verification codes', async () => {
      await request(app.getHttpServer()).get('/prescriptions/verify/not-a-valid-code').expect(404);
      await request(app.getHttpServer()).get('/prescriptions/verify/AAAAAAAA-BBBBBBBBBBBBBBBB').expect(404);
    });
  });

  describe('Payments', () => {
    it('allows a patient to initiate payment for their own consultation at the department fee', async () => {
      const res = await request(app.getHttpServer()).post('/payments/initiate').set(auth('patient')).send({ consultationId: consultationId }).expect(201);
      expect(res.body.status).toBe('PENDING');
      expect(Number(res.body.amount)).toBe(125.5);
      const again = await request(app.getHttpServer()).post('/payments/initiate').set(auth('patient')).send({ consultationId }).expect(201);
      expect(again.body.id).toBe(res.body.id);
    });

    it('blocks another patient and protects payment status from unrelated users', async () => {
      const payment = await prisma.payment.findUniqueOrThrow({ where: { consultationId } });
      await request(app.getHttpServer()).post('/payments/initiate').set(auth('otherPatient')).send({ consultationId }).expect(403);
      await request(app.getHttpServer()).get(`/payments/${payment.id}/status`).set(auth('otherPatient')).expect(403);
      await request(app.getHttpServer()).get(`/payments/${payment.id}/status`).set(auth('admin')).expect(200);
    });

    it('validates webhook secret and handles successful callback idempotently', async () => {
      const payment = await prisma.payment.findUniqueOrThrow({ where: { consultationId } });
      await request(app.getHttpServer()).post('/payments/callback').set('x-webhook-secret', 'wrong-secret').send({ reference: payment.reference, status: 'PAID' }).expect(401);
      const secret = process.env.PAYMENT_WEBHOOK_SECRET;
      if (!secret) throw new Error('PAYMENT_WEBHOOK_SECRET must be configured in .env.test');
      await request(app.getHttpServer()).post('/payments/callback').set('x-webhook-secret', secret).send({ reference: payment.reference, status: 'PAID' }).expect(200).expect(({ body }) => expect(body.duplicate).toBe(false));
      await request(app.getHttpServer()).post('/payments/callback').set('x-webhook-secret', secret).send({ reference: payment.reference, status: 'PAID' }).expect(200).expect(({ body }) => expect(body.duplicate).toBe(true));
    });
  });

  describe('AI assistant', () => {
    it('requires authentication and validates the symptom message', async () => {
      await request(app.getHttpServer()).post('/ai-assistant/guide').send({ message: 'Headache' }).expect(401);
      await request(app.getHttpServer()).post('/ai-assistant/guide').set(auth('patient')).send({ message: '' }).expect(400);
    });

    it('returns a mocked AI guide and restricts department suggestions to known departments', async () => {
      const res = await request(app.getHttpServer()).post('/ai-assistant/guide').set(auth('patient')).send({ message: 'I have had a mild headache since yesterday.' }).expect(200);
      expect(res.body.source).toBe('ai');
      expect(res.body.emergency).toBe(false);
      expect(res.body.suggestedDepartment).toBe(`E2E Department ${suffix}`);
    });

    it('detects emergency red flags without relying on the AI provider', async () => {
      const provider = jest.spyOn(ai as any, 'callProvider');
      provider.mockClear();
      const res = await request(app.getHttpServer()).post('/ai-assistant/guide').set(auth('patient')).send({ message: 'I have severe chest pain and difficulty breathing.' }).expect(200);
      expect(res.body.emergency).toBe(true);
      expect(res.body.source).toBe('safety-check');
      expect(provider).not.toHaveBeenCalled();
    });
  });
});
