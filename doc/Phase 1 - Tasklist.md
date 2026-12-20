# Phase 1 - Tasklist (Foundation, Database & Auth)

> **Plan Reference:** [Phase 1 - Foundation, Database & Auth.md](./Phase%201%20-%20Foundation%2C%20Database%20%26%20Auth.md)
> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Status:** `Not Started`

> **Windows Shell Reminder:** Always use `npm.cmd` and `npx.cmd` in PowerShell (because `npm.ps1` is blocked by execution policy).

---

## Sub-phase 1A — Workspace Scaffolding, Tooling & Environment Setup
- [ ] Verify Node (`v24.17.0`), `npm.cmd -v`, and `git --version` inside workspace root
- [ ] Scaffold Next.js App Router (TypeScript, Tailwind CSS, ESLint, `src/` directory, `@/*` import alias) without disturbing `doc/` or the 3 reference documents
- [ ] Install runtime dependencies: `prisma`, `@prisma/client`, `bcryptjs`, `jose`, `zod`, `lucide-react`
- [ ] Install dev dependencies: `@types/bcryptjs`, `vitest`, `tsx`
- [ ] Add test scripts to `package.json`: `"test": "vitest run"`, `"test:watch": "vitest"`, `"typecheck": "tsc --noEmit"`
- [ ] Create `vitest.config.ts` with `@/*` path resolution
- [ ] Create `.env.example` with all Phase 1–2 placeholders (`DATABASE_URL`, `JWT_SECRET`, `SETTINGS_ENCRYPTION_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`)
- [ ] Verify `.gitignore` excludes `.env`, `.env.local`, `.next/`, `node_modules/`, `coverage/`
- [ ] Create clean folder structure: `src/lib/`, `src/lib/validators/`, `src/components/`, `src/types/`, `tests/`

## Sub-phase 1B — 8-Table 3NF PostgreSQL Schema & Prisma Migrations
- [ ] Confirm PostgreSQL `DATABASE_URL` connectivity (Neon/Supabase free tier or local PostgreSQL)
- [ ] Initialize Prisma (`prisma/schema.prisma`) with PostgreSQL datasource
- [ ] Define enums: `Role`, `ExperienceType`, `ApplicationStatus`
- [ ] Define all 8 models in strict 3NF:
  - [ ] `User` (with `role`, profile contact/link fields, unique `email`)
  - [ ] `Education` (`onDelete: Cascade`, `@@index([userId])`)
  - [ ] `Certification` (`onDelete: Cascade`, `@@index([userId])`)
  - [ ] `Experience` (`onDelete: Cascade`, `@@index([userId])`)
  - [ ] `WorkBullet` (`skillTags String[]`, `embedding Float[]`, `embeddingModel String?`, `onDelete: Cascade`, `@@index([experienceId])`)
  - [ ] `JobApplication` (`extractedSkills Json?`, `baselineScore Float?`, `tailoredScore Float?`, `status`, `onDelete: Cascade`, `@@index([userId])`)
  - [ ] `GeneratedResume` (`jobApplicationId` unique FK, `onDelete: Cascade`, `designConfigJson Json`, `versionNumber Int @default(1)`)
  - [ ] `SystemSetting` (`key` PK, `encryptedValue`, `isSecret`, `updatedAt`)
- [ ] Run `npx.cmd prisma validate`
- [ ] Run initial migration (`npx.cmd prisma migrate dev --name init_careervault_schema`) and `npx.cmd prisma generate`
- [ ] Create singleton Prisma client at `src/lib/prisma.ts`

## Sub-phase 1C — Database Seed Script & Demo Fixtures
- [ ] Create idempotent `prisma/seed.ts` using `upsert`
- [ ] Seed starter `ADMIN` user from `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` with `bcryptjs` cost 12
- [ ] Seed Demo Student user (`demo@careervault.local`) with Master Profile details
- [ ] Seed 1–2 `Education` rows and 2 `Certification` rows for Demo Student
- [ ] Seed 3–4 mixed `Experience` rows (`JOB` / `INTERN` / `PROJECT`) spanning Frontend, Backend/SQL, and non-engineering work
- [ ] Seed 12–15 STAR `WorkBullet` rows with metrics and `skillTags`
- [ ] Configure `"prisma": { "seed": "tsx prisma/seed.ts" }` in `package.json`
- [ ] Run `npx.cmd prisma db seed` twice to prove idempotency (zero duplicate rows or crashes)

## Sub-phase 1D — Password Hashing, `HttpOnly` JWT Sessions, RBAC & Edge-Safe Middleware
- [ ] Create `src/lib/password.ts` (`hashPassword`, `verifyPassword` using `bcryptjs`)
- [ ] Create Edge-safe `src/lib/jwt.ts` (`signSessionToken`, `verifySessionToken` using `jose` HS256, reading `JWT_SECRET`)
- [ ] Create `src/lib/auth.ts` (`setSessionCookie`, `clearSessionCookie`, `getSession`, `requireAuth`, `requireAdmin`)
- [ ] Enforce cookie attributes: `httpOnly: true`, `sameSite: 'lax'`, `secure` in production, `path: '/'`, 7-day `maxAge`
- [ ] Create `src/lib/rate-limit.ts` for basic per-IP auth endpoint throttling
- [ ] Create `src/lib/validators/auth.ts` with Zod schemas for register & login
- [ ] Create Edge-safe `src/middleware.ts` protecting `/dashboard`, `/profile`, `/vault`, `/tailor`, `/builder/:path*`, `/applications`, and `/admin/:path*`
- [ ] Verify `src/middleware.ts` has zero Prisma or `bcryptjs` imports

## Sub-phase 1E — Auth API Routes & Login / Register UI
- [ ] Implement `POST /api/auth/register` (Zod validate, hardcode `role: 'USER'`, reject duplicate email with `409`, set cookie, return sanitized user)
- [ ] Implement `POST /api/auth/login` (Zod validate, constant generic error on mismatch, rate limit, set cookie, return sanitized user)
- [ ] Implement `POST /api/auth/logout` (clear `cv_session` cookie)
- [ ] Implement `GET /api/auth/me` (verify session & return sanitized user or `401`)
- [ ] Build `src/app/(auth)/login/page.tsx` with clean UI, inline errors, password toggle, `next` redirect support
- [ ] Build `src/app/(auth)/register/page.tsx` with clean UI, password validation hints, inline errors
- [ ] Build `src/app/page.tsx` landing/redirect page
- [ ] Build temporary authenticated `src/app/(app)/dashboard/page.tsx` showing user identity, role badge, and working Logout button

## Sub-phase 1F — Phase 1 Audit, Regression & Verification
- [ ] Write unit tests in `tests/phase1-auth.test.ts` covering `hashPassword`/`verifyPassword`, `signSessionToken`/`verifySessionToken`, and Zod auth schemas
- [ ] Run `npx.cmd prisma validate` — **Pass Criteria:** exit code 0
- [ ] Run `npm.cmd run typecheck` — **Pass Criteria:** 0 errors
- [ ] Run `npm.cmd run lint` — **Pass Criteria:** 0 errors
- [ ] Run `npm.cmd test` — **Pass Criteria:** all Phase 1 tests green
- [ ] Run `npm.cmd run build` — **Pass Criteria:** clean production build (Edge middleware bundles cleanly)
- [ ] Security checks against running dev server:
  - [ ] Register valid user → `201`, `Set-Cookie` contains `HttpOnly; SameSite=Lax`, no `passwordHash` in JSON
  - [ ] Register duplicate email → `409`
  - [ ] Register payload with `"role": "ADMIN"` → DB confirms created user is strictly `USER`
  - [ ] Login with wrong password → `401` generic error
  - [ ] Logged-out `GET /api/auth/me` → `401`
  - [ ] Non-admin navigating to `/admin/settings` → redirected to `/dashboard`
  - [ ] Logout → cookie cleared, `/api/auth/me` returns `401`
- [ ] Live browser smoke test of `/login`, `/register`, `/dashboard`, and logout (zero console errors)
- [ ] Update Phase 1 status & notes in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)
- [ ] Mark this tasklist `Completed` and proceed to [Phase 2 - Admin Settings & Dual Embedding Engine.md](./Phase%202%20-%20Admin%20Settings%20%26%20Dual%20Embedding%20Engine.md)
