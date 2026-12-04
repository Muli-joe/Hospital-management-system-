# Deployment Guide

## Backend (Render)
- Build: `npm install && npx prisma generate && nest build`
- Start: `npx prisma migrate deploy && node dist/main.js`
- Env: DATABASE_URL, JWT_SECRET, AI_API_KEY, FRONTEND_URL, PAYMENT_WEBHOOK_SECRET

## Frontend (Vercel)
- Root directory: `client`
- Env: VITE_API_URL=<Render API URL>
- `vercel.json` handles SPA rewrites.

## Resolved issues log
| Issue | Cause | Fix |
|---|---|---|
| Prisma client missing in prod | Not generated at build | Add `npx prisma generate` to build |
| CORS blocked | FRONTEND_URL mismatch | Set exact Vercel URL |
| 404 on refresh | No SPA fallback | vercel.json / _redirects |
