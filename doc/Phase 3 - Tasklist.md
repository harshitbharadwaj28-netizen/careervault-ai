# Phase 3 - Tasklist (Master Profile, Dashboard & Career Vault)

> **Plan Reference:** [Phase 3 - Master Profile, Dashboard & Career Vault.md](./Phase%203%20-%20Master%20Profile%2C%20Dashboard%20%26%20Career%20Vault.md)
> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Status:** `Not Started`

---

## Sub-phase 3A — Shared App Shell, Navigation & Reusable UI Primitives
- [ ] Create authenticated layout `src/app/(app)/layout.tsx` fetching verified server session
- [ ] Build `src/components/layout/AppShell.tsx` with Sidebar (`Dashboard`, `Master Profile`, `Career Vault`, `Tailor Resume`, `Applications`, plus `Admin Settings` strictly when `role === 'ADMIN'`), TopBar, mobile drawer, and Logout action
- [ ] Create reusable UI primitives in `src/components/ui/`:
  - [ ] `ToastProvider.tsx` (success/error/warning notifications)
  - [ ] `ConfirmModal.tsx` (destructive delete confirmation)
  - [ ] `Modal.tsx` (accessible dialog container)
  - [ ] `EmptyState.tsx` & `Skeleton.tsx`

## Sub-phase 3B — Master Profile, Education & Certifications APIs + `/profile` UI
- [ ] Create Zod validators in `src/lib/validators/profile.ts` (header URLs, education year ranges, certification dates)
- [ ] Implement `GET` & `PATCH` `/api/profile` (strict `session.userId`, whitelist editable fields only)
- [ ] Implement `GET`, `POST` `/api/education` and `PATCH`, `DELETE` `/api/education/[id]` (ownership checked on every mutation)
- [ ] Implement `GET`, `POST` `/api/certifications` and `PATCH`, `DELETE` `/api/certifications/[id]` (ownership checked on every mutation)
- [ ] Build `src/app/(app)/profile/page.tsx` with Master Header form, Education CRUD section, and Certifications CRUD section

## Sub-phase 3C — Career Vault Experiences & STAR WorkBullets APIs
- [ ] Create Zod validators in `src/lib/validators/vault.ts` (experience types/dates, STAR bullet fields, skill tag normalizer/deduper)
- [ ] Implement `GET`, `POST` `/api/experiences` (exclude raw `embedding` arrays from list JSON; return `hasEmbedding` & `embeddingModel`)
- [ ] Implement `PATCH`, `DELETE` `/api/experiences/[id]` (strict `session.userId` check; cascade deletes linked bullets)
- [ ] Implement `POST` `/api/bullets` (verify `experienceId` belongs to `session.userId`; run non-blocking `generateEmbedding()`; persist `embedding` + `embeddingModel`)
- [ ] Implement `PATCH`, `DELETE` `/api/bullets/[id]` (verify ownership via parent `Experience.userId`; refresh embedding on text/tag change without failing save if provider unavailable)

## Sub-phase 3D — `/vault` Interactive Career Vault UI
- [ ] Build `src/app/(app)/vault/page.tsx` with category tabs (`All`, `Work Experience`, `Internships`, `Projects`) and live search/filter (`?q=` query param support)
- [ ] Build `ExperienceModal.tsx` for adding/editing experiences (handles `isCurrent` toggle cleanly)
- [ ] Build `BulletLoggerModal.tsx` with guided STAR/XYZ fields (Action & Context, Measurable Result, interactive Skill Tag chip input with existing-tag suggestions)
- [ ] Render Experience cards with nested STAR bullets, metric highlight, skill chips, semantic index badge (`Indexed` / `Pending`), and delete confirmations

## Sub-phase 3E — `/dashboard` Real KPIs & Skill Proof Breakdown
- [ ] Implement `GET /api/dashboard/stats` computing real per-user totals, profile completeness, and Top 10 Skill Proof Breakdown
- [ ] Replace placeholder `src/app/(app)/dashboard/page.tsx` with KPI metric cards, interactive Skill Proof Breakdown horizontal bars (clicking filters `/vault`), and Quick Action shortcuts

## Sub-phase 3F — Phase 3 Audit, Regression & Verification
- [ ] Write validator & helper unit tests in `tests/phase3-vault.test.ts` (skill tag normalization, date validation, profile schema)
- [ ] Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` — **Pass Criteria:** 0 errors
- [ ] Multi-user IDOR security audit (using Demo Student vs. second test user):
  - [ ] Cross-user `PATCH`/`DELETE` on `Education`, `Certification`, `Experience`, `WorkBullet` → `404`/`403`
  - [ ] Cross-user `POST /api/bullets` with another user's `experienceId` → `404`/`403`
  - [ ] Verify `/api/experiences` response omits raw float vectors
- [ ] Functional checks:
  - [ ] Add/Edit/Delete Education & Certification persists on reload
  - [ ] Add/Edit WorkBullet populates `embedding` + `embeddingModel` in Local mode
  - [ ] Delete Experience removes child bullets via cascade (0 orphan rows)
  - [ ] Creating a bullet with embeddings disabled still succeeds (`embeddingStatus: 'pending'`)
- [ ] Regression check: Phases 1 (auth/RBAC) and 2 (admin settings/embeddings) still pass
- [ ] Live browser walkthrough of `/dashboard`, `/profile`, `/vault` (desktop + narrow viewport, 0 console/hydration errors)
- [ ] Update Phase 3 notes in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)
- [ ] Mark this tasklist `Completed` and proceed to [Phase 4 - JD Analyzer, Hybrid Ranker & Zero-Fabrication Rewriter.md](./Phase%204%20-%20JD%20Analyzer%2C%20Hybrid%20Ranker%20%26%20Zero-Fabrication%20Rewriter.md)
