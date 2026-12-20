# Phase 6 - Application Tracker & Evaluation Export

> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Paired Tasklist:** [Phase 6 - Tasklist.md](./Phase%206%20-%20Tasklist.md)
> **Living Walkthrough:** [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)

---

## Motive, Purpose & Outcome

- **Motive:** Complete **Module 6 (Application & Resume Version Tracker)** so every tailored resume lives inside an organized, searchable company-wise history table with status tracking, one-click Builder reopening, quick PDF re-download, live Dashboard stats integration, and **real empirical metrics export (CSV/JSON)** ready for your later Amity Chapter 4 data analysis.
- **Why This Phase Exists:** Generating a tailored resume is only half the workflow — recruiters call weeks later, and candidates need to pull up the exact resume version they sent to Company X in one click while tracking whether each application is `Draft`, `Applied`, `Interviewing`, `Offer`, or `Rejected`. Adding real CSV/JSON export also guarantees you can collect authentic, reproducible Before-vs.-After benchmark numbers cleanly after the app is finished.
- **What This Phase Accomplishes:**
  1. Full Application Tracker APIs (`GET /api/applications`, `PATCH /api/applications/[id]`, `DELETE /api/applications/[id]`) with strict `userId` ownership and cascade deletion of linked `GeneratedResume`.
  2. Clean `/applications` Tracker UI with search, status filter pills, Baseline → Tailored score delta badges, inline interactive status dropdowns, `Open in Builder`, quick `Download PDF`, and confirm-delete.
  3. `/api/applications/export?format=csv|json` exporting real, clean benchmark metrics for empirical analysis.
  4. Real Application Tracker metrics & recent applications wired cleanly into `/dashboard`.

---

## Sub-phase 6A — Application Tracker & Analytics APIs

> **Helper Note (What this sub-phase does):** Exposes server-side list, search, filter, status update, and safe delete endpoints for `JobApplication` rows owned strictly by the logged-in user.

### API Endpoints
- `GET /api/applications`:
  - Supports optional query params: `?q=<search>`, `?status=DRAFT|APPLIED|INTERVIEWING|OFFER|REJECTED`, `?sort=newest|score_desc|company`.
  - Returns each application with its linked `generatedResume.id`, `versionNumber`, `updatedAt`, `companyName`, `roleTitle`, `baselineScore`, `tailoredScore`, `scoreDelta`, `status`, and matched/missing skill counts — omitting bulky `rawJD` from list rows to keep responses snappy.
  - Also returns top-level `summary` counts (`total`, `byStatus`, `avgBaseline`, `avgTailored`, `avgImprovement`).
- `PATCH /api/applications/[id]`:
  - Zod validates `status` (`DRAFT` | `APPLIED` | `INTERVIEWING` | `OFFER` | `REJECTED`), optional `companyName` / `roleTitle` rename.
  - Strict `where: { id, userId: session.userId }` ownership check (`404` if not owned).
- `DELETE /api/applications/[id]`:
  - Ownership-verified delete; PostgreSQL `ON DELETE CASCADE` removes the linked `GeneratedResume` atomically (zero orphan records).

---

## Sub-phase 6B — `/applications` Interactive Tracker UI

> **Helper Note (What this sub-phase does):** Builds the clean, scannable Application History dashboard where users manage every tailored resume they have created.

### UI Features (`src/app/(app)/applications/page.tsx`)
1. **Top Summary Strip:** Total Applications, Average Before → After ATS Gain (e.g., `+28%`), and pipeline counts (`Draft`, `Applied`, `Interviewing`, `Offer`).
2. **Toolbar:** Live search by Company or Role, Status filter pills, Sort selector, and **`Export Metrics (CSV / JSON)`** dropdown button + **`+ Tailor New Resume`** primary button.
3. **Application History Table (responsive card layout on narrow screens):**
   - Columns: `Company & Role`, `Created / Updated`, `ATS Score (Before → After + Delta)`, `Version`, `Status` (interactive colored select pill with optimistic update + rollback on error), and `Actions` (`Open in Builder`, `Download PDF`, `Delete` with `ConfirmModal`).
4. **Friendly Empty State:** Guides new users straight to `/tailor` if no applications exist yet.

---

## Sub-phase 6C — Empirical Evaluation Metrics Export (`CSV` & `JSON`)

> **Helper Note (What this sub-phase does):** Lets you export your **real measured** Before vs. After ATS scores and skill-gap counts with one click — zero manual copying, zero formula errors when you later run your benchmark study for Amity Chapter 4!

### Key Deliverables (`GET /api/applications/export`)
- Supports `?format=csv` (default) and `?format=json`.
- Scoped strictly to `session.userId`.
- Columns exported: `applicationId`, `companyName`, `roleTitle`, `createdAt`, `status`, `baselineAtsScore`, `tailoredAtsScore`, `scoreDelta`, `requiredSkillsCount`, `matchedSkillsCount`, `missingSkillsCount`, `selectedBulletsCount`, `resumeVersion`.
- Proper RFC-4180 CSV escaping (guards against commas, quotes, newlines, and spreadsheet formula injection starting with `=`, `+`, `-`, `@`!).
- Sets `Content-Disposition: attachment; filename="careervault-evaluation-metrics.csv"`.

> **Why we do it this way:** Sanitizing CSV cells against formula injection (`=`, `+`, `-`, `@`) is a classic real-world web security best practice — and gives you a crisp, trustworthy dataset ready for Excel/SPSS/Python charts later.

---

## Sub-phase 6D — Dashboard Integration (Live Application Stats & Recent Resumes)

> **Helper Note (What this sub-phase does):** Connects Phase 6's live application records back into `/dashboard` so the home screen reflects the full CareerVault lifecycle in real time.

### Key Deliverables
- Extend `GET /api/dashboard/stats` to include real `tailoredResumesCount`, `averageBaselineScore`, `averageTailoredScore`, `averageScoreGain`, `applicationsByStatus`, and `recentApplications` (latest 5 with direct `Open in Builder` links).
- Update `/dashboard` UI cards to replace any `—` placeholders with live numbers and display a **"Recent Tailored Resumes"** quick-access card.

---

## Sub-phase 6E — Phase 6 Audit, Regression & Verification

> **Helper Note (What this sub-phase does):** Verifies application tracking, status persistence, cascade deletion, CSV/JSON export formatting & security, Dashboard integration, and full regression across Phases 1–5.

### Verification Checklist
1. **Unit Tests (`tests/phase6-tracker-export.test.ts`):**
   - CSV serializer properly escapes commas, double-quotes, newlines, and neutralizes formula-injection prefixes (`=CMD()`, `+1`, `@SUM`).
   - Score delta and average improvement helpers handle empty sets (`0` applications) cleanly without `NaN`.
2. **Functional & Security Checks:**
   - Save 2+ tailored resumes → verify both appear in `/applications` with accurate Before/After scores and version numbers.
   - Change status `DRAFT → APPLIED → INTERVIEWING` → persists after reload.
   - Click `Open in Builder` → opens exact saved resume in `/builder/[id]`; click `Download PDF` → downloads valid selectable PDF.
   - Delete an application → verify both `JobApplication` and its linked `GeneratedResume` are removed in PostgreSQL (0 orphan resumes).
   - Download both CSV and JSON exports → confirm clean headers, valid rows, and zero data from other users!
   - Cross-user IDOR check: User B trying `PATCH`/`DELETE /api/applications/[userAId]` → `404`.
3. **Build, Static & Regression Checks:**
   - `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build` all pass.
   - Regression check: Phases 1–5 remain completely unbroken.
4. **Live Browser Walkthrough:**
   - Inspect `/applications` and updated `/dashboard` (desktop & narrow width), verifying zero console/hydration errors.
5. **Documentation Sync:**
   - Complete [Phase 6 - Tasklist.md](./Phase%206%20-%20Tasklist.md) and update Phase 6 in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md).

---

**Next Phase →** [Phase 7 - UI Polish, Resilience & Deployment Prep.md](./Phase%207%20-%20UI%20Polish%2C%20Resilience%20%26%20Deployment%20Prep.md)
