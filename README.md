# CareerVault AI

**AI-Driven Modular Career Repository & Dynamic JD-Tailored Resume Engine**

A 100% free-stack, multi-user full-stack web application built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **PostgreSQL (Neon)**, **Prisma ORM**, **OpenRouter (`:free` LLM)**, **Dual Free Embeddings (Local Transformers.js + Cloud API)**, and **`@react-pdf/renderer`**.

## Key Features
- **Multi-User Auth & RBAC:** `bcryptjs` salted password hashing + signed `HttpOnly` JWT session cookies (`jose`) + Edge-safe middleware + `USER` / `ADMIN` isolation.
- **Admin AI Settings (`/admin/settings`):** AES-256-GCM encrypted API keys (masked previews only), OpenRouter `:free` LLM config, **Local (`Xenova/all-MiniLM-L6-v2`) vs. Cloud Embedding** toggle, connection tests, fallback toggle, and one-click **Re-index All Bullets**.
- **Master Profile & Career Vault (`/profile`, `/vault`, `/dashboard`):** Normalized 8-table 3NF PostgreSQL schema, Education & Certifications CRUD, Experiences/Internships/Projects + guided STAR bullet logger with non-blocking automatic embeddings, real KPIs, and Skill Proof Breakdown.
- **JD Analyzer, 70/30 Hybrid Ranker & Zero-Fabrication Rewriter (`/tailor`):** Structured JSON JD parsing with Zod validation + deterministic keyword fallback, reproducible **Baseline vs. Tailored ATS Score** (50% required + 20% preferred + 30% semantic/keyword), **single batched** OpenRouter rewrite, anti-hallucination warning detector, and side-by-side Diff editor.
- **Interactive Resume Builder & ATS PDF Studio (`/builder/[id]`):** 4-tab design panel (`Layout`, `Sections`, `Styling`, `Header/Footer`), 3 density presets, live printable paper preview with page-break guide & `@media print` support, ATS-Safe check badge, safe inline edits without touching your Master Vault, and synchronized single-column selectable-text `@react-pdf/renderer` PDF downloads.
- **Application Tracker & Evaluation Export (`/applications`):** Status pipeline (`DRAFT`, `APPLIED`, `INTERVIEWING`, `OFFER`, `REJECTED`), search/filter/sort, score-delta analytics, cascade delete, and formula-safe **CSV / JSON metrics export**.

## Prerequisites
- **Node.js** v20+ (tested on `v24.17.0`)
- **Git**
- Free **Neon PostgreSQL** database (already linked via `.env.local`)
- Optional: Free **OpenRouter API key** (https://openrouter.ai/keys) — can also be added inside `/admin/settings`

> **Windows PowerShell Note:** Use `npm.cmd` and `npx.cmd` instead of `npm` if PowerShell execution policy blocks `.ps1` scripts.

## Local Setup (Windows PowerShell)
```powershell
npm.cmd install
npm.cmd run db:generate
npx.cmd dotenv -e .env.local -- prisma migrate dev
npm.cmd run db:seed
npm.cmd run dev
```

Open `http://localhost:3000`.

### Starter Seeded Accounts (Dev / Demo Only)
- **Admin:** `admin@careervault.local` / `AdminPassword123!` *(configurable via `ADMIN_SEED_*` in `.env.local`)*
- **Demo Student:** `demo@careervault.local` / `DemoStudent123!`

## Verification Commands
```powershell
npm.cmd run db:validate
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

## Deploying Free to Vercel + Neon
1. Push repository to GitHub (`.env`, `.env.local`, and `.neon` are gitignored).
2. Import repo into **Vercel Hobby**.
3. Copy environment variables from `.env.example` into Vercel Project Settings (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_SECRET`, `SETTINGS_ENCRYPTION_KEY`, optional `OPENROUTER_API_KEY`).
4. After first deploy, sign in as `ADMIN`, open `/admin/settings`, switch **Embedding Mode** to **Cloud API (Free Tier)** for lightweight serverless memory usage, and click **Re-index All Bullets**.

## Documentation & Phase Artifacts
All planning docs, tasklists, and the living walkthrough are inside [`doc/`](./doc/00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md).
