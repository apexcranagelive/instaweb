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

### Publishing to Public GitHub & Live Website (GitHub Pages)
```bash
git init
git add .
git commit -m "Free Fire UID Unban neon simulation with GitHub Pages deployment"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

To make the live website appear on GitHub Pages (Vite/React requires building `dist/` rather than serving raw source files from the branch):
1. Open your public GitHub repository → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions** (do **not** select "Deploy from a branch").
3. Push to `main` (or open the **Actions** tab → **Deploy to GitHub Pages** → **Run workflow**).
4. Once the workflow finishes, your live site will open at `https://<your-username>.github.io/<your-repo-name>/`.

> For full-stack Node.js + PostgreSQL hosting (`server.ts` + Prisma), deploy the same repository on **Render**, **Railway**, or **Cloud Run** with build command `npm install && npm run build` and start command `npm start`.
