# nexlevr-intermediate-quest-3-fullstack
Full-stack booking form app and deployment guide with rollback plan for Nexlevr Intermediate Track Quest 3
# nexlevr-intermediate-quest-3-fullstack

Full-stack booking form app and deployment guide with rollback plan for Nexlevr Intermediate Track Quest 3.

---

## 1. Project Overview

This repository houses a full-stack booking form application built with:

- **Framework:** Next.js (App Router) with TypeScript & Server Actions / API Route Handlers
- **ORM:** Prisma ORM (`prisma/schema.prisma`)
- **Database:** PostgreSQL (managed via Neon or Supabase)
- **Hosting:** Vercel (Free Hobby Tier)

### Core Architecture

1. **Frontend (`app/page.tsx`)**: A responsive booking form collecting `name`, `email`, `slotDate`, and optional `notes`.
2. **Backend (`app/api/bookings/route.ts` or Server Action)**: Validates input, writes new records to the `Booking` table via Prisma Client, and returns structured JSON responses.
3. **Database (`prisma/schema.prisma`)**: Stores `Booking` records in PostgreSQL with UUID/CUID primary keys and timestamps.

---

## 2. Environment Variables Setup

The application requires the following environment variables across local development, preview, and production environments:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | Pooled PostgreSQL connection string used by Prisma Client at runtime (e.g., PgBouncer/Neon pooler). |
| `DIRECT_URL` | Yes | Direct (non-pooled) PostgreSQL connection string used by Prisma CLI for migrations (`prisma migrate deploy`). |
| `APP_ENV` | Yes | Current runtime environment identifier (`development`, `preview`, or `production`). |

### `.env.example` Template

Copy `.env.example` to `.env` for local development and replace the placeholders with your actual credentials:

```env
# Pooled connection string for Prisma Client (runtime queries)
DATABASE_URL="postgresql://USER:PASSWORD@HOST-POOLER.region.provider.com:5432/DB_NAME?sslmode=require&pgbouncer=true"

# Direct connection string for Prisma Migrate (schema migrations)
DIRECT_URL="postgresql://USER:PASSWORD@HOST-DIRECT.region.provider.com:5432/DB_NAME?sslmode=require"

# Application environment: development | preview | production
APP_ENV="development"
```

> **Security Note:** Never commit `.env` or real database credentials to version control. Always configure production secrets in your hosting provider's encrypted environment settings.

---

## 3. Free Cloud Deployment Steps (Vercel + Neon / Supabase Postgres)

### Step A: Provision a Free PostgreSQL Database (Neon or Supabase)

#### Option 1: Neon (Recommended)
1. Sign up or log in at [neon.tech](https://neon.tech) (Free tier).
2. Create a new project (e.g., `nexlevr-booking-prod`).
3. In the **Connection Details** panel:
   - Copy the **Pooled connection** string -> use as `DATABASE_URL`.
   - Copy the **Direct connection** string -> use as `DIRECT_URL`.

#### Option 2: Supabase
1. Sign up or log in at [supabase.com](https://supabase.com) (Free tier).
2. Create a new project and set a strong database password.
3. Navigate to **Project Settings -> Database -> Connection string**:
   - Copy the **Transaction pooler (port 6543)** URI (append `?pgbouncer=true`) -> use as `DATABASE_URL`.
   - Copy the **Direct / Session (port 5432)** URI -> use as `DIRECT_URL`.

### Step B: Push Schema & Verify Locally
1. Install dependencies: `npm install`
2. Run initial migration: `npx prisma migrate dev --name init`
3. Generate Prisma Client: `npx prisma generate`

### Step C: Deploy to Vercel (Free Hobby Tier)
1. Sign up or log in at [vercel.com](https://vercel.com) using your GitHub account.
2. Click **Add New... -> Project** and import `nexlevr-intermediate-quest-3-fullstack`.
3. Under **Build & Development Settings**, set the Build Command to:
   ```bash
   npx prisma generate && npx prisma migrate deploy && next build
   ```
4. Under **Environment Variables**, add:
   - `DATABASE_URL` = *(your pooled Postgres URL)*
   - `DIRECT_URL` = *(your direct Postgres URL)*
   - `APP_ENV` = `production`
5. Click **Deploy** and wait for the build and migration to complete.
6. Test the live URL by submitting a sample booking and verifying it persists in the database.

---

## 4. Detailed Rollback Runbook

Use this runbook if a production deployment introduces critical bugs, elevated error rates, or broken database behavior.

### 4.1 Application Rollback (Vercel Instant Rollback)
1. Open the Vercel Dashboard -> select your project -> **Deployments**.
2. Locate the last known healthy production deployment (marked **Ready**).
3. Click the **`...`** menu on that deployment -> select **Instant Rollback** (or **Promote to Production**).
4. Confirm the rollback. Vercel immediately routes 100% of production traffic to the previous immutable build without rebuilding.
5. Alternatively, via Git:
   ```bash
   git revert <bad-commit-sha> --no-edit
   git push origin main
   ```

### 4.2 Environment & Config Rollback
1. If the incident was caused by a misconfigured environment variable (`DATABASE_URL`, `DIRECT_URL`, `APP_ENV`, or feature flags):
   - Go to **Vercel Project -> Settings -> Environment Variables**.
   - Restore the previous known-good values for the affected environment (`Production` or `Preview`).
   - Trigger a **Redeploy** of the last healthy deployment so the updated environment variables take effect.
2. Audit recent changes in **Vercel -> Activity** to confirm who modified which config keys and when.

### 4.3 Expand-and-Contract Database Migration Safety
To ensure application rollbacks never break against a newer database schema, **all schema changes must follow the Expand-and-Contract pattern**:
1. **Expand (Backward-Compatible):** Add new columns/tables as **nullable** or with defaults; never drop or rename columns in the same release as code changes. Both old and new app versions can run safely against the expanded schema.
2. **Migrate Data:** Backfill new columns asynchronously or via an idempotent script.
3. **Contract (Cleanup):** Only drop deprecated columns/tables in a **subsequent** release after the new code is verified stable and rollback to the previous version is no longer needed.
4. **If a non-backward-compatible migration was applied:**
   - Do **not** run `prisma migrate reset` in production (it destroys data).
   - Write and apply a forward-fix migration (`npx prisma migrate deploy`) that restores compatibility, or proceed to Snapshot Recovery if data corruption occurred.

### 4.4 Database Snapshot & Point-in-Time Recovery (PITR)
If a migration or bug corrupted production data:
1. **Freeze Writes:** Temporarily put the app in maintenance mode or disable the booking endpoint to prevent further writes.
2. **Neon Recovery:**
   - Open Neon Console -> **Branches** -> create a new branch from a **Point-in-Time** timestamp (or **Restore** the main branch) immediately prior to the bad deployment.
   - Update `DATABASE_URL` and `DIRECT_URL` in Vercel if switching to a restored branch endpoint.
3. **Supabase Recovery:**
   - Open Supabase Dashboard -> **Database -> Backups** -> select the latest daily backup or PITR timestamp before the incident and restore.
4. Verify row counts and recent `Booking` records before reopening traffic.

### 4.5 Post-Rollback Verification Checklist
After completing any rollback, verify all of the following before closing the incident:
- [ ] **Health & HTTP Status:** Production URL returns `200 OK` with no 500 errors in Vercel Logs.
- [ ] **Database Connectivity:** `GET` / read operations succeed against PostgreSQL.
- [ ] **End-to-End Booking Flow:** Submit a test booking via the UI form; confirm it saves to the `Booking` table and displays properly.
- [ ] **Environment Check:** Confirm `APP_ENV=production` and `DATABASE_URL` points to the intended production database.
- [ ] **Incident Follow-up:** Document root cause, timeline, and preventive action items in a GitHub Issue before attempting a re-deploy.
