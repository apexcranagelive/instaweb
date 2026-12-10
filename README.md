# Free Fire UID Unban — Ultra-Minimal Neon Simulation

An ultra-minimal, full-screen black, red, and white neon Free Fire UID Unban visual simulation with secure backend UID persistence and PostgreSQL + Prisma database schema.

> **Disclaimer**: This application is a **visual simulation only**. It does not connect to Garena servers, inspect real Free Fire accounts, or modify actual game account ban statuses.

---

## Experience Flow

1. **Step 1 — UID Screen**: Full-screen black interface with zero navbar, footer, or clutter—only a centered numeric Free Fire UID input (`Enter Free Fire UID`) and a glowing red `SUBMIT` button.
2. **Step 2 — Holographic Terminal Animation**: Full-screen streaming terminal-style code columns, sweeping neon green and red laser scanlines, counter-rotating holographic rings, and smooth animated `0%` → `100%` progress.
3. **Step 3 — Final Screen**: Displays only the luminous checkmark (`✓`), `FREE FIRE ID UNBANNED`, and `Your UID: [Submitted UID]`.

---

## Architecture & Persistence

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Motion (`src/App.tsx`, `src/components/MinimalUidStep.tsx`, `src/components/MinimalHologramStep.tsx`, `src/components/MinimalFinalStep.tsx`).
- **Backend API**: Express server (`server.ts`) validating numeric UIDs (`6–15` digits) server-side via `POST /api/submissions` and persisting every submitted UID with a cryptographically generated unique Request ID (`FFU-YYYY-XXXXXX`) and timestamp (`server/store.ts`).
- **PostgreSQL & Prisma**: Complete production database schema (`prisma/schema.prisma`) and initial SQL migration (`prisma/migrations/20261210000000_init/migration.sql`) ready for hosted PostgreSQL (Neon, Supabase, Cloud SQL, Railway, or RDS).
- **Security**:
  - Zero credentials, database passwords, or secrets in frontend code or `.env.example`.
  - `.env` and local runtime data (`data/`) excluded via `.gitignore`.
  - Authenticated `/api/admin/*` endpoints protected by scrypt password hashing + HMAC-SHA256 Bearer tokens.

---

## Local Setup

```bash
npm install
cp .env.example .env
npm test
npm run dev
```

Open `http://localhost:3000`.

### PostgreSQL & Prisma Migration
```bash
npm install prisma @prisma/client
npx prisma migrate deploy
npx prisma generate
```

### Publishing to Public GitHub
```bash
git init
git add .
git commit -m "Ultra-minimal Free Fire UID Unban neon simulation with backend persistence"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```
