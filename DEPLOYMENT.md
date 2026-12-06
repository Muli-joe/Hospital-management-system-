# Deployment Guide

This guide describes the repository's Render API and Vercel client deployment
configuration. Use separate managed PostgreSQL databases for development and
production. Do not commit credentials or use the seeded demo accounts in
production.

## API on Render

1. Create a Web Service connected to this repository and set its root
   directory to `api`.
2. Set the build command:

   ```text
   npm ci && npm run prisma:generate && npm run build
   ```

3. Set the start command:

   ```text
   npm run prisma:deploy && npm start
   ```

   `npm start` runs `node dist/src/main.js`, as configured in `api/package.json`.
   The migration command applies checked-in migrations before the server starts.
4. Configure the following environment variables in Render's environment
   settings:

   | Variable | Configuration |
   |---|---|
   | `DATABASE_URL` | Production PostgreSQL connection string |
   | `JWT_SECRET` | Strong, private signing secret |
   | `PAYMENT_WEBHOOK_SECRET` | Shared secret configured with the payment callback sender |
   | `FRONTEND_URL` | Exact deployed frontend origin, without a path; comma-separated origins are supported |
   | `AI_API_KEY` | Provider key if provider-backed AI responses are required |
   | `AI_PROVIDER` | Optional: `anthropic`, `openai`, or `gemini` (defaults to `anthropic`) |
   | `AI_MODEL` | Optional provider model override |
   | `EMERGENCY_NUMBER` | Optional; defaults to `999 or 112` |
   | `ALLOW_PAYMENT_SIMULATION` | Set to `false` in production |
   | `PORT` | Usually supplied by Render; the API defaults to `3000` |

   Set secrets through Render, not in this file or the repository. Do not set
   production `ALLOW_PAYMENT_SIMULATION=true`.
5. Confirm the service deploys and inspect Render logs for migration or startup
   errors. The API requires `FRONTEND_URL` when `NODE_ENV=production`.

## Client on Vercel

1. Import the repository in Vercel and set the project root directory to
   `client`.
2. Use `npm ci` as the install command and `npm run build` as the build
   command. Vite outputs the site to `dist`.
3. Set `VITE_API_URL` to the deployed API base URL. Keep
   `VITE_MOCK_MODE=false` and `VITE_SIMULATE_PAYMENT=false` for production.
4. Add the final Vercel origin to the API's `FRONTEND_URL`, then redeploy the
   API if its environment changed.
5. The SPA fallback in [`client/vercel.json`](client/vercel.json) rewrites
   requests to the client entry point so nested routes can be refreshed.

Vite variables are embedded in client assets at build time and are public.
Never put credentials or secrets in a `VITE_*` variable.

## Database and seed data

Production startup runs `prisma migrate deploy` through the start command.
Review and commit schema migrations before deploying schema changes. The seed
script creates accounts with the predictable demo password
`Password123!`; do not run it against production. Create production accounts
through an approved secure process.

## Post-deployment smoke checks

- Open the client and confirm API requests are not blocked by CORS.
- Sign in with an approved test account and verify role-restricted pages and
  routes reject unauthorized roles.
- Open a nested client route directly and refresh it.
- Create a test consultation and verify the payment flow in a test
  environment. Replay a test callback and confirm it is idempotent.
- Issue a test prescription and verify its code through the public
  verification endpoint/page.
- Submit a synthetic AI red-flag phrase and confirm the emergency response.
- Confirm production simulation is disabled and no secret values appear in
  logs or client assets.

No live deployment URLs are present in this repository. Record the verified
frontend and API URLs in the README after deployment.

## Resolved issues log

| Issue | Cause | Resolution |
|---|---|---|
| Prisma Client missing in production | Client was not generated as part of the deploy build | Run `npm run prisma:generate` before `npm run build`. |
| API CORS blocked the deployed client | `FRONTEND_URL` was missing or did not match the deployed origin | Set the exact Vercel origin in Render; multiple origins may be comma-separated. |
| Client route returned 404 on refresh | The SPA host did not fall back to the client entry point | Keep the rewrite in `client/vercel.json` and test a nested route directly. |
| Deployment guide used the wrong API start path | The guide named `dist/main.js` while `api/package.json` starts `dist/src/main.js` | Use `npm start`, which follows the package script. |
