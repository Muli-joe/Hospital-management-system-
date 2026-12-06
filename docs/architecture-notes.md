# Architecture Notes

## System overview

The client is a React/Vite single-page application. It calls a NestJS REST API;
the API validates requests, authenticates JWTs, applies role and ownership
checks, and accesses PostgreSQL through Prisma. The AI guide calls a configured
AI provider only after the API's emergency red-flag check. Payment status is
updated through an authenticated patient initiation flow and a
shared-secret-protected callback.

```mermaid
flowchart LR
  Browser[React client<br/>Vite] -->|HTTPS / JSON, Bearer JWT| API[NestJS REST API]
  API -->|Prisma| DB[(PostgreSQL)]
  API -->|Guide request, when configured| AI[AI provider]
  Pay[Payment callback sender] -->|HTTPS + x-webhook-secret| API
```

The Vercel configuration provides the SPA fallback for client routes. API
CORS origins are controlled by `FRONTEND_URL`.

## Data model

The Prisma schema is the source of truth for fields and constraints:
[`api/prisma/schema.prisma`](../api/prisma/schema.prisma).

```mermaid
erDiagram
  DEPARTMENT o|--o{ USER : assigns
  DEPARTMENT ||--o{ CONSULTATION : categorizes
  USER ||--o{ CONSULTATION : patient
  USER o|--o{ CONSULTATION : doctor
  USER ||--o{ MESSAGE : sends
  CONSULTATION ||--o{ MESSAGE : contains
  USER ||--o{ PRESCRIPTION : issues
  CONSULTATION ||--o{ PRESCRIPTION : has
  CONSULTATION ||--o| PAYMENT : has

  USER {
    int id PK
    string email UK
    enum role
    boolean verified
    int departmentId FK
  }
  DEPARTMENT {
    int id PK
    string name UK
    decimal fee
  }
  CONSULTATION {
    int id PK
    int patientId FK
    int doctorId FK
    int departmentId FK
    enum status
  }
  MESSAGE {
    int id PK
    int consultationId FK
    int senderId FK
  }
  PRESCRIPTION {
    int id PK
    string verificationCode UK
    int consultationId FK
    int doctorId FK
  }
  PAYMENT {
    int id PK
    string reference UK
    int consultationId FK
    enum status
  }
```

`User.role` is `PATIENT`, `DOCTOR`, or `ADMIN`. `Consultation.status` is
`OPEN`, `IN_PROGRESS`, `PHYSICAL_VISIT_RECOMMENDED`, `COMPLETED`, or
`CANCELLED`. `Payment.status` is `PENDING`, `PAID`, or `FAILED`. A consultation
has at most one payment (`Payment.consultationId` is unique); payment
references and prescription verification codes are also unique.

## API contract

All paths are relative to the API origin. Protected endpoints require
`Authorization: Bearer <JWT>`. Role and ownership checks may return `401`,
`403`, or `404` as appropriate; request validation uses Nest's global
`ValidationPipe`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register a patient; public registration cannot choose a privileged role. |
| `POST` | `/auth/login` | Public | Authenticate and return a JWT. |
| `GET` | `/auth/me` | Authenticated | Return the current authenticated profile. |
| `GET` | `/users/me` | Authenticated | Read the caller's profile. |
| `PATCH` | `/users/me` | Authenticated | Update the caller's permitted profile field(s). |
| `GET` | `/users` | Admin | List users with pagination. |
| `GET` | `/users/:id` | Admin | Read a user profile. |
| `GET` | `/departments` | Public | List departments and consultation fees. |
| `GET` | `/departments/:id` | Public | Read one department. |
| `POST` | `/departments` | Admin | Create a department. |
| `PATCH` | `/departments/:id` | Admin | Update a department. |
| `DELETE` | `/departments/:id` | Admin | Delete a department when it has no related doctors or consultations. |
| `POST` | `/consultations` | Patient | Create a consultation from symptom intake. |
| `GET` | `/consultations` | Patient, Doctor | List the caller's consultations or assigned cases. |
| `GET` | `/consultations/queue` | Doctor | List verified doctor's cases, optionally filtered by payment status. |
| `GET` | `/consultations/:id` | Patient, Doctor | Read an accessible consultation. |
| `GET` | `/consultations/:id/messages` | Patient, Doctor | Read messages as a participant. |
| `POST` | `/consultations/:id/messages` | Patient, Doctor | Send a message as a participant. |
| `PATCH` | `/consultations/:id/status` | Patient, Doctor | Cancel or advance an allowed consultation status, subject to ownership and transition rules. |
| `POST` | `/prescriptions` | Doctor | Issue an immutable prescription for an assigned consultation. |
| `GET` | `/prescriptions` | Patient, Doctor | List the caller's prescriptions. |
| `GET` | `/prescriptions/:id` | Patient, issuing Doctor | Read a prescription when authorized. |
| `GET` | `/prescriptions/verify/:code` | Public | Validate a code and return minimal verification details. |
| `POST` | `/payments/initiate` | Patient | Start payment for the caller's consultation at its department fee. |
| `POST` | `/payments/callback` | Payment callback sender | Apply a status callback using the `x-webhook-secret` header. |
| `GET` | `/payments/:id/status` | Patient owner, assigned Doctor, Admin | Read an authorized payment status. |
| `POST` | `/payments/:id/simulate` | Patient; demo flag required | Demo-only payment simulation; disabled unless the API flag is enabled. |
| `GET` | `/admin/doctors` | Admin | List doctor accounts. |
| `PATCH` | `/admin/doctors/:id/verify` | Admin | Verify or unverify a doctor. |
| `PATCH` | `/admin/doctors/:id/department` | Admin | Assign or remove a doctor's department. |
| `GET` | `/admin/payments` | Admin | View recent payments, optionally filtered by status. |
| `GET` | `/admin/metrics` | Admin | Read payment, consultation, and escalation metrics. |
| `POST` | `/ai-assistant/guide` | Authenticated | Get service-navigation guidance, symptom notes, and an emergency flag. |

## Authentication, authorization, and data protection

- Passwords are hashed; API responses select public/profile fields rather than
  returning `passwordHash`.
- JWT authentication is enforced by `JwtAuthGuard`; `RolesGuard` enforces
  `@Roles()` metadata on role-restricted routes.
- Public registration creates patient accounts. Doctor verification and
  department assignment are administrator-controlled.
- Services enforce record ownership and participation for consultations,
  messages, prescriptions, and payments; a route role check alone is not
  treated as an ownership check.
- Prescription creation is limited to the assigned doctor. The API exposes no
  prescription update/delete endpoint. Verification codes are HMAC-derived
  using `JWT_SECRET`; the public verification endpoint returns minimal
  non-sensitive information.
- Payment callbacks require `PAYMENT_WEBHOOK_SECRET`, compare it in constant
  time, and only permit `PENDING -> PAID` or `PENDING -> FAILED`. Duplicate
  callbacks are handled idempotently.
- Configure CORS using exact trusted frontend origins in `FRONTEND_URL`.
  Production startup fails if this variable is missing.
- Keep secrets in server-side environment configuration. Client `VITE_*`
  variables are public and must contain no secrets.

## AI safety guardrails

- The API checks emergency red-flag patterns before making an AI provider
  request, so emergency handling still works when the provider is unavailable.
- The system prompt prohibits diagnosis, likely-condition claims, prescribing,
  medicine recommendations, and test-result interpretation.
- Suggested departments are restricted to names loaded from the database.
  Emergency responses direct users to emergency services; they do not wait for
  an AI response.
- Provider, invalid-output, or missing-key failures return a safe fallback.
  Logs record the failure reason and do not include the patient's message or
  provider key.
- The assistant is for service navigation and preparing factual notes for a
  clinician. It is not a substitute for professional care.
