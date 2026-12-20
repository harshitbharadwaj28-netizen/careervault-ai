# Phase 2 - Tasklist (Admin Settings & Dual Embedding Engine)

> **Plan Reference:** [Phase 2 - Admin Settings & Dual Embedding Engine.md](./Phase%202%20-%20Admin%20Settings%20%26%20Dual%20Embedding%20Engine.md)
> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Status:** `Not Started`

---

## Sub-phase 2A — AES-256-GCM Secret Encryption & `SystemSetting` Service
- [ ] Create `src/lib/crypto.ts` with `encryptSecret`, `decryptSecret` (AES-256-GCM, 12-byte IV, auth tag), and `maskSecret`
- [ ] Ensure `SETTINGS_ENCRYPTION_KEY` validation gives a clear setup message if missing or malformed
- [ ] Create `src/lib/url-guard.ts` blocking non-HTTPS and private/metadata IPs (SSRF prevention) in production
- [ ] Create `src/lib/validators/settings.ts` with Zod schema for `AIConfig` updates
- [ ] Create `src/lib/settings.ts` implementing `getRuntimeAIConfig()` (with `.env` fallbacks), `getSanitizedAIConfig()` (masked keys only), and `saveAIConfig()` (preserves existing secret when input is blank; supports explicit clear)

## Sub-phase 2B — OpenRouter Free-Tier LLM Adapter
- [ ] Create `src/lib/ai/errors.ts` with typed `AIProviderError` codes (`MISSING_KEY`, `RATE_LIMITED`, `UNAUTHORIZED`, `TIMEOUT`, `INVALID_JSON`, `PROVIDER_DOWN`)
- [ ] Create `src/lib/ai/json-parser.ts` stripping markdown code fences and extracting valid JSON safely
- [ ] Create `src/lib/ai/llm.ts` implementing OpenAI-compatible `/chat/completions` client targeting OpenRouter (`openrouter/free` default)
- [ ] Add `AbortController` request timeout (25s), required OpenRouter headers (`HTTP-Referer`, `X-Title`), and `callLLMJson<T>(messages, zodSchema)`
- [ ] Cap retries to **1 retry max** on invalid JSON and **0 retries** on `429`/`401` to conserve free daily quota

## Sub-phase 2C — Dual Embedding Engine (Local Transformers.js + Free Cloud API)
- [ ] Install `@huggingface/transformers` via `npm.cmd install @huggingface/transformers`
- [ ] Add `serverExternalPackages: ['@huggingface/transformers', 'onnxruntime-node']` in `next.config.ts`
- [ ] Create `src/lib/ai/embeddings.ts` exporting `generateEmbedding(text)` and `getActiveEmbeddingModelId()`
- [ ] Implement Mode 1 (Local): lazy dynamic `import('@huggingface/transformers')` + singleton pipeline for `Xenova/all-MiniLM-L6-v2` (`pooling: 'mean'`, `normalize: true`)
- [ ] Implement Mode 2 (Cloud): adapters for Hugging Face Inference API, OpenAI-compatible `/embeddings`, and Gemini free embedding endpoint with 15s timeout & numeric vector validation
- [ ] Implement Mode 3 (`disabled`): cleanly returns `null` so keyword-only mode works smoothly
- [ ] Verify non-blocking error behavior (returns `null` + structured log instead of throwing unhandled exceptions)

## Sub-phase 2D — Admin Settings, Connection Test & Bullet Re-index APIs
- [ ] Create `GET /api/admin/settings` (`requireAdmin()` → sanitized config + bullet index health stats)
- [ ] Create `PATCH /api/admin/settings` (`requireAdmin()` → Zod + URL guard + encrypt & save)
- [ ] Create `POST /api/admin/test-llm` (`requireAdmin()` → tiny JSON test call returning `{ ok, model, latencyMs, error? }`)
- [ ] Create `POST /api/admin/test-embedding` (`requireAdmin()` → embeds sample sentence returning `{ ok, mode, modelId, dimensions, latencyMs, error? }`)
- [ ] Create `POST /api/admin/reindex-bullets` (`requireAdmin()` → batch re-embeds stale/missing `WorkBullet` rows with `activeModelId`)

## Sub-phase 2E — Admin Settings Panel UI (`/admin/settings`)
- [ ] Build `src/app/(app)/admin/settings/page.tsx` (server-checked `ADMIN` guard + client settings form)
- [ ] Add LLM Configuration Card (OpenRouter / Custom selector, Base URL, Model ID with `openrouter/free` preset, masked API key + Clear button, `Test LLM Connection` button, free-tier quota reminder)
- [ ] Add Dual Embedding Engine Card (Local vs. Cloud vs. Disabled segmented selector, mode-specific inputs, `Test Embedding Engine` button showing dimensions & latency)
- [ ] Add Reliability Card (Auto-fallback to Keyword Matching toggle)
- [ ] Add Vector Index Health Card showing `indexed / total` bullets, mismatch warning banner, and `Re-index All Bullets` action with live feedback

## Sub-phase 2F — Phase 2 Audit, Regression & Verification
- [ ] Write unit tests in `tests/phase2-crypto-ai.test.ts` (AES-256-GCM roundtrip, unique IV, tamper detection, `maskSecret`, SSRF URL guard, JSON fence-stripper + Zod failure handling)
- [ ] Run `npm.cmd run typecheck` — **Pass Criteria:** 0 errors
- [ ] Run `npm.cmd run lint` — **Pass Criteria:** 0 errors
- [ ] Run `npm.cmd test` — **Pass Criteria:** all Phase 1 + Phase 2 tests green
- [ ] Run `npm.cmd run build` — **Pass Criteria:** clean production build (no ONNX/Transformers bundling error)
- [ ] Security & functional checks:
  - [ ] Regular `USER` calling any `/api/admin/*` route → `403 Forbidden`
  - [ ] `GET /api/admin/settings` JSON contains zero plaintext API keys
  - [ ] DB check confirms `SystemSetting.encryptedValue` is encrypted ciphertext, not plaintext
  - [ ] `POST /api/admin/test-embedding` in Local mode returns `384` finite numbers on Node `v24.17.0`
  - [ ] `POST /api/admin/reindex-bullets` indexes all seeded Demo Student bullets cleanly
  - [ ] Verify Cloud mode error messaging gracefully surfaces invalid/missing key without crashing
- [ ] Regression check: verify Phase 1 login, register, logout, and RBAC middleware remain unbroken
- [ ] Live browser smoke test of `/admin/settings` as Admin (and redirect check as Demo Student)
- [ ] Update Phase 2 notes in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)
- [ ] Mark this tasklist `Completed` and proceed to [Phase 3 - Master Profile, Dashboard & Career Vault.md](./Phase%203%20-%20Master%20Profile%2C%20Dashboard%20%26%20Career%20Vault.md)
