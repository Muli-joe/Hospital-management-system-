# Architecture Notes

## System overview
TODO: diagram / description (React client -> NestJS API -> PostgreSQL via Prisma; AI provider; payment provider).

## ERD summary
User, Department, Consultation, Message, Prescription, Payment (see `api/prisma/schema.prisma`).

## API contract
| Method | Path | Roles | Notes |
|---|---|---|---|
| POST | /auth/register | public | Creates PATIENT |
| POST | /auth/login | public | Returns JWT |
| GET | /auth/me | any | Current user |
| GET | /prescriptions/verify/:code | public | Verification lookup |
| ... | ... | ... | TODO |

## Security & RBAC decisions
TODO

## AI guardrails
No diagnosis; flag emergency red flags.
