# Phase 1 - Foundation, Database & Auth

> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Paired Tasklist:** [Phase 1 - Tasklist.md](./Phase%201%20-%20Tasklist.md)
> **Living Walkthrough:** [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)

---

## Motive, Purpose & Outcome

- **Motive:** Establish a rock-solid, zero-debt foundation (application scaffold, complete 8-table 3NF PostgreSQL database, and multi-user authentication with role-based access control) before building any AI, vault, or PDF features.
- **Why This Phase Exists:** Every later feature — Admin API key settings, Career Vault ownership isolation, semantic bullet embeddings, interactive Resume Builder saves, and Application Tracker history — depends on knowing *who* the logged-in user is, *what role* they hold (`USER` vs. `ADMIN`), and having a clean relational database schema locked from Day 1. Fixing auth or schema mistakes late causes cascading rewrites.
- **What This Phase Accomplishes:**
  1. A clean, runnable Next.js (App Router, TypeScript) + Tailwind CSS + Vitest project configured for Windows (`npm.cmd`).
  2. All **8 normalized 3NF PostgreSQL tables** migrated via Prisma (`User`, `Education`, `Certification`, `Experience`, `WorkBullet`, `JobApplication`, `GeneratedResume`, `SystemSetting`).
  3. A reproducible database seed script creating a starter `ADMIN` account and a realistic Demo Student account.
  4. Secure multi-user registration, login, logout, and session verification (`bcryptjs` + signed `HttpOnly` JWT cookies via `jose`) + Edge-safe `middleware.ts`.
  5. Verified login/register screens and zero TypeScript, lint, or security gaps.

---

## Sub-phase 1A — Workspace Scaffolding, Tooling & Environment Setup

> **Helper Note (What this sub-phase does):** Initializes the Next.js project inside `c:\Anti-G Projects\Major Project` (keeping your existing `doc/` folder and reference PDFs/DOCX untouched!), installs core dependencies, sets up Vitest for automated testing, and protects secrets from Git.

### Key Deliverables
1. **Next.js App Router + TypeScript + Tailwind CSS + ESLint:**
   - Initialize cleanly inside the workspace root (or confirmed app structure) using `npm.cmd` (because Windows PowerShell blocks `npm.ps1`).
   - Configure `tsconfig.json` with strict mode (`"strict": true`) and `@/*` path alias pointing to `./src/*`.
   - Install core Phase 1 packages: `prisma`, `@prisma/client`, `bcryptjs`, `@types/bcryptjs`, `jose`, `zod`, `lucide-react`, and dev testing tools (`vitest`, `@vitejs/plugin-react`, `tsx`).
2. **Environment & Git Hygiene:**
   - Create `.env.example` documenting all required keys with dummy placeholders:
     - `DATABASE_URL` (Neon / Supabase / local PostgreSQL)
     - `JWT_SECRET` (minimum 32 random characters)
     - `SETTINGS_ENCRYPTION_KEY` (64-char hex / 32-byte AES-256 key for Phase 2)
     - `OPENROUTER_API_KEY` (optional fallback if configured in Admin Panel)
     - `OPENROUTER_MODEL` (default `openrouter/free`)
     - `ADMIN_SEED_EMAIL` & `ADMIN_SEED_PASSWORD`
   - Ensure `.gitignore` strictly excludes `.env`, `.env.local`, `node_modules/`, `.next/`, and local caches.
3. **Standard Folder Skeleton (`src/`):**
   - `src/app/` (routes + API endpoints)
   - `src/lib/` (shared server/client utilities: `prisma.ts`, `auth.ts`, `validators/`, etc.)
   - `src/components/` (reusable UI building blocks)
   - `src/types/` (shared TypeScript types)
   - `tests/` (unit & integration test suites)

> **Why we do it this way:** Pinning strict TypeScript, `.env.example`, and `vitest` right at the start lets every subsequent sub-phase verify itself automatically instead of relying on manual guesswork.

---

## Sub-phase 1B — 8-Table 3NF PostgreSQL Schema & Prisma Migrations

> **Helper Note (What this sub-phase does):** Translates our 8-table Entity-Relationship Diagram into `prisma/schema.prisma`, generates the Prisma Client, creates the database tables in PostgreSQL, and sets up a singleton database helper (`src/lib/prisma.ts`) so Next.js hot-reloading never exhausts database connections.

### Exact Schema Blueprint (`prisma/schema.prisma`)
- **Enums:**
  - `Role`: `USER`, `ADMIN`
  - `ExperienceType`: `JOB`, `INTERN`, `PROJECT`
  - `ApplicationStatus`: `DRAFT`, `APPLIED`, `INTERVIEWING`, `OFFER`, `REJECTED`
- **Tables (Strict 3NF + Referential Integrity):**
  1. `User`: `id` (UUID PK), `email` (unique), `passwordHash`, `role` (default `USER`), `name`, `headline?`, `phone?`, `location?`, `linkedinUrl?`, `githubUrl?`, `portfolioUrl?`, `createdAt`, `updatedAt`.
  2. `Education`: `id` (UUID PK), `userId` (FK → `User.id`, `onDelete: Cascade`), `institution`, `degree`, `fieldOfStudy?`, `startYear`, `endYear?`, `grade?`, `createdAt`.
  3. `Certification`: `id` (UUID PK), `userId` (FK → `User.id`, `onDelete: Cascade`), `title`, `issuer`, `issueDate?`, `expiryDate?`, `credentialUrl?`, `createdAt`.
  4. `Experience`: `id` (UUID PK), `userId` (FK → `User.id`, `onDelete: Cascade`), `type` (`ExperienceType`), `title`, `organization`, `location?`, `startDate`, `endDate?`, `isCurrent` (default `false`), `url?`, `createdAt`, `updatedAt`.
  5. `WorkBullet`: `id` (UUID PK), `experienceId` (FK → `Experience.id`, `onDelete: Cascade`), `actionText`, `metricText?`, `skillTags String[]`, `embedding Float[]`, `embeddingModel?`, `createdAt`, `updatedAt`.
  6. `JobApplication`: `id` (UUID PK), `userId` (FK → `User.id`, `onDelete: Cascade`), `companyName`, `roleTitle`, `rawJD` (`@db.Text`), `extractedSkills Json?`, `baselineScore Float?`, `tailoredScore Float?`, `status` (default `DRAFT`), `createdAt`, `updatedAt`.
  7. `GeneratedResume`: `id` (UUID PK), `jobApplicationId` (unique FK → `JobApplication.id`, `onDelete: Cascade`), `tailoredSummary` (`@db.Text`), `selectedSkills String[]`, `selectedBulletsJson Json`, `designConfigJson Json`, `versionNumber Int @default(1)`, `createdAt`, `updatedAt`.
  8. `SystemSetting`: `key` (String PK), `encryptedValue` (`@db.Text`), `isSecret Boolean @default(false)`, `updatedAt`.
- **Indexes:** Add `@@index([userId])` on all child tables and `@@index([experienceId])` on `WorkBullet` so per-user queries stay fast.
- **Prisma Singleton (`src/lib/prisma.ts`):** Reuse a global `PrismaClient` instance in development mode.

> **Why we do it this way:** Putting all 8 tables in place in Phase 1 means zero risky schema-breaking rewrites later — and adding `embeddingModel` on `WorkBullet` + `designConfigJson` on `GeneratedResume` now prevents dimension mismatches and builder rework in Phases 2 and 5.

---

## Sub-phase 1C — Database Seed Script & Demo Fixtures

> **Helper Note (What this sub-phase does):** Creates `prisma/seed.ts` (idempotent — safe to run repeatedly using `upsert`) so you immediately have a working `ADMIN` login and a richly populated Demo Student account (internships, academic projects, STAR bullets, education, certifications) to test every feature without manually typing 20 forms every time.

### Key Deliverables
1. **Admin User:** Created from `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` (with safe local defaults if running in dev), `role = ADMIN`, password hashed via `bcryptjs` (cost factor 12).
2. **Demo Student User (`demo@careervault.local`):**
   - Complete Master Profile (headline, phone, location, LinkedIn, GitHub).
   - 1–2 `Education` entries (e.g., BCA) + 2 `Certification` entries.
   - 3–4 `Experience` entries spanning **Work/Internship** and **Academic/Personal Projects** (covering mixed Frontend, Backend, SQL, and unrelated skills so semantic hand-picking is visibly dramatic in Phase 4!).
   - 12–15 realistic STAR `WorkBullet` entries with measurable metrics and clean `skillTags`.
3. **Wire `package.json` seed command** so `npx.cmd prisma db seed` runs smoothly via `tsx`.

> **Helper Note (Academic Integrity):** Seed data exists strictly for development, live demos, and functional testing — never for fabricating survey or benchmark statistics in your final project report.

---

## Sub-phase 1D — Password Hashing, `HttpOnly` JWT Sessions, RBAC & Edge-Safe Middleware

> **Helper Note (What this sub-phase does):** Builds the security core of CareerVault: one-way password hashing, signed session cookies that browser JavaScript cannot read, helper functions that every API route will call to verify identity & role, and an Edge-compatible Next.js `middleware.ts` gatekeeper.

### Key Deliverables
1. **Password Security (`src/lib/password.ts`):**
   - `hashPassword(plain)` using `bcryptjs.hash(plain, 12)` (random per-password salt).
   - `verifyPassword(plain, hash)` using `bcryptjs.compare`.
2. **JWT Session Helper (`src/lib/jwt.ts` — Edge-safe, uses `jose` only!):**
   - Signs `{ sub: userId, email, role }` using HS256 with `JWT_SECRET` (7-day expiry).
   - `verifySessionToken(token)` returning typed payload or `null` (never throws raw errors).
3. **Server Auth Helper (`src/lib/auth.ts` — Node runtime for API routes & Server Components):**
   - Cookie name: `cv_session` with flags: `httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`, `path: '/'`, `maxAge: 60 * 60 * 24 * 7`.
   - `getSession()` → reads & verifies cookie, confirms user still exists in DB (or returns cached verified claims + fresh role check for admin routes).
   - `requireAuth()` → returns session or throws standardized `401 Unauthorized` response helper.
   - `requireAdmin()` → checks `session.role === 'ADMIN'` against DB (prevents stale-token privilege issues) or returns `403 Forbidden`.
4. **Simple In-Memory Auth Rate Limiter (`src/lib/rate-limit.ts`):**
   - Throttles repeated failed `/api/auth/login` or `/api/auth/register` attempts per IP to deter brute-force attacks.
5. **Edge-Safe Middleware (`src/middleware.ts`):**
   - Protects `/dashboard`, `/profile`, `/vault`, `/tailor`, `/builder/:path*`, `/applications`, and `/admin/:path*`.
   - Redirects unauthenticated users to `/login?next=<originalPath>`.
   - Redirects non-`ADMIN` users visiting `/admin/:path*` to `/dashboard`.
   - Redirects already-logged-in users away from `/login` and `/register` to `/dashboard`.
   - **Critical rule:** Imports **only** `src/lib/jwt.ts` (`jose`) — zero Prisma or `bcryptjs` imports in middleware!

> **Why we do it this way:** Splitting `jwt.ts` (Edge-safe) from `auth.ts` (Node + Prisma) prevents one of the most common Next.js build crashes while keeping security airtight across both UI routes and APIs.

---

## Sub-phase 1E — Auth API Routes & Login / Register UI

> **Helper Note (What this sub-phase does):** Exposes the backend auth REST endpoints and builds clean, user-friendly `/login` and `/register` pages plus root `/` routing.

### API Endpoints
- `POST /api/auth/register`:
  - Zod-validated `{ name, email, password }` (email normalized lowercase/trimmed, password ≥ 8 chars with letter + number).
  - Explicitly hardcodes `role: 'USER'` (ignores any `role` field sent in request body!).
  - Rejects duplicate email cleanly with `409 Conflict` (or `400`) and clear JSON error.
  - Hashes password, creates `User`, sets `HttpOnly` cookie, returns `201 Created` with sanitized user object (never returns `passwordHash`!).
- `POST /api/auth/login`:
  - Zod-validated `{ email, password }`.
  - Uses generic `"Invalid email or password"` message on mismatch (prevents email enumeration).
  - Sets `HttpOnly` cookie, returns `200 OK` with sanitized user object.
- `POST /api/auth/logout`:
  - Clears `cv_session` cookie (`maxAge: 0`), returns `200 OK`.
- `GET /api/auth/me`:
  - Returns current authenticated user profile (`id`, `email`, `name`, `role`) or `401 Unauthorized`.

### UI Pages
- `/login` (`src/app/(auth)/login/page.tsx`): Clean branded card, email/password form, show/hide password toggle, inline validation & server error alert, redirect to `next` param or `/dashboard`.
- `/register` (`src/app/(auth)/register/page.tsx`): Clean branded card, name/email/password/confirm-password form with live password strength hints.
- `/` (`src/app/page.tsx`): Clean landing/redirect entry point (authenticated → `/dashboard`, unauthenticated → landing preview with Login / Create Account buttons).
- Temporary authenticated placeholder `/dashboard` showing `"Signed in as <name> (<role>)"` + working **Logout** button so Phase 1 can be verified end to end immediately.

---

## Sub-phase 1F — Phase 1 Audit, Regression & Verification

> **Helper Note (What this sub-phase does):** Our mandatory quality gate before moving to Phase 2. Verifies database integrity, password/JWT security, RBAC boundaries, and a clean Next.js build.

### Verification Checklist
1. **Static & Build Checks:**
   - `npx.cmd prisma validate` passes with zero errors.
   - `npx.cmd tsc --noEmit` passes with zero TypeScript errors.
   - `npm.cmd run lint` passes cleanly.
   - `npm.cmd run build` succeeds (confirming Edge middleware bundles cleanly without Prisma/bcrypt errors!).
2. **Unit & API Security Checks:**
   - Register valid user → `201`, `HttpOnly` cookie present, `passwordHash` absent from response, DB row shows bcrypt hash starting with `$2a$`/`$2b$`.
   - Register duplicate email → `409`/`400` rejected cleanly.
   - Register with injected `{ "role": "ADMIN" }` → created user still has `role = USER`!
   - Login invalid password → `401` generic error.
   - Access `/dashboard` or `/api/auth/me` logged out → redirected / `401`.
   - Non-admin accessing `/admin/settings` → redirected / `403`.
   - Logout → cookie cleared, subsequent `/api/auth/me` returns `401`.
3. **Browser Smoke Check:**
   - Visually inspect `/login`, `/register`, login flow, temporary `/dashboard`, and logout with zero console errors.
4. **Documentation Sync:**
   - Mark all items completed in [Phase 1 - Tasklist.md](./Phase%201%20-%20Tasklist.md).
   - Update the Phase 1 chronicle inside [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md).

---

**Next Phase →** [Phase 2 - Admin Settings & Dual Embedding Engine.md](./Phase%202%20-%20Admin%20Settings%20%26%20Dual%20Embedding%20Engine.md)
