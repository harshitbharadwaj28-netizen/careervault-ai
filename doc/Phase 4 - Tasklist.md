# Phase 4 - Tasklist (JD Analyzer, Hybrid Ranker & Zero-Fabrication Rewriter)

> **Plan Reference:** [Phase 4 - JD Analyzer, Hybrid Ranker & Zero-Fabrication Rewriter.md](./Phase%204%20-%20JD%20Analyzer%2C%20Hybrid%20Ranker%20%26%20Zero-Fabrication%20Rewriter.md)
> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Status:** `Not Started`

---

## Sub-phase 4A — Pure Matching & Reproducible ATS Scoring Engine
- [ ] Create `src/lib/matching/cosine.ts` (`cosineSimilarity` guarding empty, zero, `NaN`, and mismatched vector lengths)
- [ ] Create `src/lib/matching/skill-normalizer.ts` (alias map e.g. `reactjs → react`, `postgres → postgresql`, tokenizer, stopword filter)
- [ ] Create `src/lib/matching/fallback-parser.ts` (deterministic JD skill & verb extractor for keyword-only fallback mode)
- [ ] Create `src/lib/matching/scorer.ts`:
  - [ ] `scoreBulletAgainstJD` (70/30 hybrid with `embeddingModel` match check + 65/35 keyword fallback)
  - [ ] `rankAndHandPickBullets` (per-experience ranking, auto-selecting top 3–5 relevant bullets)
  - [ ] `computeATSScore` (reproducible 50% required + 20% preferred + 30% semantic/keyword formula)
  - [ ] `detectPotentialHallucinations` (flags invented numbers/metrics or unverified skills)
- [ ] Create shared default resume design config stub (`src/lib/resume/defaults.ts`) ready for Phase 4E & expanded in Phase 5A

## Sub-phase 4B — JD Parser & Semantic Analysis API (`/api/tailor/analyze`)
- [ ] Create Zod schemas in `src/lib/validators/tailor.ts` (`AnalyzeRequestSchema`, `ParsedJDSchema`, `RewriteRequestSchema`, `SaveDraftSchema`)
- [ ] Implement `POST /api/tailor/analyze`:
  - [ ] `requireAuth()` + validate input + fetch user's experiences & bullets
  - [ ] Call `callLLMJson` to extract structured JD JSON via OpenRouter `:free`
  - [ ] Fall back gracefully to `extractJDFallback()` on `RATE_LIMITED` (`429`) / `MISSING_KEY` / `PROVIDER_DOWN` with clear `warning`
  - [ ] Generate JD embedding via `generateEmbedding()`
  - [ ] Rank & hand-pick bullets, compute Baseline & Hand-Picked ATS scores, return Matched vs. Missing skills

## Sub-phase 4C — Batched Zero-Fabrication AI Rewriter API (`/api/tailor/rewrite`)
- [ ] Implement `POST /api/tailor/rewrite`:
  - [ ] `requireAuth()` + re-fetch selected `WorkBullet` rows strictly owned by `session.userId` (never trust client text)
  - [ ] Send **1 single batched OpenRouter request** with strict zero-fabrication system prompt
  - [ ] Validate JSON response with Zod (`tailoredSummary` + `rewrittenBullets[]`)
  - [ ] Run `detectPotentialHallucinations()` on every rewritten bullet and return per-bullet warning badges
  - [ ] Smart-sort verified user skills (JD-matched skills first) and recompute **Tailored ATS Score**
  - [ ] Handle OpenRouter `429`/outage gracefully by returning original bullets + `aiUnavailable: true`

## Sub-phase 4D — `/tailor` Interactive JD Analysis & Diff Review Studio UI
- [ ] Build `src/app/(app)/tailor/page.tsx` with clean multi-step studio layout
- [ ] Add JD Intake form (Company Name, Target Role Title, Raw JD textarea, optional Sample JD loader buttons)
- [ ] Add ATS Score Comparison card (Baseline vs. Tailored meters + delta pill) and Scoring Mode / Fallback warning banner
- [ ] Add Skill Gap Transparency panel (Matched green chips vs. Missing amber/red chips)
- [ ] Add Ranked Bullet Hand-Picker with per-bullet relevance %, include/exclude toggles, and `Tailor Selected Bullets with AI` trigger
- [ ] Add Side-by-Side Diff Review cards (Original vs. AI-Tailored editable text, `Revert` button, and Hallucination Warning badge)
- [ ] Add Tailored Summary editor and smart-sorted Skills editor

## Sub-phase 4E — Atomic Draft Creation & Builder Handoff API
- [ ] Implement `POST /api/tailor/save-draft`:
  - [ ] `requireAuth()` + Zod validation
  - [ ] Execute atomic `prisma.$transaction` creating `JobApplication` (`status: 'DRAFT'`) and linked `GeneratedResume` (`versionNumber: 1`, default `designConfigJson`, preserving `originalText` & `tailoredText`)
  - [ ] Return `201` with `{ applicationId, resumeId }`
- [ ] Wire `Save & Open in Resume Builder →` CTA on `/tailor` to call `/api/tailor/save-draft` and route to `/builder/[resumeId]`

## Sub-phase 4F — Phase 4 Audit, Regression & Verification
- [ ] Write thorough unit tests in `tests/phase4-matching.test.ts` (cosine edge cases, length mismatch, skill alias normalization, Backend vs. Frontend bullet ranking, Before vs. After ATS math, hallucination detector)
- [ ] Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` — **Pass Criteria:** all pass with 0 errors
- [ ] Security & resilience checks:
  - [ ] Confirm `/api/tailor/rewrite` rejects bullet IDs owned by another user (`403`/`404`)
  - [ ] Confirm `/api/tailor/rewrite` executes strictly **1** LLM call per batch
  - [ ] Verify fallback mode works cleanly when OpenRouter key is missing or returns `429`
  - [ ] Verify `/api/tailor/save-draft` creates both `JobApplication` and `GeneratedResume` atomically
- [ ] Regression check: Phases 1–3 (Auth, Admin, Profile, Vault, Dashboard) still pass
- [ ] Live browser walkthrough of `/tailor` with both a Backend JD and a Frontend JD
- [ ] Update Phase 4 notes in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)
- [ ] Mark this tasklist `Completed` and proceed to [Phase 5 - Interactive Resume Builder & ATS PDF Studio.md](./Phase%205%20-%20Interactive%20Resume%20Builder%20%26%20ATS%20PDF%20Studio.md)
