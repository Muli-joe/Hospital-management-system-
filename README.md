# Online Hospital System

NestJS + Prisma backend (`/api`) and React + Vite frontend (`/client`).

## Features
Auth and RBAC (Patient/Doctor/Admin), departments and fees, symptom-chat consultations with physical-visit escalation and virtual call links, verifiable prescriptions, payments, AI service guide.

## Local setup
```bash
# Backend
cd api
cp .env.example .env        # fill in values
npm install
npx prisma migrate dev
npm run seed
npm run start:dev

# Frontend (new terminal)
cd client
cp .env.example .env
npm install
npm run dev
```

## Tests
```bash
cd api && npm test && npm run test:e2e
```

## Release verification
Use the [release gate checklist](docs/release-gate-checklist.md) for preflight
commands, live deployment checks, and the end-to-end demo rehearsal.

## Demo accounts (after seeding)
admin@hospital.test / doctor@hospital.test / patient@hospital.test, password `Password123!`

## Live URLs
- Frontend: TODO
- API: TODO
