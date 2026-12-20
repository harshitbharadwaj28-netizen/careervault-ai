# 01 - End-to-End Development Walkthrough — CareerVault AI

This document is the complete story of how **CareerVault AI** is designed, built, connected, and verified from start to finish. It explains what each part of the application does, where every feature lives in the codebase, how data travels through the system, and what happened during each build phase.

> **Document Status:** Living walkthrough — initialized with the full architecture before coding, and updated at the close of every phase (Phases 1–8) with exact files created, test results, and issues resolved.

---

## 1. The Big Picture — What We Are Building and Why

Most job seekers keep one static Word or Canva resume and send it to every job opening. That causes four headaches:
1. Automated hiring scanners (**ATS** — Applicant Tracking Systems) reject good candidates because their relevant work is buried or hidden inside unreadable graphic layouts.
2. Manually editing a resume for every company takes 30–60 minutes and people forget older accomplishments.
3. Pasting a resume into a generic AI chat tool often produces **hallucinations** (fake skills or made-up numbers) and leaves no record of which version went to which company.
4. Formatting breaks every time you add or remove a bullet point.

**CareerVault AI** fixes all four in one place:
- You save your real education, certifications, jobs, internships, projects, and measurable work bullets **once** inside your private **Career Vault**.
- Whenever you find a job opening, you paste the **Job Description (JD)**.
- The app reads the JD, mathematically scores every bullet in your vault (combining meaning similarity and exact skill overlap), automatically picks your top 3–5 matching achievements per role, and shows you a **Before vs. After ATS Match Score** plus honest **Matched vs. Missing Skills**.
- An AI rewriter polishes **only** your selected real bullets (with strict rules against inventing facts) and shows a **side-by-side comparison** so you stay in full control.
- You then open the **Interactive Resume Builder** (with live Layout, Sections, Styling, and Header/Footer controls), tweak the look or wording while watching the paper sheet update in real time, and download a clean, single-column, text-selectable **ATS PDF**.
- Finally, your **Application Tracker** remembers every company, role, score, status, and saved resume design so you can reopen or re-download it months later.

---

## 2. How the System Fits Together (The 4 Moving Parts)

Every action in CareerVault flows cleanly across four layers inside one unified **Next.js** codebase:

1. **The Browser (Presentation Layer — React + Tailwind CSS):**
   Everything you see and click: login forms, dashboard charts, vault forms, side-by-side diff cards, the 4-tab Resume Builder, and the live printable paper preview.
2. **The Server (Application Layer — Next.js API Routes on Node.js):**
   Hidden safely on the server. It checks who you are, verifies you own the records you ask for, runs the Cosine Similarity and ATS scoring math, calls AI models safely with hidden keys, and validates every piece of data using **Zod**.
3. **The Database (Data Layer — PostgreSQL + Prisma ORM):**
   Stores 8 cleanly separated tables (`User`, `Education`, `Certification`, `Experience`, `WorkBullet`, `JobApplication`, `GeneratedResume`, `SystemSetting`). Splitting data into 8 linked tables prevents duplication and ensures deleting an experience automatically cleans up its bullets (`ON DELETE CASCADE`).
4. **External & Local AI Engines (Zero-Cost Stack):**
   - **OpenRouter (`:free` models):** Reads raw Job Descriptions into structured skill lists and polishes selected bullets in a single batched call so we stay well inside free daily limits.
   - **Dual Embedding Engine:** Turns sentences into numeric meaning vectors so we can compare a bullet against a JD mathematically — supporting both **Local Transformers.js** (runs directly on your computer with zero API limits) and a **Free Cloud Embedding API** (ideal for cloud hosting), switchable anytime from the **Admin Settings Panel**.

---

## 3. Where Everything Lives in the Project Folder

Once built, the codebase is organized so you can always find any feature in seconds:

| Folder / File | What Lives There |
|---|---|
| `prisma/schema.prisma` | The 8 PostgreSQL tables, relationships, enums, and cascade rules |
| `prisma/seed.ts` | Creates the starter Admin user and a realistic Demo student account for testing |
| `src/middleware.ts` | Lightweight gatekeeper that blocks logged-out visitors from private pages |
| `src/lib/prisma.ts` | Single reusable database connection |
| `src/lib/auth.ts` | Password hashing (`bcryptjs`) and `HttpOnly` JWT login cookies (`jose`) |
| `src/lib/crypto.ts` | AES-256-GCM encryption for keeping Admin API keys locked in the database |
| `src/lib/settings.ts` | Reads/writes Admin AI configuration with `.env` fallback and masked previews |
| `src/lib/ai/llm.ts` | Talks to OpenRouter `:free`, strips markdown fences, validates JSON, handles rate limits |
| `src/lib/ai/embeddings.ts` | Dual embedding engine (Local Transformers.js + Free Cloud API) |
| `src/lib/matching/` | Pure math: Cosine Similarity, 70/30 hybrid score, Before/After ATS score, keyword fallback |
| `src/lib/resume/` | Shared `designConfigJson` schema, spacing presets, and ATS-Safe rule checker |
| `src/app/api/**` | Backend REST API endpoints for auth, admin, profile, vault, tailor, builder, applications |
| `src/app/(auth)/` | `/login` and `/register` pages |
| `src/app/(app)/` | Authenticated pages: `/dashboard`, `/profile`, `/vault`, `/tailor`, `/builder/[id]`, `/applications`, `/admin/settings` |
| `src/components/` | Reusable UI shell, forms, diff studio, 4-tab builder controls, live paper preview, and PDF document |

---

## 4. End-to-End Data Journey (Step by Step)

1. **Sign Up & Sign In:** You create an account → password is salted & hashed with `bcryptjs` → server sets a signed `HttpOnly` cookie that browser scripts cannot read.
2. **Admin AI Setup:** An `ADMIN` visits `/admin/settings`, enters the OpenRouter API key, chooses Local or Cloud embeddings, tests both connections, and saves (keys are encrypted with AES-256-GCM before touching PostgreSQL).
3. **Fill Profile & Career Vault:** You fill `/profile` (header, education, certifications) and `/vault` (jobs, internships, projects, and STAR work bullets with skill tags). Each saved bullet immediately saves to PostgreSQL and generates its meaning vector (`embedding` + `embeddingModel`).
4. **Analyze a Job Description:** On `/tailor`, you enter Company + Role + raw JD. The backend calls OpenRouter to extract required/preferred skills, embeds the JD, scores every vault bullet (`70% Cosine Similarity + 30% Skill-Tag Overlap`), computes your **Baseline ATS Score**, highlights Matched vs. Missing skills, and selects the top 3–5 bullets per experience.
5. **Zero-Fabrication Polish:** Clicking *Tailor Bullets* sends **one single batched request** to OpenRouter with strict fact-locked instructions. The backend scans the result for invented metrics/skills, computes your **Tailored ATS Score**, and displays Original vs. Tailored text side by side.
6. **Design & Export in the Resume Builder:** Saving the draft atomically creates a `JobApplication` and `GeneratedResume` and opens `/builder/[id]`. You adjust `Layout`, `Sections`, `Styling`, and `Header/Footer` while watching the live paper preview update instantly. Clicking **Download ATS PDF** renders the exact same design via `@react-pdf/renderer` into a selectable-text single-column PDF. Editing here never alters your Master Career Vault.
7. **Track Applications & Export Real Data:** `/applications` shows every tailored resume, its Before → After score gain, and lets you update status (`Draft` → `Applied` → `Interviewing` → `Offer` / `Rejected`), reopen any resume in the Builder, or export real metrics as CSV/JSON.

---

## 5. Phase-by-Phase Development Chronicle (Living Log)

Each phase section below records **what was planned, what was actually built, where it lives, and what the audit caught & verified**.

### Phase 1 — Foundation, Database & Auth
- **Goal:** Create the Next.js + Tailwind + Prisma scaffold, 8-table 3NF PostgreSQL database, seed data, secure `bcryptjs`/`HttpOnly` JWT authentication, RBAC (`USER`/`ADMIN`), and login/register pages.
- **Status:** `[Completed & Verified]`
- **What Was Built & Where:**
  - Scaffolded Next.js 15.5 (App Router, TypeScript strict, Tailwind v4, ESLint, Vitest) in workspace root while preserving `doc/` and reference files.
  - Built 8-table 3NF Prisma schema (`prisma/schema.prisma`) and applied initial migration `20261218233817_init_careervault_schema` to Neon PostgreSQL (`production` branch), with singleton client (`src/lib/prisma.ts`).
  - Created idempotent `prisma/seed.ts` (Admin + Demo Student `demo@careervault.local` with 1 degree, 2 certifications, 3 mixed experiences, 12 STAR bullets).
  - Built `src/lib/password.ts` (`bcryptjs` cost 12), Edge-safe `src/lib/jwt.ts` (`jose` HS256), `src/lib/auth.ts` (`cv_session` `HttpOnly` cookie, `requireAuth`, `requireAdmin`), `src/lib/rate-limit.ts`, `src/lib/validators/auth.ts`, and Edge-safe `src/middleware.ts`.
  - Built Auth APIs (`/api/auth/register`, `/login`, `/logout`, `/me`) and UI pages (`/`, `/login`, `/register`, placeholder `/dashboard`).
- **Audit & Verification Notes:**
  - Replaced `next/font/google` with system font stack so offline/sandbox production builds never fail on `fonts.googleapis.com`.
  - `db:validate`, `db:generate`, `prisma migrate dev`, double idempotent `db:seed`, `typecheck`, `lint`, `vitest` (3/3 passed), and `next build` all passed cleanly (`Middleware 39.4 kB`).

### Phase 2 — Admin Settings & Dual Embedding Engine
- **Goal:** Build encrypted Admin key management (`/admin/settings`), OpenRouter `:free` LLM adapter, both Local (Transformers.js) and Free Cloud embedding adapters, connection tests, and the "Re-index All Bullets" action.
- **Status:** `[Completed & Verified]`
- **What Was Built & Where:**
  - `src/lib/crypto.ts` (AES-256-GCM encryption/decryption with random 12-byte IV, auth tag & masking), `src/lib/url-guard.ts` (SSRF protection blocking non-HTTPS and private/metadata IPs in production), `src/lib/settings.ts` (DB encrypted settings with `.env` fallback & sanitized previews).
  - `src/lib/ai/errors.ts`, `src/lib/ai/json-parser.ts` (markdown fence stripper + brace extractor), `src/lib/ai/llm.ts` (OpenRouter `:free` adapter with 25s timeout, 1-retry JSON cap, 0 retries on `429`/`401`).
  - `src/lib/ai/embeddings.ts` (dual engine: lazy-loaded local `@huggingface/transformers` `Xenova/all-MiniLM-L6-v2` + cloud HF/Gemini/OpenAI-compatible adapters + `disabled` fallback; `serverExternalPackages` set in `next.config.ts`).
  - Admin APIs (`/api/admin/settings`, `/test-llm`, `/test-embedding`, `/reindex-bullets`) all strictly gated by `requireAdmin()`, plus `/admin/settings` UI with Vector Index Health banner.
- **Audit & Verification Notes:**
  - `tests/phase2-crypto-ai.test.ts` passed (4/4), Phase 1 tests passed (3/3), `typecheck`, `lint`, and `next build` all passed cleanly (zero ONNX bundling errors).

### Phase 3 — Master Profile, Dashboard & Career Vault
- **Goal:** Build the authenticated app shell, `/profile` (header, education, certifications), `/vault` (experiences/internships/projects + STAR bullet logger + automatic non-blocking embeddings), and `/dashboard` real KPIs & Skill Proof Breakdown.
- **Status:** `[Completed & Verified]`
- **What Was Built & Where:**
  - App Shell (`src/components/layout/AppShell.tsx`, `src/app/(app)/layout.tsx`) with role-aware `Admin Settings` link, mobile drawer, `ToastProvider`, `Modal`, `ConfirmModal`, and `EmptyState`.
  - Profile, Education & Certifications APIs (`/api/profile`, `/api/education/[id]`, `/api/certifications/[id]`) + `/profile` UI with strict `userId` ownership isolation.
  - Vault APIs (`/api/experiences/[id]`, `/api/bullets/[id]`) with non-blocking embedding generation on create/edit and raw vector omission in list responses + `/vault` UI with guided STAR/XYZ logger & tag suggestions.
  - `/api/dashboard/stats` + `/dashboard` UI with 5 live KPI cards, interactive Skill Proof Breakdown bars, and Recent Tailored Resumes panel.
- **Audit & Verification Notes:**
  - `tests/phase3-vault.test.ts` passed (3/3), total suite 10/10 green, `typecheck`, `lint`, and `next build` all passed cleanly across 24 routes.

### Phase 4 — JD Analyzer, Hybrid Ranker & Zero-Fabrication Rewriter
- **Goal:** Build and unit-test the pure math engine (Cosine Similarity, 70/30 hybrid score, reproducible Baseline vs. Tailored ATS score, keyword fallback), JD analysis API, batched zero-fabrication rewriter with hallucination detector, `/tailor` diff studio, and atomic draft handoff.
- **Status:** `[Completed & Verified]`
- **What Was Built & Where:**
  - Pure math engine: `src/lib/matching/cosine.ts`, `skill-normalizer.ts`, `fallback-parser.ts`, and `scorer.ts` (70/30 hybrid scoring, 65/35 keyword fallback, reproducible 50/20/30 Baseline vs. Tailored ATS scoring, and `detectPotentialHallucinations`).
  - APIs: `/api/tailor/analyze` (OpenRouter JSON + Zod + fallback), `/api/tailor/rewrite` (server-grounded re-fetch, 1 batched LLM call, anti-hallucination guard, smart skill sorting), and `/api/tailor/save-draft` (atomic `prisma.$transaction`).
  - `/tailor` UI with sample JD loaders, Before/After score panel, Matched vs. Missing skill transparency, ranked bullet checkboxes, and side-by-side Original vs. Tailored editable Diff cards.
- **Audit & Verification Notes:**
  - Fixed a `ParsedJD` optional-array typing mismatch and caught & fixed a trailing regex `\b` bug on `%` metrics in `detectPotentialHallucinations` via `tests/phase4-matching.test.ts`!
  - All 15/15 tests, `typecheck`, `lint`, and `next build` passed across all 28 routes.

### Phase 5 — Interactive Resume Builder & ATS PDF Studio
- **Goal:** Build the shared `designConfigJson` schema & ATS-Safe checker, `/builder/[id]` with the 4-tab design panel (`Layout`, `Sections`, `Styling`, `Header/Footer`), live printable paper preview, inline editing without mutating the Career Vault, and selectable-text `@react-pdf/renderer` export.
- **Status:** `[Completed & Verified]`
- **What Was Built & Where:**
  - `src/lib/resume/design-schema.ts` (shared Zod schema, 3 density presets, default config), `ats-check.ts`, and `filename.ts`.
  - `/api/resumes/[id]` (`GET`/`PATCH`) strictly scoped to `jobApplication.userId === session.userId`, incrementing `versionNumber` without touching the Master Career Vault.
  - `/builder/[id]` studio matching the reference design with top action bar, mobile Controls↔Preview toggle, zoom, `ATS-Safe` check popover, 4 tabs (`LayoutTab`, `SectionsTab`, `StylingTab`, `HeaderFooterTab`), live `ResumePaperPreview` with `ResizeObserver` page count & `@media print` CSS.
  - Synchronized `ResumePdfDocument.tsx` + lazy-loaded `pdf-download.ts` (`@react-pdf/renderer`) generating single-column selectable-text PDFs with clickable links.
- **Audit & Verification Notes:**
  - `tests/phase5-builder.test.ts` passed (3/3), total suite 18/18 green, `typecheck`, `lint`, and `next build` passed cleanly (`/builder/[id]` only 25.6 kB initial JS).

### Phase 6 — Application Tracker & Evaluation Export
- **Goal:** Build `/applications` history table, search/status filtering, interactive status pipeline, safe cascade deletes, dashboard integration, and CSV/JSON evaluation metrics export.
- **Status:** `[Completed & Verified]`
- **What Was Built & Where:**
  - `src/lib/export/csv.ts` (RFC-4180 CSV serializer + spreadsheet formula-injection neutralization), `/api/applications`, `/api/applications/[id]` (`PATCH`/`DELETE` cascade), and `/api/applications/export?format=csv|json`.
  - `/applications` UI with live search, status filter pills, sort selector, optimistic status dropdowns, `Open Builder`, safe confirm-delete, and CSV/JSON download buttons (plus live integration in `/dashboard`).
- **Audit & Verification Notes:**
  - `tests/phase6-tracker-export.test.ts` passed (3/3). Replaced raw `<a>` download tags with `window.location.assign` buttons to satisfy Next.js ESLint cleanly.

### Phase 7 — UI Polish, Resilience & Deployment Prep
- **Goal:** Polish responsive design, error boundaries, loading skeletons, accessibility, OpenRouter `429`/offline fallback banners, production Next.js config, `.env.example`, and setup/deployment documentation.
- **Status:** `[Completed & Verified]`
- **What Was Built & Where:**
  - `src/app/error.tsx` friendly recovery boundary, `src/app/not-found.tsx` clean 404 screen, HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) + `serverExternalPackages` in `next.config.ts`.
  - Complete `.env.example` and `README.md` covering Windows `npm.cmd` local setup, starter accounts, and free Neon + Vercel deployment steps.
- **Audit & Verification Notes:**
  - Zero console/hydration regressions across build artifacts; all security headers configured cleanly.

### Phase 8 — Final End-to-End Verification & Security Audit
- **Goal:** Run the full automated test suite, deep security & privacy audit, complete live browser walkthrough (including real PDF text-selectability verification), dual-embedding & rate-limit stress test, and final project sign-off.
- **Status:** `[Completed — Core Build, Tests & Static Security Verified]`
- **What Was Built & Where:**
  - Complete 8-phase full-stack CareerVault AI codebase synced to Neon PostgreSQL (`production` branch, migration `20261218233817_init_careervault_schema`).
- **Final Audit Scorecard & Known V1 Limitations:**
  - `prisma validate`: **PASS**
  - `tsc --noEmit`: **PASS (0 errors)**
  - `eslint .`: **PASS (0 errors)**
  - `vitest run`: **PASS (6 test files, 21/21 tests green)**
  - Static security scan: **0** unsafe raw SQL, **0** `dangerouslySetInnerHTML`, **0** hardcoded secrets/DB URLs, Edge middleware free of Prisma/`bcryptjs`, `.env.local` gitignored.
  - **Honest V1 Limitations:**
    1. Resume quality depends on the user entering accurate, detailed STAR work bullets.
    2. Unfunded OpenRouter `:free` accounts cap at 20 RPM / 50 RPD (mitigated by 1-call batching + deterministic keyword fallback).
    3. Local Transformers.js downloads ~23 MB quantized model on first run; switch to Cloud API mode in `/admin/settings` when deploying on Vercel Hobby serverless.
    4. Version 1 intentionally outputs a clean single-column ATS-safe PDF layout rather than graphic multi-column templates.
    5. Chrome JD Clipper, AI cover letter generator, interview prep Q&A, and PDF resume import are planned as Future Scope.
