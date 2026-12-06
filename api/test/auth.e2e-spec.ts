
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';

const request = require('supertest') as typeof import('supertest');

describe('Authentication (e2e)', () => {
  let app: INestApplication;

  // Generate unique emails to avoid conflicts between test runs.
  const testEmail = `auth-test-${Date.now()}@example.com`;
  const testPassword = 'SecureTest123';

  let accessToken: string;

  beforeAll(async () => {
    // SAFETY CHECK: Never allow these tests to run against Neon.
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error('DATABASE_URL is missing. Check .env.test.');
    }

    const database = new URL(databaseUrl);

    if (
      !['localhost', '127.0.0.1'].includes(database.hostname) ||
      database.pathname.replace('/', '') !== 'mediconnect_test'
    ) {
      throw new Error(
        'E2E tests must use the local mediconnect_test database.',
      );
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing from .env.test.');
    }

    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();

    // Apply the same validation configuration as main.ts.
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('POST /auth/register', () => {
    it('should register a new patient successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Test Patient',
          email: testEmail,
          password: testPassword,
        })
        .expect(201);

      expect(response.body.message).toBe(
        'Registration successful.',
      );

      expect(response.body.user).toEqual(
        expect.objectContaining({
          name: 'Test Patient',
          email: testEmail,
          role: 'PATIENT',
        }),
      );

      expect(response.body.user.passwordHash).toBeUndefined();
      expect(response.body.accessToken).toBeDefined();

      accessToken = response.body.accessToken;
    });

    it('should reject registration with an existing email', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Another Patient',
          email: testEmail,
          password: testPassword,
        })
        .expect(409);
    });

    it('should reject an invalid email address', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Test Patient',
          email: 'invalid-email',
          password: testPassword,
        })
        .expect(400);
    });

    it('should reject a password shorter than 8 characters', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Test Patient',
          email: `short-${Date.now()}@example.com`,
          password: '123',
        })
        .expect(400);
    });
  });

  describe('POST /auth/login', () => {
    it('should log in with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
        })
        .expect(200);

      expect(response.body.message).toBe('Login successful.');
      expect(response.body.accessToken).toBeDefined();
      expect(response.body.user.email).toBe(testEmail);
    });

    it('should reject an incorrect password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testEmail,
          password: 'WrongPassword123',
        })
        .expect(401);
    });
  });

  describe('GET /auth/me', () => {
    it('should reject requests without an access token', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .expect(401);
    });

    it('should return the authenticated user profile', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .then((response) => {
          expect(response.body).toEqual(
            expect.objectContaining({
              email: testEmail,
              role: 'PATIENT',
            }),
          );

          expect(response.body.passwordHash).toBeUndefined();
        });
    });

    it('should reject an invalid access token', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});
