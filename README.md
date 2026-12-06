# MediConnect

MediConnect is a demonstration telehealth application with a NestJS API, a
React single-page client, and PostgreSQL managed through Prisma.

## Features

- Patient, doctor, and administrator accounts with JWT authentication and
  role-based access controls.
- Department directory and consultation fees.
- Patient consultations, doctor queue, participant-only messaging, and
  physical-visit escalation.
- Doctor-issued prescriptions with public verification codes.
- Consultation payments with a shared-secret callback and idempotent status
  transitions. Payment simulation is demo-only and disabled by default.
- AI service-navigation helper with emergency red-flag handling. It does not
  diagnose or prescribe.

## Requirements

- Node.js and npm.
- PostgreSQL for the API.
- An AI provider API key to use provider-backed AI responses. Without one, the
  API returns its safe fallback response.

## Local setup

### API

In PowerShell:

```powershell
cd api
Copy-Item .env.example .env
# Edit .env and set local PostgreSQL credentials and a private JWT_SECRET.
npm ci
npx prisma migrate dev
npm run seed
npm run start:dev
```

The API listens on `http://localhost:3000` by default.

### Client

In a second terminal:

```powershell
cd client
Copy-Item .env.example .env
# Keep VITE_API_URL=http://localhost:3000 for local development.
npm ci
npm run dev
```

The Vite development server prints the client URL (normally
`http://localhost:5173`). The client environment file is build-time
configuration; never put secrets in `VITE_*` variables.

### Environment configuration

The full variable lists and local examples are in
[`api/.env.example`](api/.env.example) and
[`client/.env.example`](client/.env.example).

| Variable | Application | Purpose |
|---|---|---|
| `DATABASE_URL` | API | PostgreSQL connection string |
| `JWT_SECRET` | API | Private signing key for authentication and prescription verification |
| `PAYMENT_WEBHOOK_SECRET` | API | Shared secret for payment callbacks |
| `FRONTEND_URL` | API | Allowed frontend origin(s) for CORS; production requires an explicit value |
| `AI_API_KEY` | API | Provider key; without it the AI guide uses its fallback |
| `AI_PROVIDER`, `AI_MODEL` | API | Select/override the AI provider and model |
| `EMERGENCY_NUMBER` | API | Emergency number included in AI safety responses |
| `ALLOW_PAYMENT_SIMULATION` | API | Must remain `false` outside a controlled demo |
| `PORT` | API | HTTP port; defaults to `3000` |
| `VITE_API_URL` | Client | API base URL |
| `VITE_MOCK_MODE` | Client | Enables development mock responses when `true` |
| `VITE_SIMULATE_PAYMENT` | Client | Enables the demo payment UI when `true`; API simulation must also be enabled |

Use your deployment platform's secret manager for production values. Never
commit `.env`, `.env.test`, credentials, JWTs, or provider keys.

## Seeded demo accounts

`npm run seed` creates these local demo users with the shared password
`Password123!`:

- `admin@hospital.test`
- `doctor@hospital.test`
- `patient@hospital.test`

These are predictable demo credentials. Do not use them in production; create
separate production accounts and secrets.

## Tests

Unit tests:

```powershell
cd api
npm test -- --runInBand
```

The E2E suite requires an `api/.env.test` file with `DATABASE_URL`,
`JWT_SECRET`, and `PAYMENT_WEBHOOK_SECRET`. Its database must be the local
PostgreSQL database `mediconnect_test` on `localhost` or `127.0.0.1`; the
suite rejects other databases. Set the same test-only URL in `.env.test`, and
apply migrations to it explicitly before running:

```powershell
# Replace the placeholders with local test-database credentials.
$env:DATABASE_URL = "postgresql://<USER>:<PASSWORD>@localhost:5432/mediconnect_test?schema=public"
npx prisma migrate deploy
Remove-Item Env:DATABASE_URL
npm run test:e2e
```

Run these commands from `api`. URL-encode special characters in the database
password. Never use a production or shared database for E2E tests.

The API and client production builds can be checked with `npm run build` from
their respective directories. `.env.test` is ignored by Git.

## Deployed URLs

No deployed frontend or API URL is configured in this repository. Add the
team's verified deployment URLs here before release:

- Frontend: `[add deployed frontend URL]`
- API: `[add deployed API URL]`

## Project documentation

- [Deployment guide](DEPLOYMENT.md)
- [Architecture notes and API contract](docs/architecture-notes.md)
- [Contributions](CONTRIBUTIONS.md) (member names and contributions are for the team to complete)
