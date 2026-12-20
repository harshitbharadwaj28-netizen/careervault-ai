# Phase 8 - Tasklist (Final End-to-End Verification & Security Audit)

> **Plan Reference:** [Phase 8 - Final End-to-End Verification & Security Audit.md](./Phase%208%20-%20Final%20End-to-End%20Verification%20%26%20Security%20Audit.md)
> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Status:** `Not Started`

---

## Sub-phase 8A — Full Automated Test Suite & Static Analysis Sweep
- [ ] Run `npx.cmd prisma validate` — **Pass Criteria:** 0 errors
- [ ] Run `npm.cmd run typecheck` — **Pass Criteria:** 0 errors
- [ ] Run `npm.cmd run lint` — **Pass Criteria:** 0 errors
- [ ] Run `npm.cmd test` — **Pass Criteria:** 100% of unit & integration tests across Phases 1–7 pass
- [ ] Run `npm.cmd run build` — **Pass Criteria:** clean production build

## Sub-phase 8B — Deep Security & Privacy Audit
- [ ] Auth audit: `bcryptjs` hashes in DB, `HttpOnly`/`SameSite=Lax` cookies, invalid/expired JWT rejected (`401`), register `{ "role": "ADMIN" }` blocked
- [ ] RBAC & Secrets audit: non-admin receives `403` on all `/api/admin/*`, `SystemSetting` stores AES-256-GCM ciphertext, `GET /api/admin/settings` returns masked values only, SSRF URL guard active
- [ ] Full cross-user IDOR audit (User A vs. User B):
  - [ ] `Education` (`PATCH`/`DELETE`)
  - [ ] `Certification` (`PATCH`/`DELETE`)
  - [ ] `Experience` (`PATCH`/`DELETE`)
  - [ ] `WorkBullet` (`POST`/`PATCH`/`DELETE`)
  - [ ] `/api/tailor/rewrite` (`selectedBulletIds`)
  - [ ] `GeneratedResume` (`/api/resumes/[id]` `GET`/`PATCH`)
  - [ ] `JobApplication` (`PATCH`/`DELETE`) & `/api/applications/export`
- [ ] Injection & AI safety audit: zero unsafe raw SQL, zero unsanitized `dangerouslySetInnerHTML`, CSV formula prefixes neutralized, prompt-injection JD flagged by hallucination detector
- [ ] Secret scan: verify `.env` is gitignored and zero real API keys/passwords exist in tracked files

## Sub-phase 8C — Full Live Browser End-to-End User Journey & PDF Proof
- [ ] Register fresh user → verify `/dashboard` → logout → login again
- [ ] Log in as `ADMIN` → `/admin/settings` → verify masked keys, `Test LLM Connection`, `Test Embedding Engine`, Vector Index Health
- [ ] Fill `/profile` (header, education, certifications) and `/vault` (experiences + mixed Frontend/Backend STAR bullets) → confirm `/dashboard` KPIs & Skill Proof Breakdown update accurately
- [ ] Run `/tailor` against a **Backend JD** AND a **Frontend JD** → confirm distinct top bullets hand-picked, Matched/Missing skills accurate, Before/After scores computed, side-by-side Diff works, draft saves atomically
- [ ] Open `/builder/[id]` → test all 4 tabs (`Layout`, `Sections`, `Styling`, `Header/Footer`), switch presets, edit a bullet inline, save & reload → verify persistence and confirm `/vault` Master Bullet stayed untouched
- [ ] Click `Download ATS PDF` → verify valid `%PDF-`, visual parity with preview, and **100% selectable linear single-column text extraction**
- [ ] Open `/applications` → verify history rows & score deltas, update status (`Draft → Applied → Interviewing`), reload, download CSV & JSON exports, verify contents, test safe confirm-delete

## Sub-phase 8D — Resilience, Free-Tier Rate-Limit & Dual-Embedding Stress Audit
- [ ] Switch Embedding Mode (`Local` ↔ `Cloud` / `Disabled`) → confirm mismatch warning appears and `/tailor/analyze` never crashes on mismatched vector lengths
- [ ] Run `Re-index All Bullets` → verify stale count drops to `0`
- [ ] Test simulated OpenRouter `429` / missing key → confirm graceful keyword fallback banner on `/tailor`, editable bullets preserved, and PDF download still succeeds
- [ ] Verify ranking speed over 100+ bullets remains fast (< 50ms in-memory cosine math)

## Sub-phase 8E — Final Walkthrough Completion & Known V1 Limitations Sync
- [ ] Finalize [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md) with final verified architecture, exact paths, test results, and resolved issues log
- [ ] Document honest V1 Limitations cleanly (ready for later Amity Chapter 6 reference)

## Sub-phase 8F — Project Sign-Off & Post-Build Handoff Checklist
- [ ] Confirm all 8 Phase Tasklists (`Phase 1` through `Phase 8`) are 100% checked off
- [ ] Record final Pass/Fail Sign-Off Scorecard in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)
- [ ] Mark this final tasklist `Completed` — CareerVault AI application is ready for evaluation benchmarking, Amity report writing, and portal submission!
