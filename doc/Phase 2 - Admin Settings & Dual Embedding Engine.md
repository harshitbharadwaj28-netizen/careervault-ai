# Phase 2 - Admin Settings & Dual Embedding Engine

> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Paired Tasklist:** [Phase 2 - Tasklist.md](./Phase%202%20-%20Tasklist.md)
> **Living Walkthrough:** [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)

---

## Motive, Purpose & Outcome

- **Motive:** Build the complete, 100% free (₹0 / \$0) AI infrastructure and secure Admin Control Panel before wiring it into the Career Vault (Phase 3) and JD Tailoring Engine (Phase 4).
- **Why This Phase Exists:** CareerVault uses two distinct AI jobs: (1) **LLM reasoning** (parsing Job Descriptions into structured JSON and polishing bullets via **OpenRouter `:free`**) and (2) **Semantic Embeddings** (converting sentences into numeric meaning vectors via **both** Local Transformers.js and a Free Cloud Embedding API). Keeping API keys encrypted in the database, cleanly configurable in `/admin/settings`, and rigorously tested here prevents rate-limit surprises, vector dimension mismatches, and key leaks across the rest of the app.
- **What This Phase Accomplishes:**
  1. AES-256-GCM encryption/decryption for storing API keys securely in `SystemSetting` (with masked previews & `.env` fallbacks).
  2. A hardened OpenRouter LLM adapter (`openrouter/free` + custom model ID, markdown fence stripping, Zod JSON validation, 1-retry cap, graceful `429` handling).
  3. A **Dual Embedding Engine** supporting both **Local (`@huggingface/transformers` — `Xenova/all-MiniLM-L6-v2`)** and **Free Cloud Embedding API** (Hugging Face Inference / Gemini free tier / OpenAI-compatible `/embeddings`), with `embeddingModel` tracking.
  4. An `ADMIN`-only `/admin/settings` UI with live **Test LLM**, **Test Embedding**, **Keyword-Only Fallback toggle**, and **Re-index All Bullets** tool whenever the embedding provider changes.

---

## Sub-phase 2A — AES-256-GCM Secret Encryption & `SystemSetting` Service

> **Helper Note (What this sub-phase does):** Ensures no API key is ever saved in plain text inside PostgreSQL or sent back to a browser in readable form. Even if someone dumps the database, keys remain encrypted unless they also possess the server's `.env` encryption secret.

### Key Deliverables
1. **Crypto Helper (`src/lib/crypto.ts`):**
   - Uses Node's built-in `crypto` module (`aes-256-gcm` with a fresh random 12-byte IV + 16-byte auth tag per encryption).
   - Derives a 32-byte key cleanly from `SETTINGS_ENCRYPTION_KEY` in `.env` (fails fast with clear error if missing).
   - Exports `encryptSecret(plaintext)`, `decryptSecret(ciphertext)`, and `maskSecret(plaintext)` (e.g., `sk-or-v1-abc...1234` → `sk-or-••••1234`).
2. **SSRF URL Validator (`src/lib/url-guard.ts`):**
   - Validates admin-entered custom API base URLs: must be valid `https://` URL (allows `http://localhost` only in `NODE_ENV !== 'production'`, blocks private/link-local metadata IPs like `169.254.169.254` or `10.x.x.x` in production).
3. **Settings Service (`src/lib/settings.ts`):**
   - Typed `AIConfig` structure covering:
     - `llmProvider` (`openrouter` | `openai_compatible`)
     - `llmBaseUrl` (default `https://openrouter.ai/api/v1`)
     - `llmModel` (default `openrouter/free`)
     - `llmApiKey` (secret — falls back to `process.env.OPENROUTER_API_KEY`)
     - `embeddingMode` (`local` | `cloud` | `disabled`)
     - `localEmbeddingModel` (default `Xenova/all-MiniLM-L6-v2`)
     - `cloudEmbeddingProvider` (`huggingface` | `openai_compatible` | `gemini`)
     - `cloudEmbeddingBaseUrl`
     - `cloudEmbeddingModel`
     - `cloudEmbeddingApiKey` (secret — falls back to env)
     - `enableKeywordFallback` (boolean, default `true`)
   - `getRuntimeAIConfig()` (server-only — returns decrypted values with `.env` fallbacks).
   - `getSanitizedAIConfig()` (for `/admin/settings` UI — replaces secrets with `hasKey: boolean` + `maskedKey` only!).
   - `saveAIConfig(input)` — if a secret field is left blank in the UI, preserves the existing stored secret; supports explicit `"Clear Key"` action.

> **Why we do it this way:** Returning only masked keys guarantees that even a compromised browser session or network inspector cannot exfiltrate your OpenRouter or Cloud Embedding API keys.

---

## Sub-phase 2B — OpenRouter Free-Tier LLM Adapter

> **Helper Note (What this sub-phase does):** Creates one central server helper (`src/lib/ai/llm.ts`) that talks to OpenRouter's OpenAI-compatible Chat Completions endpoint (`POST /chat/completions`), cleans up quirks common in free models (like wrapping JSON in triple backticks), validates output with Zod, and handles `429` daily/minute limits cleanly without crashing the app.

### Key Deliverables (`src/lib/ai/llm.ts`)
1. **Standardized Request Wrapper:**
   - Sends `Authorization: Bearer <key>`, `HTTP-Referer`, `X-Title: CareerVault AI`, configurable `timeoutMs` (e.g., 25s via `AbortController`).
   - Supports `model` override (default `openrouter/free`, or any `:free` model ID configured in Admin Settings).
2. **Structured JSON Helper (`callLLMJson<T>(prompt, zodSchema)`):**
   - Strips markdown fences (` ```json ... ``` `) and extracts the outermost JSON object if a free model adds conversational preamble.
   - Parses JSON and validates strictly against the passed **Zod schema**.
   - **Retry budget:** Maximum **1 retry** on malformed JSON (never retries blindly on `429` or `401` so we don't waste the 50 requests/day free cap!).
3. **Structured Error Taxonomy (`AIProviderError`):**
   - Clean typed error codes: `MISSING_KEY`, `RATE_LIMITED` (`429`), `UNAUTHORIZED` (`401`), `TIMEOUT`, `INVALID_JSON`, `PROVIDER_DOWN`.
   - Callers (like Phase 4's `/tailor`) catch `RATE_LIMITED` / `PROVIDER_DOWN` and switch smoothly to keyword-only fallback with a helpful UI banner.

> **Why we do it this way:** Free OpenRouter accounts get 50 requests/day and 20 requests/minute, and *failed* calls count toward the limit. Smart retry discipline + clean error codes make your app feel reliable even under tight free limits.

---

## Sub-phase 2C — Dual Embedding Engine (Local Transformers.js + Free Cloud API)

> **Helper Note (What this sub-phase does):** Turns any sentence (a Work Bullet or a Job Description) into a list of numbers representing its meaning. You can toggle between **Local mode** (runs right inside Node.js for free with zero rate limits) and **Cloud mode** (calls a free cloud embedding API — lightweight for Vercel deployment).

### Key Deliverables (`src/lib/ai/embeddings.ts`)
1. **Unified Interface:**
   - `generateEmbedding(text: string): Promise<{ vector: number[]; modelId: string } | null>`
   - `getActiveEmbeddingModelId(): Promise<string>` (e.g., `local:Xenova/all-MiniLM-L6-v2` vs. `cloud:BAAI/bge-small-en-v1.5`).
2. **Mode 1 — Local Transformers.js (`@huggingface/transformers`):**
   - Install `@huggingface/transformers`.
   - Add `serverExternalPackages: ['@huggingface/transformers', 'onnxruntime-node']` to `next.config.ts` so Next.js never tries to webpack-bundle native ONNX binaries.
   - **Lazy dynamic `import('@huggingface/transformers')`** + module-level singleton pipeline (`feature-extraction`, `Xenova/all-MiniLM-L6-v2`, `pooling: 'mean'`, `normalize: true`) → produces crisp **384-dim** normalized vectors.
   - First call downloads/caches the small model locally (~23 MB quantized); subsequent calls run in milliseconds!
3. **Mode 2 — Free Cloud Embedding API:**
   - Supports:
     - **Hugging Face Inference API** (free token, e.g., `sentence-transformers/all-MiniLM-L6-v2` or `BAAI/bge-small-en-v1.5`)
     - **OpenAI-compatible `/embeddings` endpoint** (custom base URL + model + key)
     - **Google Gemini free embedding endpoint** (if user chooses to paste a free Gemini key in Admin Settings)
   - Strict timeout (`15s`) and numeric array validation (`vector.every(Number.isFinite)`).
4. **Non-Blocking Failure Policy:**
   - If `embeddingMode === 'disabled'` or the provider errors/times out, returns `null` (and logs structured warning) instead of crashing bullet saves or JD analysis.

> **Why we do it this way:** Storing `modelId` (e.g., `local:Xenova/all-MiniLM-L6-v2`) directly on each `WorkBullet` lets us detect dimension mismatches immediately when you toggle modes in `/admin/settings`.

---

## Sub-phase 2D — Admin Settings, Connection Test & Bullet Re-index APIs

> **Helper Note (What this sub-phase does):** Exposes strictly `ADMIN`-protected backend routes so the Admin Panel can read masked settings, save encrypted keys, test live LLM and Embedding calls, and re-index all saved `WorkBullet` embeddings whenever the embedding model changes.

### API Endpoints (Every route calls `requireAdmin()` first → `403` for regular users!)
- `GET /api/admin/settings`: Returns sanitized `AIConfig` (masked keys only) + **Embedding Health Summary** (`totalBullets`, `indexedWithActiveModel`, `staleOrMissingCount`, `activeModelId`).
- `PATCH /api/admin/settings`: Zod-validates payload, checks URLs with `url-guard.ts`, encrypts updated keys, persists to `SystemSetting`, returns updated sanitized config.
- `POST /api/admin/test-llm`: Runs a tiny low-token test prompt (`Return JSON {"ok": true}`) against the currently saved (or submitted) LLM config and reports latency, model used, and clear diagnostic error if failed.
- `POST /api/admin/test-embedding`: Embeds a single test sentence (`"Built REST APIs with Node.js and PostgreSQL"`) using the active mode (Local or Cloud) and returns `{ ok, mode, modelId, dimensions, latencyMs }`.
- `POST /api/admin/reindex-bullets`:
  - Fetches `WorkBullet` rows whose `embeddingModel !== activeModelId` (or empty `embedding`).
  - Re-embeds in safe small batches (with graceful per-bullet error handling) and updates `embedding` + `embeddingModel`.
  - Returns `{ processed, updated, failed, activeModelId }`.

---

## Sub-phase 2E — Admin Settings Panel UI (`/admin/settings`)

> **Helper Note (What this sub-phase does):** Builds a clean, intuitive Settings page visible **only** to `ADMIN` users so you can configure keys, swap AI models or embedding modes, run instant health checks, and re-index bullets without ever touching code.

### UI Sections (`src/app/(app)/admin/settings/page.tsx`)
1. **LLM Configuration Card (OpenRouter / Free AI):**
   - Provider selector (`OpenRouter (Recommended Free)` / `Custom OpenAI-Compatible`), Base URL, Model ID input (with quick preset chips like `openrouter/free`), masked API key input with *"Saved: sk-or-••••1234"* badge + *"Clear"* option, and live **`Test LLM Connection`** button.
   - Info callout reminding of OpenRouter's free-tier limits (20 RPM / 50 RPD unfunded) and single-batched rewrite optimization.
2. **Embedding Engine Card (Dual Mode):**
   - Segmented switch: **`Local (Transformers.js — Free, Offline)`** vs. **`Cloud API (Free Tier — Vercel-Ready)`** vs. **`Disabled (Keyword Only)`**.
   - Mode-specific fields (Local model name vs. Cloud provider/URL/model/masked API key) + live **`Test Embedding Engine`** button showing exact vector dimension & latency (e.g., `384 dims · 42ms`).
3. **Reliability & Fallback Card:**
   - Toggle: **Auto-fallback to Keyword/Skill-Tag Matching on `429` or API Error** (ON by default).
4. **Vector Index Health & Re-index Banner:**
   - Shows `X / Y` bullets indexed with the active embedding model.
   - If `staleOrMissingCount > 0` (e.g., right after switching from Local to Cloud), displays a prominent amber banner with **`Re-index All Bullets`** button and live progress/result summary.

---

## Sub-phase 2F — Phase 2 Audit, Regression & Verification

> **Helper Note (What this sub-phase does):** Proves encryption, RBAC isolation, both embedding engines, LLM error handling, and Phase 1 regression before Phase 3 connects the Career Vault to embeddings.

### Verification Checklist
1. **Unit Tests (`tests/phase2-crypto-ai.test.ts`):**
   - `encryptSecret` / `decryptSecret` roundtrip succeeds; two encryptions of the same string produce different ciphertexts (unique random IV); tampered ciphertext throws cleanly.
   - `maskSecret` never exposes full secret.
   - `url-guard.ts` blocks `http://169.254.169.254/...` and `http://10.0.0.1/...` in production mode.
   - LLM JSON fence-stripper cleanly parses fenced ` ```json ... ``` ` and rejects invalid schemas via Zod.
2. **Security & RBAC Checks:**
   - Logged-in `USER` calling `GET/PATCH /api/admin/settings` or `POST /api/admin/test-llm` → `403 Forbidden`.
   - `GET /api/admin/settings` as `ADMIN` → network payload contains **zero** plaintext API keys.
   - Database row in `SystemSetting` stores encrypted payload, never plaintext `sk-or-...`.
3. **Dual Embedding Verification:**
   - Test **Local (`Xenova/all-MiniLM-L6-v2`)** via `POST /api/admin/test-embedding` → confirms `384` finite floats returned on Node `v24.17.0`!
   - Test **Cloud** adapter with mock/valid endpoint and verify error handling when key is missing/invalid.
   - Run `POST /api/admin/reindex-bullets` on seeded Demo Student bullets → confirms all bullets populate `embedding` + `embeddingModel`.
4. **Build & Phase 1 Regression:**
   - `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` all pass (proving `serverExternalPackages` keeps Next.js builds clean!).
   - Re-verify Phase 1 login/register/logout and middleware redirects still work identically.
5. **Documentation Sync:**
   - Complete all checkboxes in [Phase 2 - Tasklist.md](./Phase%202%20-%20Tasklist.md).
   - Update Phase 2 notes in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md).

---

**Next Phase →** [Phase 3 - Master Profile, Dashboard & Career Vault.md](./Phase%203%20-%20Master%20Profile%2C%20Dashboard%20%26%20Career%20Vault.md)
