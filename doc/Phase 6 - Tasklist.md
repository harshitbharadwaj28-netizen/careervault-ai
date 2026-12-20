# Phase 6 - Tasklist (Application Tracker & Evaluation Export)

> **Plan Reference:** [Phase 6 - Application Tracker & Evaluation Export.md](./Phase%206%20-%20Application%20Tracker%20%26%20Evaluation%20Export.md)
> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Status:** `Not Started`

---

## Sub-phase 6A — Application Tracker & Analytics APIs
- [ ] Create Zod schemas in `src/lib/validators/applications.ts` (`StatusUpdateSchema`, query filter validation)
- [ ] Implement `GET /api/applications` (strict `session.userId`, supports `?q=`, `?status=`, `?sort=`, omits bulky `rawJD`, returns linked resume ID/version + summary stats)
- [ ] Implement `PATCH /api/applications/[id]` (ownership-checked status update / title rename)
- [ ] Implement `DELETE /api/applications/[id]` (ownership-checked cascade delete removing linked `GeneratedResume`)

## Sub-phase 6B — `/applications` Interactive Tracker UI
- [ ] Build `src/app/(app)/applications/page.tsx` with summary metric strip (`Total`, `Avg ATS Gain`, status counts)
- [ ] Add live search input, Status filter pills, Sort selector, `Export Metrics` menu, and `+ Tailor New Resume` CTA
- [ ] Build responsive application table/cards displaying Company & Role, Date, Before → After ATS score + delta badge, version pill, inline Status dropdown (optimistic update + error rollback), `Open in Builder`, quick `Download PDF`, and `Delete` with `ConfirmModal`
- [ ] Add clean Empty State linking to `/tailor`

## Sub-phase 6C — Empirical Evaluation Metrics Export (`CSV` & `JSON`)
- [ ] Create `src/lib/export/csv.ts` with RFC-4180 escaping + spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`)
- [ ] Implement `GET /api/applications/export` (`requireAuth()`, supports `?format=csv` and `?format=json`, sets `Content-Disposition` attachment header)
- [ ] Wire CSV and JSON download triggers in `/applications` toolbar

## Sub-phase 6D — Dashboard Integration (Live Application Stats & Recent Resumes)
- [ ] Update `GET /api/dashboard/stats` with live `tailoredResumesCount`, `averageBaselineScore`, `averageTailoredScore`, `averageScoreGain`, `applicationsByStatus`, and `recentApplications` (top 5)
- [ ] Update `src/app/(app)/dashboard/page.tsx` to display real application KPIs and a `Recent Tailored Resumes` card linking straight to `/builder/[id]`

## Sub-phase 6E — Phase 6 Audit, Regression & Verification
- [ ] Write unit tests in `tests/phase6-tracker-export.test.ts` (CSV escaping, formula-injection safety, empty-set average math)
- [ ] Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` — **Pass Criteria:** 0 errors
- [ ] Functional & security checks:
  - [ ] Search, status filter, sort, and inline status updates persist across page reloads
  - [ ] `Open in Builder` and quick `Download PDF` work for saved history rows
  - [ ] Deleting an application removes its linked `GeneratedResume` (0 orphan rows in DB)
  - [ ] CSV and JSON exports contain accurate per-user metrics and zero cross-user data
  - [ ] Cross-user IDOR test on `PATCH`/`DELETE /api/applications/[id]` → `404`
- [ ] Regression check: Phases 1–5 remain unbroken
- [ ] Live browser walkthrough of `/applications` and updated `/dashboard` (zero console/hydration errors)
- [ ] Update Phase 6 notes in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)
- [ ] Mark this tasklist `Completed` and proceed to [Phase 7 - UI Polish, Resilience & Deployment Prep.md](./Phase%207%20-%20UI%20Polish%2C%20Resilience%20%26%20Deployment%20Prep.md)
