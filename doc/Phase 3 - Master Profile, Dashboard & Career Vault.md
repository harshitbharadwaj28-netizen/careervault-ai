# Phase 3 - Master Profile, Dashboard & Career Vault

> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Paired Tasklist:** [Phase 3 - Tasklist.md](./Phase%203%20-%20Tasklist.md)
> **Living Walkthrough:** [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)

---

## Motive, Purpose & Outcome

- **Motive:** Build the authenticated CareerVault workspace and **Modules 1 & 2** — giving every user a clean, private Master Career Repository where they log their contact header, education, certifications, jobs, internships, projects, and STAR work bullets once, with real-time Dashboard analytics and automatic background embeddings.
- **Why This Phase Exists:** Before CareerVault can match or tailor anything against a Job Description (Phase 4) or render an ATS PDF (Phase 5), users need a trustworthy, well-structured vault of **verified career data** isolated strictly to their own account (`userId = session.userId`).
- **What This Phase Accomplishes:**
  1. The unified authenticated application shell (sidebar navigation, role-aware Admin link, mobile drawer, toast notifications, confirm modals, loading/empty states).
  2. Full CRUD for **Master Profile**, **Education**, and **Certifications** (`/profile`).
  3. Full CRUD for **Experiences** (`JOB`, `INTERN`, `PROJECT`) and guided **STAR/XYZ Work Bullets** (`/vault`) with skill-tag normalization and **non-blocking automatic embedding generation** using Phase 2's active embedding engine.
  4. Real-data **`/dashboard`** KPI cards and **Skill Proof Breakdown** visualization.
  5. Verified per-user data isolation (zero IDOR vulnerabilities) and regression verification across Phases 1–3.

---

## Sub-phase 3A — Shared App Shell, Navigation & Reusable UI Primitives

> **Helper Note (What this sub-phase does):** Creates the clean, modern visual frame shared by every logged-in screen (`/dashboard`, `/profile`, `/vault`, `/tailor`, `/applications`, `/admin/settings`) plus small reusable UI components so every page feels consistent and crisp.

### Key Deliverables
1. **Authenticated Layout (`src/app/(app)/layout.tsx`):**
   - Server-checks session; passes sanitized `{ name, email, role }` to the shell.
   - Left Sidebar Navigation with active route highlight:
     - `Dashboard` (`/dashboard`)
     - `Master Profile` (`/profile`)
     - `Career Vault` (`/vault`)
     - `Tailor Resume` (`/tailor`)
     - `Applications` (`/applications`)
     - `Admin Settings` (`/admin/settings`) — rendered **strictly** when `role === 'ADMIN'`.
   - Top Bar with user avatar/initials, quick *"New Tailored Resume"* CTA button, mobile hamburger drawer, and Logout button.
2. **Reusable UI Primitives (`src/components/ui/`):**
   - `ToastProvider` (success / error / warning feedback banners)
   - `ConfirmModal` (guards destructive deletes like deleting an Experience and its linked bullets)
   - `EmptyState` (friendly call-to-action when a user hasn't logged experiences or bullets yet)
   - `Badge`, `Card`, `Modal`, `Skeleton` helpers

> **Why we do it this way:** Building one shared shell and modal/toast system upfront prevents duplicated CSS and inconsistent error alerts across Phases 3–6.

---

## Sub-phase 3B — Master Profile, Education & Certifications APIs + `/profile` UI

> **Helper Note (What this sub-phase does):** Lets the user enter their resume contact header, degrees, and certifications once so every tailored resume automatically pulls accurate personal details without retyping.

### Backend APIs (Every query strictly scoped to `session.userId`)
- `GET /api/profile` & `PATCH /api/profile`:
  - Zod validates `name`, `headline`, `phone`, `location`, `linkedinUrl`, `githubUrl`, `portfolioUrl` (valid URL format or empty string).
  - Never allows changing `role`, `passwordHash`, or `id`.
- `GET /api/education`, `POST /api/education`, `PATCH /api/education/[id]`, `DELETE /api/education/[id]`:
  - Validates `institution`, `degree`, `fieldOfStudy`, `startYear` (1970–2040), `endYear` (`>= startYear` if provided), `grade`.
  - Ownership check before update/delete (`where: { id, userId: session.userId }`; returns `404` if owned by another user).
- `GET /api/certifications`, `POST /api/certifications`, `PATCH /api/certifications/[id]`, `DELETE /api/certifications/[id]`:
  - Validates `title`, `issuer`, `issueDate`, `expiryDate`, `credentialUrl`.
  - Strict `userId` ownership check.

### UI (`src/app/(app)/profile/page.tsx`)
- Three clean stacked cards/tabs:
  1. **Resume Header Details** (Full Name, Professional Headline, Email [read-only display], Phone, City/Country, LinkedIn, GitHub, Portfolio) with instant Save feedback.
  2. **Education Manager** (List + Add/Edit Modal + Delete confirmation).
  3. **Certifications Manager** (List + Add/Edit Modal + Delete confirmation).

---

## Sub-phase 3C — Career Vault Experiences & STAR WorkBullets APIs

> **Helper Note (What this sub-phase does):** Powers the core relational hierarchy (`User → Experience → WorkBullet`). Whenever a bullet is created or edited, the server normalizes its skill tags and calls Phase 2's `generateEmbedding()` to store the vector + `embeddingModel` automatically — without ever blocking or losing the bullet if embeddings fail.

### Backend APIs
- `GET /api/experiences`: Lists the logged-in user's experiences ordered newest-first, including nested `bullets` (excluding raw `Float[]` embedding arrays from list JSON to keep payloads fast — return `hasEmbedding: boolean` and `embeddingModel` instead!).
- `POST /api/experiences`, `PATCH /api/experiences/[id]`, `DELETE /api/experiences/[id]`:
  - Zod validates `type` (`JOB` | `INTERN` | `PROJECT`), `title`, `organization`, `location`, `startDate`, `endDate`, `isCurrent`, `url`.
  - `DELETE` relies on PostgreSQL `ON DELETE CASCADE` to remove linked `WorkBullet` rows cleanly (zero orphans!).
- `POST /api/bullets` & `PATCH /api/bullets/[id]` & `DELETE /api/bullets/[id]`:
  - Verifies the target `experienceId` belongs strictly to `session.userId`!
  - Guided STAR/XYZ fields: `actionText` (required, 10–500 chars), `metricText` (optional, e.g., *"Reduced API latency by 40%"*), `skillTags` (array of strings, trimmed, deduplicated case-insensitively, e.g., `["React", "Node.js", "PostgreSQL"]`).
  - **Automatic Non-Blocking Embedding:** Builds embedding input string (`${actionText} ${metricText ?? ''} Skills: ${skillTags.join(', ')}`), calls `generateEmbedding()`, and saves `embedding` + `embeddingModel`. If embedding returns `null`, still saves the bullet with `embedding: []` and returns `{ bullet, embeddingStatus: 'pending' }`.

> **Why we do it this way:** Stripping raw 384/768-float arrays from list responses saves bandwidth, and non-blocking embedding guarantees users never lose work if they're offline or switching AI providers.

---

## Sub-phase 3D — `/vault` Interactive Career Vault UI

> **Helper Note (What this sub-phase does):** Gives users a clean, fast Career Manager screen where they add jobs, internships, and projects, log unlimited STAR achievements under each entry, tag skills, and immediately see whether each bullet is semantically indexed.

### UI Features (`src/app/(app)/vault/page.tsx`)
1. **Filter & Search Bar:**
   - Category tabs: `All`, `Work Experience`, `Internships`, `Projects` (with live counts).
   - Search box filtering across titles, organizations, bullet text, and skill tags.
2. **Experience Cards (Accordion / Expandable):**
   - Header showing role title, organization, dates (or *Present*), type badge, bullet count, Edit / Delete buttons.
   - Inside each card: list of saved STAR bullets displaying:
     - **Action** text + highlighted **Measurable Result** badge (if entered)
     - Clean **Skill Tag** chips
     - Subtle **Indexed / Pending** semantic status pill
     - Inline Edit & Delete controls
3. **Guided STAR / XYZ Work-Item Logger Form/Modal:**
   - Clearly labeled 3-field helper prompts:
     1. *What you did (Action & Context)* — placeholder example shown
     2. *Measurable Result (Metric / Impact)* — placeholder example shown
     3. *Skill Tags* — interactive tag chip input (Enter or comma adds tag, backspace removes, auto-suggests tags already in your vault!)

---

## Sub-phase 3E — `/dashboard` Real KPIs & Skill Proof Breakdown

> **Helper Note (What this sub-phase does):** Replaces Phase 1's placeholder dashboard with real PostgreSQL-backed analytics showing how rich your Career Vault is and which skills have the strongest logged evidence.

### Key Deliverables
1. **Stats API (`GET /api/dashboard/stats`):**
   - Computes real aggregates strictly for `session.userId`:
     - `totalExperiences` (broken down by `JOB`, `INTERN`, `PROJECT`)
     - `totalBullets` + `indexedBullets`
     - `uniqueSkillsCount`
     - `tailoredResumesCount` & `averageTailoredScore` (shows `—` cleanly until Phase 4/6 populates applications)
     - `profileCompleteness` (% of header/education/vault basics filled, with actionable prompts)
     - `skillProofBreakdown`: Top 10 skills ranked by number of logged `WorkBullet` achievements (e.g., `React — 6 achievements`, `PostgreSQL — 4 achievements`)
2. **Dashboard UI (`src/app/(app)/dashboard/page.tsx`):**
   - 5 crisp KPI summary cards.
   - Visual **Skill Proof Breakdown** horizontal bar card (clicking any skill jumps to `/vault?q=<skill>`!).
   - **Quick Start / Next Action** strip (`Complete Master Profile`, `Add Work Bullet`, `Tailor Resume for a JD`).

---

## Sub-phase 3F — Phase 3 Audit, Regression & Verification

> **Helper Note (What this sub-phase does):** Verifies CRUD reliability, PostgreSQL cascade integrity, strict multi-user IDOR isolation (User A can never touch User B's data), live browser UX, and Phases 1–2 regression.

### Verification Checklist
1. **IDOR & Security Isolation Tests (`tests/phase3-vault-idor.test.ts` or API integration checks):**
   - Create/use two distinct users (**User A** and **User B**).
   - User A tries `PATCH`/`DELETE` on User B's `Education`, `Certification`, `Experience`, and `WorkBullet` → **all rejected with `404`/`403`**, zero DB rows mutated.
   - User A tries `POST /api/bullets` attaching a bullet to User B's `experienceId` → **rejected with `404`/`403`**.
   - `GET /api/experiences` never leaks raw `embedding` arrays or another user's records.
2. **Functional & Cascade Checks:**
   - Profile header, Education, and Certification full Create → Read → Update → Delete cycle works and persists across page reload.
   - Adding a `WorkBullet` automatically saves `embedding` + `embeddingModel` when Local embedding mode is active.
   - Deleting an `Experience` cascades and removes all its `WorkBullet` rows in PostgreSQL (verified by count = 0).
   - Disabling embeddings in Admin Settings still allows creating/editing bullets cleanly (`embeddingStatus: 'pending'`).
3. **Build, Static & Regression Checks:**
   - `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` all pass.
   - Phases 1–2 regression: Auth flows and `/admin/settings` remain 100% functional.
4. **Live Browser Walkthrough:**
   - Visually inspect `/dashboard`, `/profile`, and `/vault` (desktop & narrow width), verifying zero console or React hydration errors.
5. **Documentation Sync:**
   - Complete [Phase 3 - Tasklist.md](./Phase%203%20-%20Tasklist.md) and update Phase 3 in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md).

---

**Next Phase →** [Phase 4 - JD Analyzer, Hybrid Ranker & Zero-Fabrication Rewriter.md](./Phase%204%20-%20JD%20Analyzer%2C%20Hybrid%20Ranker%20%26%20Zero-Fabrication%20Rewriter.md)
