# Phase 4 - JD Analyzer, Hybrid Ranker & Zero-Fabrication Rewriter

> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Paired Tasklist:** [Phase 4 - Tasklist.md](./Phase%204%20-%20Tasklist.md)
> **Living Walkthrough:** [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)

---

## Motive, Purpose & Outcome

- **Motive:** Implement the core intelligence that differentiates CareerVault AI from a basic CRUD form app — **Modules 3 & 4 + the AI rewriting portion of Module 5**: structured JD parsing, explainable mathematical 70/30 hybrid ranking, reproducible Before vs. After ATS scoring, and strictly grounded zero-fabrication bullet polishing.
- **Why This Phase Exists:** Everything in your project's value proposition (and academic evaluation!) depends on proving that hand-picking + fact-locked rephrasing genuinely improves JD alignment without inventing fake skills or burning through OpenRouter's free daily quota. Isolating and unit-testing the pure math engine first guarantees objective, deterministic, reproducible numbers.
- **What This Phase Accomplishes:**
  1. Pure, unit-tested math library (`src/lib/matching/`) computing Cosine Similarity, 70/30 Hybrid Bullet Relevance, Matched vs. Missing skills, and identical-formula **Baseline vs. Tailored ATS Match Scores** (plus keyword-only fallback).
  2. `POST /api/tailor/analyze` — extracts structured skills from a pasted JD via OpenRouter (with deterministic fallback), embeds the JD, ranks every bullet in the user's vault, auto-selects top 3–5 per experience, and computes Baseline score.
  3. `POST /api/tailor/rewrite` — performs **one single batched OpenRouter call** with strict zero-fabrication instructions, runs a **hallucination detector** flagging invented numbers/skills, generates a 2–3 line tailored summary, smart-sorts skills, and computes the Tailored ATS score.
  4. Interactive `/tailor` Studio UI with Skill Gap badges, Before vs. After score gauges, ranked bullet selector, and side-by-side **Original vs. AI-Tailored Diff** controls.
  5. Atomic `POST /api/tailor/save-draft` transaction saving `JobApplication` + initial `GeneratedResume` and routing cleanly into Phase 5's Resume Builder.

---

## Sub-phase 4A — Pure Matching & Reproducible ATS Scoring Engine

> **Helper Note (What this sub-phase does):** Writes the pure TypeScript math engine with **zero database or API dependencies**, so every formula can be tested rigorously with Vitest in milliseconds and explained line-by-line during viva.

### Key Modules (`src/lib/matching/`)
1. **`cosine.ts`:**
   - `cosineSimilarity(vecA: number[], vecB: number[]): number`
   - Guards against empty arrays, zero-magnitude vectors, `NaN`, or **mismatched vector lengths** (returns `null` on length mismatch so caller cleanly falls back!). Clamps result to `[0, 1]`.
2. **`skill-normalizer.ts`:**
   - Normalizes aliases consistently (e.g., `reactjs` / `React.js` → `react`, `postgres` / `PostgreSQL` → `postgresql`, `nodejs` / `Node.js` → `node.js`, `ts` → `typescript`, `js` → `javascript`).
   - Deterministic keyword tokenizer + stopword filter for fallback mode and exact JD skill detection.
3. **`scorer.ts`:**
   - `scoreBulletAgainstJD(bullet, parsedJD, jdVector, activeModelId)`:
     - Computes `skillOverlap` (`[0, 1]`, weighting required skills 2× and preferred skills 1×).
     - If `jdVector` exists AND `bullet.embeddingModel === activeModelId` AND equal length:
       `finalScore = round(100 * (0.70 * cosine + 0.30 * skillOverlap))` (`mode: 'hybrid'`).
     - Otherwise:
       `finalScore = round(100 * (0.65 * skillOverlap + 0.35 * tokenOverlap))` (`mode: 'keyword_fallback'`).
   - `rankAndHandPickBullets(experiences, parsedJD, jdVector, activeModelId, topK = 4)`:
     - Ranks bullets inside each experience from highest to lowest and auto-selects top `3–5` (default top `4`, minimum relevance threshold so blatantly unrelated bullets like poster design for a SQL role are auto-unchecked!).
   - `computeATSScore(resumeTexts, resumeSkills, parsedJD, resumeVector?, jdVector?)`:
     - Exact reproducible formula:
       `50% Required Skill Coverage + 20% Preferred Skill Coverage + 30% Semantic (or Keyword Responsibility) Alignment`.
     - Returns `{ score, requiredMatched, requiredMissing, preferredMatched, preferredMissing, breakdown }`.
   - `detectPotentialHallucinations(originalBullet, rewrittenText, userVaultSkills)`:
     - Extracts numbers/percentages/currencies from `rewrittenText` not present in `originalBullet` → flags `inventedMetricWarning`.
     - Scans known tech skill tokens in `rewrittenText` absent from `originalBullet` and `userVaultSkills` → flags `unverifiedSkillWarning`.

> **Why we do it this way:** Pure functions + Vitest assertions prove your 70/30 math, skill alias matching, Before/After fairness, and hallucination checks are 100% deterministic.

---

## Sub-phase 4B — JD Parser & Semantic Analysis API (`/api/tailor/analyze`)

> **Helper Note (What this sub-phase does):** Takes the user's pasted Job Description, Company Name, and Role Title, extracts structured requirements using OpenRouter `:free` (or deterministic keyword parser if offline/rate-limited), runs the 70/30 ranker across the user's Career Vault, and returns everything `/tailor` needs in one fast response.

### Flow (`POST /api/tailor/analyze`)
1. `requireAuth()` + Zod validate `{ companyName, roleTitle, rawJD }` (min 50 chars, max 25,000 chars).
2. Fetch the user's `Experience` + `WorkBullet` rows (strictly `where: { userId: session.userId }`). If vault is empty, return a friendly `400` prompting them to log at least 1 experience/bullet first.
3. **Structured JD Extraction:**
   - Call `callLLMJson` with strict Zod schema:
     `{ requiredSkills: string[], preferredSkills: string[], softSkills: string[], responsibilities: string[], seniority: string, keyActionVerbs: string[] }`.
   - **Graceful Fallback:** If OpenRouter throws `MISSING_KEY`, `RATE_LIMITED` (`429`), `TIMEOUT`, or `PROVIDER_DOWN` (and fallback is enabled in Admin Settings), run `extractJDFallback(rawJD)` using our built-in technical skill taxonomy + verb/sentence extractor and include `warning: "AI rate-limited/unavailable — analyzed using deterministic keyword mode"`!
4. **JD Embedding & Hybrid Ranking:**
   - Call `generateEmbedding(jdSummaryText)`.
   - Run `rankAndHandPickBullets()` across all vault experiences.
   - Compute **Baseline ATS Score** (using chronological unfiltered vault subset) and **Initial Selected ATS Score** (after hand-picking, before AI rephrasing).
5. Return `{ parsedJD, scoringMode, warning?, baselineScore, handPickedScore, matchedSkills, missingSkills, rankedExperiences }`.

---

## Sub-phase 4C — Batched Zero-Fabrication AI Rewriter API (`/api/tailor/rewrite`)

> **Helper Note (What this sub-phase does):** Sends **only** the user's selected real bullets to OpenRouter in **one single batched JSON request** to polish phrasing and write a 2–3 line professional summary — then checks every rewritten line with our hallucination detector and computes the final **Tailored ATS Score**.

### Flow (`POST /api/tailor/rewrite`)
1. `requireAuth()` + Zod validate `{ companyName, roleTitle, parsedJD, selectedBulletIds }`.
2. **Server-Side Verified Grounding (Security & Integrity Rule):**
   - Never trust bullet text sent from the client! Re-fetch the exact `WorkBullet` rows from PostgreSQL by `selectedBulletIds` AND `experience.userId === session.userId`.
3. **Single Batched OpenRouter Call:**
   - System prompt enforces the **Fact-Locked Contract**:
     - Return strict JSON `{ tailoredSummary: string, rewrittenBullets: [{ bulletId: string, tailoredText: string }] }`.
     - **STRICTLY FORBIDDEN:** Adding any programming language, framework, tool, job title, company, or numeric metric not explicitly present in the source bullet.
     - Keep each bullet concise (1–2 lines, active strong verb, incorporating relevant JD terminology *only* when truthful to the original work).
4. **Post-Rewrite Verification & Scoring:**
   - Run `detectPotentialHallucinations()` on every rewritten bullet — attach `warnings: string[]` if anything suspicious slipped through!
   - Smart-sort user's verified vault skills so JD-matching skills appear first.
   - Recompute **Tailored ATS Score** using the exact same `computeATSScore()` function (with re-embedded tailored text if embeddings are active) so **Before vs. After** is strictly apples-to-apples!
5. **Graceful Degradation:** If OpenRouter returns `429`/error, return original bullets unchanged with `aiUnavailable: true` and a helpful notice so the user can still manually polish and proceed to the Resume Builder!

---

## Sub-phase 4D — `/tailor` Interactive JD Analysis & Diff Review Studio UI

> **Helper Note (What this sub-phase does):** The centerpiece AI workflow screen where a user pastes a Job Description, watches the engine hand-pick their best work, inspects Before vs. After ATS scores and honest Skill Gaps, reviews every AI rewrite side-by-side, and clicks **"Open in Resume Builder"**.

### UI Flow (`src/app/(app)/tailor/page.tsx`)
1. **Step 1 — Job Target Intake Card:** Company Name, Target Role Title, Raw Job Description textarea (plus optional *"Load Sample JD"* helper button for quick demoing).
2. **Step 2 — Analysis & Score Dashboard (appears after clicking *Analyze & Match*):**
   - Clear banner if running in **Keyword Fallback Mode** (never fails silently!).
   - **ATS Match Score Card:** Visual **Baseline (Before)** vs. **Tailored (After)** meters + exact delta badge (e.g., `+32%`).
   - **Skill Gap Transparency Panel:** Matched Skills (green chips) vs. Missing Skills (amber/red chips, explicitly noting *"Not added to resume — honest skill gaps"*).
3. **Step 3 — Ranked Bullet Hand-Picker & Side-by-Side Diff Studio:**
   - Grouped by Experience; each bullet shows its **Relevance Score pill (0–100%)** and include/exclude checkbox.
   - Button: **`Tailor Selected Bullets with AI (1 API Call)`**.
   - Once rewritten, each selected bullet displays a crisp **Side-by-Side Diff**:
     - Left: **Original Verified Bullet**
     - Right: **AI-Tailored Bullet** (editable textarea + `Revert to Original` button + amber `Hallucination Check Warning` badge if any unverified metric/skill was flagged!).
   - Tailored 2–3 line **Professional Summary** editor + smart-sorted **Skills** preview.
4. **Primary CTA:** **`Save & Open in Resume Builder →`**

---

## Sub-phase 4E — Atomic Draft Creation & Builder Handoff API

> **Helper Note (What this sub-phase does):** Saves the analyzed `JobApplication` and its initial `GeneratedResume` together inside a single PostgreSQL **ACID transaction** (`prisma.$transaction`) so you never end up with a half-saved application, then redirects smoothly to `/builder/[id]`.

### Key Deliverables (`POST /api/tailor/save-draft`)
- Zod validates company, role, `rawJD`, `parsedJD`, `baselineScore`, `tailoredScore`, `tailoredSummary`, `selectedSkills`, and structured `selectedBulletsJson` (grouped by experience, preserving both `originalText` and `tailoredText` so the Builder can still show diffs!).
- Initializes `designConfigJson` with the default **Compact ATS Recommended** preset (imported from shared defaults introduced/aligned with Phase 5A).
- Runs `prisma.$transaction`: creates `JobApplication` (`status: 'DRAFT'`) + linked `GeneratedResume` (`versionNumber: 1`).
- Returns `201 Created` with `{ applicationId, resumeId }` → frontend navigates to `/builder/${resumeId}`.

---

## Sub-phase 4F — Phase 4 Audit, Regression & Verification

> **Helper Note (What this sub-phase does):** Verifies every mathematical formula with unit tests, confirms Backend vs. Frontend hand-picking behaves intuitively, proves graceful fallback under simulated `429` errors, confirms ACID transaction safety, and runs Phases 1–3 regression.

### Verification Checklist
1. **Unit Tests (`tests/phase4-matching.test.ts`):**
   - `cosineSimilarity`: identical vectors → `1.0`, orthogonal → `0.0`, zero vector → `0.0`, mismatched dimensions → `null`.
   - `scoreBulletAgainstJD`: Backend/SQL bullet scores higher than Graphic Design bullet on a Backend JD in **both** hybrid and keyword-fallback modes.
   - `computeATSScore`: Tailored subset scores objectively higher than generic unfiltered baseline on matching JD; identical formula verified.
   - `detectPotentialHallucinations`: catches invented percentage (`"95%"`) or invented tool (`"Kubernetes"`) not present in original bullet/vault.
2. **API & Resilience Checks:**
   - `/api/tailor/analyze` with simulated `429` or missing key gracefully returns keyword-fallback rankings + clear `warning`.
   - `/api/tailor/rewrite` rejects bullet IDs belonging to another user (`403`/`404`) — zero IDOR!
   - `/api/tailor/rewrite` issues **only 1** OpenRouter HTTP request regardless of whether 5 or 15 bullets are selected.
   - `/api/tailor/save-draft` rolls back atomically if an error occurs mid-transaction (zero orphan `JobApplication` rows).
3. **Build, Static & Regression Checks:**
   - `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build` all pass cleanly.
   - Regression check: Phases 1–3 (Auth, Admin Settings, Profile, Vault, Dashboard) unaffected.
4. **Live Browser Walkthrough:**
   - Test `/tailor` end-to-end with Demo Student account on both a Backend JD and a Frontend JD, verify hand-picking flips appropriately, review side-by-side Diff, and save draft cleanly.
5. **Documentation Sync:**
   - Complete [Phase 4 - Tasklist.md](./Phase%204%20-%20Tasklist.md) and update Phase 4 in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md).

---

**Next Phase →** [Phase 5 - Interactive Resume Builder & ATS PDF Studio.md](./Phase%205%20-%20Interactive%20Resume%20Builder%20%26%20ATS%20PDF%20Studio.md)
