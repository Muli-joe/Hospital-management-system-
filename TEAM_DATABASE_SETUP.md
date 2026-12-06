# MediConnect Team Database Setup

This guide explains how the five MediConnect developers connect to the
shared Neon development database and run the backend locally.

## 1. Team database accounts

Each developer must use their own PostgreSQL login account. Do not share
passwords.

  Team member   PostgreSQL role
  ------------- ---------------------
  Developer 1   `mediconnect_dev`
  Developer 2   `mediconnect_dev_2`
  Developer 3   `mediconnect_dev_3`
  Developer 4   `mediconnect_dev_4`
  Developer 5   `mediconnect_dev_5`

The database owner account is for administration only. Do not distribute
its credentials.

## 2. Requirements

Install Git, Node.js and npm (using the version specified by the
project, if any), and Visual Studio Code or another code editor. You
must also have access to the MediConnect GitHub repository.

## 3. Clone the repository

Open Git Bash or a terminal:

``` bash
git clone https://github.com/Muli-joe/Hospital-management-system-.git
cd Hospital-management-system-
```

If you already have the repository, update your local copy using the
team's agreed branch workflow. Do not commit directly to `main`.

## 4. Configure the backend environment

Move into the backend folder:

``` bash
cd api
```

Create a local `.env` file using `.env.example` as a reference:

``` bash
cp .env.example .env
```

If `.env.example` is unavailable, create `.env` manually using the
variable names required by the backend.

Use this general format, replacing every placeholder with values
supplied securely to you:

``` env
DATABASE_URL="postgresql://YOUR_ROLE:URL_ENCODED_PASSWORD@YOUR_NEON_HOST/neondb?sslmode=require"
JWT_SECRET="GENERATE_A_UNIQUE_LOCAL_SECRET"
PORT=3000
```

Important: - Use your assigned account, such as `mediconnect_dev_3`, not
another developer's account. - URL-encode special characters in the
database password. - Keep `.env` local. Never commit it, upload it to
GitHub, or paste it into chats. - Never use the database owner's
password in your application configuration. - Keep `.env.test` separate
and pointed at your local test database (`mediconnect_test`), not Neon.

## 5. Install dependencies and generate Prisma Client

From the `api` folder:

``` bash
npm install
npx prisma generate
```

Use the project's documented commands if its package scripts differ.

## 6. Check the database connection

Run:

``` bash
npx prisma migrate status
```

This checks migration status; it does not apply migrations.

Do not run schema-changing commands against the shared Neon database
unless the backend team has explicitly approved the migration and
assigned someone to run it.

In particular, do not independently run:

``` bash
npx prisma migrate dev
npx prisma db push
npx prisma migrate reset
```

These commands can change or destroy shared database structures or data.

## 7. Start the backend

From the `api` folder:

``` bash
npm run start:dev
```

Use the port shown in the terminal output. The default configured port
may be `3000`.

## 8. Database and migration rules

1.  Each developer uses their own database login.
2.  Never share or use the Neon owner credentials for application
    development.
3.  Do not manually alter shared tables, columns, indexes, enums, or
    constraints.
4.  Propose schema changes to the team and review them before
    implementation.
5.  Assign one responsible backend developer to coordinate and apply
    approved migrations.
6.  Commit approved Prisma schema and migration files to the feature
    branch with the related code.
7.  Before applying a migration to the shared database, review the
    generated SQL and confirm the target database.
8.  Never run `migrate reset` against the shared Neon database.
9.  Use the local `mediconnect_test` database for end-to-end tests and
    destructive test cleanup.

The shared development database contains application data. Use test or
dummy records only unless the team has explicitly approved otherwise. Do
not enter real patient health information.

## 9. Git collaboration workflow

Create or switch to a feature branch before making changes:

``` bash
git switch -c feature/your-task-name
```

If the branch already exists locally:

``` bash
git switch feature/your-task-name
```

Before starting work:

``` bash
git pull
```

Commit only files related to your task:

``` bash
git status
git add path/to/your/changed-files
git commit -m "Describe your change"
git push -u origin feature/your-task-name
```

Open a pull request into `main`. Request review before merging. Do not
commit `.env`, passwords, tokens, database dumps, or real patient data.

## 10. Troubleshooting

### Prisma cannot connect

-   Confirm `DATABASE_URL` is in `api/.env`.
-   Check the role name, password, host, and database name.
-   Ensure special characters in the password are URL-encoded.
-   Confirm the Neon connection string uses SSL (`sslmode=require`).
-   Never post the full connection string in an issue or chat.

### Permission denied

An account may be able to log in but still lack permission on a
particular schema, table, or sequence. Send the error message to the
backend lead without credentials. The database administrator can inspect
and grant only the required permissions.

### Prisma Client or generated-client errors

From `api`, run:

``` bash
npx prisma generate
```

Then restart the backend development server.

### Port already in use

Stop the other process using the configured port or coordinate a
different local port with the team. Keep frontend API configuration
aligned with the backend URL.

## 11. Security checklist

-   [ ] I use only my assigned database account.
-   [ ] My `.env` file is not tracked by Git.
-   [ ] I have not shared my password or connection string.
-   [ ] I use the local `mediconnect_test` database for E2E tests.
-   [ ] I do not run unapproved migrations or destructive database
    commands on Neon.
-   [ ] I use dummy data, not real patient information.
-   [ ] My changes go through a feature branch and pull request.

------------------------------------------------------------------------

**Project:** MediConnect --- Online Hospital Extension\
**Audience:** Five-person development team\
**Environment:** Shared Neon development database; local PostgreSQL test
database

If a command or configuration in this guide differs from the current
repository, follow the repository's current scripts and confirm the
change with the backend team before proceeding.
