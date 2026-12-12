# SkillBridge — Where Skills Meet Opportunities

AI-powered University of Lahore skill marketplace, evidence assessment, and project matching platform.

## Overview
SkillBridge enables University of Lahore students and faculty (`@uol.edu.pk` and `@*.uol.edu.pk`) to:
- Register and verify UOL eligibility (`uol.edu.pk`, `student.uol.edu.pk`, `faculty.uol.edu.pk`, department subdomains).
- Build structured skill profiles with proficiency levels, portfolio links, and PDF/DOCX CVs.
- Run AI-assisted CV & portfolio evidence analysis (Grok primary via `XAI_API_KEY`, optional Gemini fallback via `GEMINI_API_KEY`, and deterministic fallback when offline/unconfigured).
- View explainable skill rankings (`35%` skill match & proficiency, `25%` portfolio evidence, `15%` CV evidence, `15%` completed project feedback with a neutral baseline for new users, `10%` availability).
- Post tasks and receive AI-matched provider recommendations with grounded explanations and consent-controlled contact options.

## Tech Stack
- **Frontend & Backend:** Next.js 15 (App Router, TypeScript), Tailwind CSS
- **Database:** PostgreSQL via Prisma ORM (`prisma/schema.prisma`)
- **CV Storage:** Vercel Blob (`@vercel/blob`, private access) in production; local `storage/cvs/` fallback in development
- **Validation & Security:** Zod, `crypto.scrypt` password hashing, `HttpOnly` cookie sessions, SSRF-hardened URL inspection
- **Document Extraction:** `pdf-parse` (PDF) and `mammoth` (DOCX)
- **AI Abstraction:** Server-only `src/lib/ai/provider.ts` (xAI Grok + optional Gemini fallback)

## Local Setup (PostgreSQL)
1. **Install dependencies** (in PowerShell, use `npm.cmd` if `.ps1` script execution is restricted):
   ```powershell
   npm.cmd install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and set your PostgreSQL `DATABASE_URL`, `SESSION_SECRET`, optional `XAI_API_KEY` (or `GROK_API_KEY`), optional `GEMINI_API_KEY`, and optional SMTP credentials:
   ```powershell
   Copy-Item .env.example .env
   ```
   > **AI Providers:** SkillBridge runs Grok (`XAI_API_KEY` / `GROK_API_KEY`) as primary and Google Gemini (`GEMINI_API_KEY` / `GEMINI_API_KEY_2`) as secondary fallback on the server (`src/lib/ai/provider.ts`). If keys are missing, invalid, or lack quota/billing, CV analysis and task matching fall back cleanly to deterministic scoring so all core workflows stay usable.
3. **Apply PostgreSQL migrations and generate Prisma client:**
   ```powershell
   npx.cmd prisma migrate deploy
   npx.cmd prisma generate
   ```
4. **Seed realistic fictional UOL demo data & sample CVs:**
   ```powershell
   npm.cmd run db:seed
   ```
5. **Run the application locally:**
   ```powershell
   npm.cmd run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Vercel Production Deployment
1. **Provision Storage in Vercel:**
   - **Prisma Postgres:** Connect a Prisma Postgres database to the project (`DATABASE_URL`).
   - **Vercel Blob:** Create a Blob store (`BLOB_READ_WRITE_TOKEN`) for private CV uploads (max 4 MB per file).
2. **Configure Environment Variables in Vercel:**
   - `DATABASE_URL`, `SESSION_SECRET`, `BLOB_READ_WRITE_TOKEN`, `APP_URL`
   - `XAI_API_KEY` (or `GROK_API_KEY`), `XAI_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (recommended for production email verification)
3. **Build & Migrate Command:**
   - [vercel.json](vercel.json) runs `npm run vercel-build` (`prisma generate && prisma migrate deploy && next build`).
   - Never run `prisma migrate dev` against production. To seed demo accounts once after deployment, run `npm.cmd run db:seed` against your target `DATABASE_URL`.

## Demo Accounts & Sample Files
All seeded accounts are clearly fictional UOL demonstration profiles using password **`DemoUser@2026`**:
- `ayesha.tariq@student.uol.edu.pk` — CS Student (Frontend / React / TypeScript)
- `hamza.siddiqui@student.uol.edu.pk` — SE Student (Python / SQL + partial-evidence React example)
- `zainab.mansoor@student.uol.edu.pk` — Visual Communication Design Student (no prior project feedback; demonstrates neutral baseline)
- `bilal.chaudhry@faculty.uol.edu.pk` — CS Faculty (task creator & mentor)
- `saad.qureshi@cs.uol.edu.pk` — CS Student (`BUSY` availability example)
- `mehwish.raza@student.uol.edu.pk` — Media & Mass Communication Student
- `usman.farooq@uol.edu.pk` — Electrical Engineering Student (`UNAVAILABLE` example)

Sample CVs for live upload testing are generated in `demo/`:
- `demo/sample-ayesha-frontend-cv.pdf`
- `demo/sample-hamza-mismatch-cv.pdf`
- `demo/sample-zainab-design-cv.docx`

> **Development Verification Mode:** When `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are not set in `.env`, registration operates in clearly marked **Development Verification Mode** and displays the 6-digit verification code in the UI/server log rather than sending a real email.

## Verification & Testing Commands
```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

## API Documentation

### Authentication
- `POST /api/auth/register` — Validates `@uol.edu.pk` / `@*.uol.edu.pk` email, hashes password, creates 6-digit verification code.
- `POST /api/auth/verify` — Verifies OTP and creates session cookie.
- `POST /api/auth/resend-code` — Generates a fresh verification code for an unverified account.
- `POST /api/auth/login` — Authenticates verified UOL user and sets `HttpOnly` cookie.
- `POST /api/auth/logout` — Clears session cookie and DB session.
- `GET /api/auth/me` — Returns current authenticated user summary.

### Profile, Skills, Availability & Contact
- `GET /api/profile` | `PATCH /api/profile` | `DELETE /api/profile` — Read, update, or permanently delete account and uploaded CV files.
- `GET /api/skills` — List canonical skills catalog.
- `POST /api/profile/skills` | `DELETE /api/profile/skills` — Add/update/remove skills and trigger ranking recalculation.
- `PUT /api/availability` — Update availability status/schedule and recalculate rankings.
- `PUT /api/contact-preferences` — Update explicit contact visibility consent.

### Evidence, AI & Discovery
- `POST /api/cv` | `DELETE /api/cv` — Upload PDF/DOCX CV privately, extract text, run CV Analysis AI Agent, store `CVAssessment` + `EvidenceItem`s, recalculate rankings.
- `POST /api/portfolio` | `DELETE /api/portfolio` — Validate & SSRF-safely inspect public portfolio links, associate skills, recalculate rankings.
- `POST /api/ai/reassess` — Re-run CV/portfolio evidence assessment and ranking calculation.
- `GET /api/providers` — Search and filter talent by query, skill, department, availability, and ranking sort.
- `GET /api/providers/[id]` — Fetch full provider profile with consent-filtered contact details.
- `GET /api/rankings` — Fetch overall or skill-specific leaderboards (`?skill=javascript`).

### Tasks, Matching & Notifications
- `GET /api/tasks` | `POST /api/tasks` — List tasks or post a new task (extracts required skills and runs AI Project Matching Agent).
- `GET /api/tasks/[id]` | `PATCH /api/tasks/[id]` | `DELETE /api/tasks/[id]` — View task + match results, update status, or delete task.
- `POST /api/tasks/[id]/match` — Re-run project matching for a task (task creator only).
- `POST /api/tasks/[id]/feedback` — Submit completed project feedback and recalculate provider score.
- `GET /api/notifications` | `PATCH /api/notifications/[id]/read` — List or mark notifications read.
