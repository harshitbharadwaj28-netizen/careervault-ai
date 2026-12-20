# 00 - Master Roadmap & Project Audit

> **Project Title:** AI-Driven Modular Career Repository and Dynamic JD-Tailored Resume Engine
> **Working Application Name:** CareerVault AI / RoleFit
> **Execution Mode:** Strict Sequential (Phase 1 → Phase 8), with mandatory Audit, Regression & Verification at the end of every phase and a dedicated whole-project verification phase at Phase 8.
> **Budget Constraint:** 100% Free Stack (₹0 / \$0) — OpenRouter `:free` LLM + Dual Free Embeddings (Local Transformers.js & Free Cloud API) + Free PostgreSQL (Neon/Supabase/Local) + Free Next.js/Vercel.

---

## 1. Pre-Build Deep Audit Summary

Before writing a single line of code, the project requirements, environment, architecture, and security boundaries were audited thoroughly. Every finding below is baked directly into Phases 1–8.

### 1.1 Local Environment Findings (Windows Workspace)
| Check | Finding | Mitigation Built Into Plan |
|---|---|---|
| Node.js | `v24.17.0` installed | Verify native/binary compatibility for Prisma, `@huggingface/transformers` (`onnxruntime-node`), and `@react-pdf/renderer` during Phases 1, 2, and 5. |
| Git | `2.54.0.windows.1` installed | Standard `.gitignore` enforced from Sub-phase 1A so `.env`, `node_modules`, and `.next` are never tracked. |
| PowerShell Policy | `npm.ps1` blocked by Windows Execution Policy (`PSSecurityException`) | Always invoke `npm.cmd` and `npx.cmd` in terminal commands (documented across every tasklist and README). |
| PostgreSQL | Free cloud (Neon / Supabase) or local Postgres | Support standard `DATABASE_URL` with SSL (`?sslmode=require`) and clean Prisma singleton pooling (`lib/prisma.ts`). |

### 1.2 Architectural & Security Findings (Preventing Mistakes Early)
1. **Next.js Edge vs. Node Runtime Split:** `middleware.ts` runs on Edge runtime — it must **only** verify the signed JWT using `jose` and must **never** import Prisma or `bcryptjs`.
2. **Admin Role Bootstrap & Protection:** Never accept `role` from `/api/auth/register`. Provision the first `ADMIN` strictly via the seed script (or controlled server-side check when zero admins exist, explicitly guarded) so regular users can never self-elevate.
3. **Encrypted Admin Key Storage & SSRF Guard:** Store admin-configured API keys in `SystemSetting` encrypted with **AES-256-GCM** using `SETTINGS_ENCRYPTION_KEY` from `.env`. Never send plaintext keys to the browser (return masked values like `sk-or-••••1234`). Validate custom cloud base URLs (`https://` required; block loopback/private IP ranges in production to prevent SSRF).
4. **Dual Embedding Dimension Safety:** Local `Xenova/all-MiniLM-L6-v2` outputs **384-dim** vectors, while cloud embedding models output **768/1024-dim** vectors. Every `WorkBullet` stores `embeddingModel` alongside `embedding Float[]`. Cosine math checks `vecA.length === vecB.length` and matching model before computing; if mismatched, it safely falls back to skill-tag overlap and alerts the Admin with a **"Re-index All Bullets"** tool.
5. **Local Embeddings Bundling Safety:** Lazy-load `@huggingface/transformers` via dynamic `import()` and list `@huggingface/transformers` / `onnxruntime-node` in `serverExternalPackages` inside `next.config.ts` so Vercel cloud builds succeed when Cloud mode is active.
6. **OpenRouter `:free` Quota Protection (50 RPD / 20 RPM unfunded):**
   - Batch **all** selected bullets + summary into **one single LLM call** per rewrite (never 1 call per bullet).
   - Strip markdown fences (` ```json ... ``` `) before `JSON.parse`, validate strictly with **Zod**, allow **at most 1 retry**, and fall back gracefully to deterministic skill-tag/keyword matching on `429` or provider outage.
   - Cache parsed JD analysis in PostgreSQL so reloading never wastes extra requests.
7. **Non-Blocking Bullet Saves:** Saving a `WorkBullet` must always persist to PostgreSQL even if the active embedding service is temporarily offline (`embedding` stays empty/pending, surfaced by an inline badge).
8. **Preview ↔ PDF Parity:** Both the interactive Resume Builder live preview (`ResumePaperPreview.tsx`) and `@react-pdf/renderer` (`ResumePdfDocument.tsx`) consume the **exact same Zod-validated `designConfigJson`** so the downloaded PDF matches what is shown on screen.
9. **Safe Editable Builder vs. Master Vault Separation:** Editing bullets, summary, skills, or layout inside `/builder/[id]` updates `GeneratedResume` (`versionNumber++`) **without** mutating any row in the user's Master Career Vault (`Experience` / `WorkBullet`).
10. **Blueprint Discrepancies Resolved:**
    - Added the missing **`Certification`** table (Module 1's Education & Certifications Manager now maps 1-to-1 to the 3NF schema).
    - Added the **`SystemSetting`** table for encrypted admin AI/embedding settings.
    - Explicitly defined both the **70/30 Hybrid Bullet Score** and the **Baseline vs. Tailored ATS Match Score** mathematically (Section 3 below).
    - Added post-rewrite hallucination detection flagging any invented numbers/metrics or unverified skills.

---

## 2. Normalized 3NF Database Schema (8 Tables)

```mermaid
erDiagram
    User ||--o{ Education : has
    User ||--o{ Certification : holds
    User ||--o{ Experience : logs
    Experience ||--o{ WorkBullet : contains
    User ||--o{ JobApplication : tracks
    JobApplication ||--|| GeneratedResume : produces

    User {
        uuid id PK
        string email UK
        string passwordHash
        enum role "USER | ADMIN"
        string name
        string headline
        string phone
        string location
        string linkedinUrl
        string githubUrl
        string portfolioUrl
        datetime createdAt
    }
    Education {
        uuid id PK
        uuid userId FK
        string institution
        string degree
        string fieldOfStudy
        int startYear
        int endYear
        string grade
    }
    Certification {
        uuid id PK
        uuid userId FK
        string title
        string issuer
        string issueDate
        string expiryDate
        string credentialUrl
    }
    Experience {
        uuid id PK
        uuid userId FK
        enum type "JOB | INTERN | PROJECT"
        string title
        string organization
        string location
        string startDate
        string endDate
        boolean isCurrent
        string url
    }
    WorkBullet {
        uuid id PK
        uuid experienceId FK
        string actionText
        string metricText
        string[] skillTags
        float[] embedding
        string embeddingModel
        datetime updatedAt
    }
    JobApplication {
        uuid id PK
        uuid userId FK
        string companyName
        string roleTitle
        text rawJD
        json extractedSkills
        float baselineScore
        float tailoredScore
        enum status "DRAFT | APPLIED | INTERVIEWING | OFFER | REJECTED"
        datetime createdAt
        datetime updatedAt
    }
    GeneratedResume {
        uuid id PK
        uuid jobApplicationId UK_FK
        text tailoredSummary
        string[] selectedSkills
        json selectedBulletsJson
        json designConfigJson
        int versionNumber
        datetime updatedAt
    }
    SystemSetting {
        string key PK
        text encryptedValue
        boolean isSecret
        datetime updatedAt
    }
```

---

## 3. Locked Mathematical Formulas (Explainable & Reproducible)

### 3.1 Cosine Similarity (Normalized to `[0, 1]`)
Given bullet vector $\mathbf{A}$ and JD vector $\mathbf{B}$ of equal non-zero length:
$$\text{CosineSimilarity}(\mathbf{A}, \mathbf{B}) = \max\left(0, \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\| \cdot \|\mathbf{B}\|}\right)$$

### 3.2 Exact Skill-Tag Overlap (`[0, 1]`)
Let $S_{\text{req}}$ be normalized JD required skills, $S_{\text{pref}}$ be preferred skills, and $S_{\text{bullet}}$ be normalized bullet skill tags + tokenized tool terms from `actionText`:
- Weighted JD skill match for a bullet gives **2× weight** to required skills and **1× weight** to preferred skills, normalized against matched JD capacity (capped at `1.0`).

### 3.3 Hybrid Bullet Relevance Score (`0% – 100%`)
- **When valid matching embeddings exist:**
  $$\text{BulletScore} = 100 \times \left(0.70 \times \text{CosineSimilarity} + 0.30 \times \text{SkillOverlap}\right)$$
- **When embeddings are unavailable or in keyword-only fallback mode:**
  $$\text{BulletScore} = 100 \times \left(0.65 \times \text{SkillOverlap} + 0.35 \times \text{KeywordTokenOverlap}\right)$$

### 3.4 Reproducible Baseline vs. Tailored ATS Match Score (`0% – 100%`)
Both scores use the **exact same objective function** on two different resume texts so comparisons are strictly apples-to-apples:
$$\text{ATSScore}(R, \text{JD}) = 100 \times \left(0.50 \times \text{RequiredSkillCoverage}(R) + 0.20 \times \text{PreferredSkillCoverage}(R) + 0.30 \times \text{SemanticAlignment}(R, \text{JD})\right)$$
- **Baseline Score (Before):** Computed on a generic unfiltered resume built from the user's chronological vault (top default unranked bullets, unprioritized skills, no tailored summary).
- **Tailored Score (After):** Computed on the hand-picked, rephrased bullets + JD-prioritized skills + tailored summary.
- When embeddings are unavailable, the 30% semantic term gracefully substitutes normalized JD responsibility keyword coverage for **both** Baseline and Tailored so the delta remains fair and honest.

---

## 4. Sequential Execution Protocol

When implementation begins:
1. Work strictly in order: **Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 8**.
2. Inside each phase, implement **Sub-phase A → B → C → ... → Final Verification Sub-phase**.
3. After **every sub-phase**, report concisely in chat what was built and verified, tick off items in `Phase X - Tasklist.md`, and proceed directly to the next sub-phase.
4. At the **final sub-phase of each phase**, run the full phase audit, regression checks against all earlier phases, update [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md), report phase completion in chat, and immediately follow the **"Next Phase →"** link into the next phase until Phase 8 signs off.

---

## 5. Master Index of All 18 Artifacts

| # | Phase / Document | Plan / Guide Artifact | Paired Tasklist Artifact | Sub-phases |
|---|---|---|---|---|
| 0 | Master Roadmap & Audit | [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md) | — | — |
| 1 | End-to-End Walkthrough | [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md) | — | Living Doc |
| 2 | Phase 1 | [Phase 1 - Foundation, Database & Auth.md](./Phase%201%20-%20Foundation%2C%20Database%20%26%20Auth.md) | [Phase 1 - Tasklist.md](./Phase%201%20-%20Tasklist.md) | 1A – 1F |
| 3 | Phase 2 | [Phase 2 - Admin Settings & Dual Embedding Engine.md](./Phase%202%20-%20Admin%20Settings%20%26%20Dual%20Embedding%20Engine.md) | [Phase 2 - Tasklist.md](./Phase%202%20-%20Tasklist.md) | 2A – 2F |
| 4 | Phase 3 | [Phase 3 - Master Profile, Dashboard & Career Vault.md](./Phase%203%20-%20Master%20Profile%2C%20Dashboard%20%26%20Career%20Vault.md) | [Phase 3 - Tasklist.md](./Phase%203%20-%20Tasklist.md) | 3A – 3F |
| 5 | Phase 4 | [Phase 4 - JD Analyzer, Hybrid Ranker & Zero-Fabrication Rewriter.md](./Phase%204%20-%20JD%20Analyzer%2C%20Hybrid%20Ranker%20%26%20Zero-Fabrication%20Rewriter.md) | [Phase 4 - Tasklist.md](./Phase%204%20-%20Tasklist.md) | 4A – 4F |
| 6 | Phase 5 | [Phase 5 - Interactive Resume Builder & ATS PDF Studio.md](./Phase%205%20-%20Interactive%20Resume%20Builder%20%26%20ATS%20PDF%20Studio.md) | [Phase 5 - Tasklist.md](./Phase%205%20-%20Tasklist.md) | 5A – 5G |
| 7 | Phase 6 | [Phase 6 - Application Tracker & Evaluation Export.md](./Phase%206%20-%20Application%20Tracker%20%26%20Evaluation%20Export.md) | [Phase 6 - Tasklist.md](./Phase%206%20-%20Tasklist.md) | 6A – 6E |
| 8 | Phase 7 | [Phase 7 - UI Polish, Resilience & Deployment Prep.md](./Phase%207%20-%20UI%20Polish%2C%20Resilience%20%26%20Deployment%20Prep.md) | [Phase 7 - Tasklist.md](./Phase%207%20-%20Tasklist.md) | 7A – 7E |
| 9 | Phase 8 | [Phase 8 - Final End-to-End Verification & Security Audit.md](./Phase%208%20-%20Final%20End-to-End%20Verification%20%26%20Security%20Audit.md) | [Phase 8 - Tasklist.md](./Phase%208%20-%20Tasklist.md) | 8A – 8F |

---

## 6. Post-Build Reminder (Amity Major Project Submission Rules — Later Work)
When the application passes Phase 8 and you move to report writing & portal upload:
- **Title:** ≤ 12 words (Sentence Case on Title Page).
- **Length:** 15,000–20,000 words total; Abstract 500–1,000 words; Ch 1 ≥ 5 pages; Ch 3 ≥ 3 bulleted objectives + full research methodology; Ch 5 ≥ 3 paragraphs; Ch 6 ≥ 10–15 recommendations + 5–10 limitations.
- **Formatting:** Times New Roman 12 pt, double-spaced, 1-inch margins, running head on every page, US English + `-z-` spellings, APA 7th edition (no Wikipedia), source under every figure/table.
- **File & Integrity:** Report `.pdf` ≤ 2 MB, Plagiarism ≤ 15% (≥ 85% originality), signed & scanned Certificate + Declaration, Guide Resume (≥ 3 yrs relevant experience), real empirical data (use Phase 6 CSV export + real survey, never placeholder charts), plus 5 Viva answers on Amity Online Digital Campus.

---

**Start Execution Here →** [Phase 1 - Foundation, Database & Auth.md](./Phase%201%20-%20Foundation%2C%20Database%20%26%20Auth.md)
