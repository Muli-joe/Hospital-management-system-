# Final Release Gate and Demo Rehearsal

Use this checklist before the release demo. Record the date, tester, deployed
frontend URL, and deployed API URL with the release evidence. Do not put
credentials, tokens, or secret values in this document or in Git.

## Local preflight

Run from the repository root in PowerShell:

```powershell
Push-Location api
npm test -- --runInBand
npm run test:e2e
npm run build
npx prisma validate
Pop-Location

Push-Location client
npm run build
Pop-Location
```

Before the E2E command, configure `api/.env.test` with test-only values. Its
`DATABASE_URL` must point to a local PostgreSQL database named
`mediconnect_test`; the suite refuses any other host or database. It also
requires `JWT_SECRET` and `PAYMENT_WEBHOOK_SECRET`. The file is git-ignored.
Apply migrations only to this local test database, never to a production
database. The E2E command fails early if `.env.test` is missing.

Record the exact command and result for each check. A successful build or test
run does not replace the live checks below.

## Release checks

- [ ] All preflight commands pass; record failures and fixes.
- [ ] Role access is verified: unauthenticated protected requests return 401,
  and a patient attempting a doctor/admin action is denied.
- [ ] Payment callback idempotency is verified: replaying the same successful
  callback does not create another payment or credit.
- [ ] A prescription issued in the deployed app is verifiable using the
  deployed public verification page and its QR/code.
- [ ] Refresh a deployed nested client URL (for example, the prescription
  verification page) and confirm it loads rather than returning 404.
- [ ] Submit an AI red-flag test message and confirm an emergency alert is
  shown. Do not use a real patient's information.
- [ ] Confirm documentation is current, including setup, environment
  variables, deployment steps, demo accounts, and known limitations.
- [ ] Review tracked files and commit history for secrets. Do not print or
  copy secret values into the review record.

For each live check, record pass/fail, date, tester, and the relevant URL or
test record. Keep private credentials and patient data out of the evidence.

## End-to-end demo rehearsal

Use the seeded demo accounts from the README and a non-production/demo
environment. Confirm the accounts can sign in before starting.

1. As a patient, sign in, open a department, and create a consultation with
   clearly fictional symptoms.
2. Show that payment is pending. If using payment simulation, confirm it is
   explicitly enabled for the demo environment only; otherwise use the
   configured test payment flow.
3. As the assigned doctor, open the queue, claim the consultation, and send a
   message to the patient.
4. Demonstrate the physical-visit escalation and, when configured, the virtual
   call link.
5. Issue a prescription for the consultation. Show its verification code/QR,
   then open the public verification page and refresh that page.
6. As an administrator, show doctor verification/department assignment and
   the payment audit view.
7. Open the AI helper, show its not-a-diagnosis disclaimer, and submit a
   synthetic emergency red-flag phrase. Confirm the urgent alert appears.
8. End by confirming the public prescription verification result and that no
   credentials or real patient data appeared during the demo.

Record any failed step and its owner before calling the rehearsal complete.
