# Phase 7 - UI Polish, Resilience & Deployment Prep

> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Paired Tasklist:** [Phase 7 - Tasklist.md](./Phase%207%20-%20Tasklist.md)
> **Living Walkthrough:** [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)

---

## Motive, Purpose & Outcome

- **Motive:** Elevate CareerVault AI from *"all features work"* to *"polished, resilient, production-ready software"* — ensuring crisp visual consistency across every screen, graceful error/loading/rate-limit handling, accessibility hygiene, security headers, and clean local + free-cloud deployment documentation.
- **Why This Phase Exists:** Viva demonstrations, user testing, and real-world free-tier deployments fail most often on the rough edges — ugly stack traces when OpenRouter returns `429`, broken layouts on smaller laptop screens, missing `.env` documentation, or Next.js build warnings. Fixing all polish and resilience issues in a dedicated phase guarantees Phase 8's final audit runs against a genuinely finished product.
- **What This Phase Accomplishes:**
  1. Unified visual design system, responsive mobile/tablet/desktop polish, and a compelling `/` landing page.
  2. App-wide `error.tsx`, `not-found.tsx`, `loading.tsx` skeletons, and crystal-clear UX banners for OpenRouter `429`/quota limits or offline embedding fallbacks.
  3. Accessibility & browser hygiene sweep (semantic labels, keyboard navigation, contrast, zero hydration warnings, zero console errors).
  4. Hardened `next.config.ts` (security headers + `serverExternalPackages`), complete `.env.example`, and an easy-to-follow `README.md` covering both Windows local setup (`npm.cmd`) and free Neon/Supabase + Vercel deployment.

---

## Sub-phase 7A — Visual Consistency, Landing Page & Responsive Layout Polish

> **Helper Note (What this sub-phase does):** Reviews every route side-by-side so typography, spacing, button hierarchy, card shadows, badges, and colors feel cohesive — and makes sure nothing overflows on smaller screens (1280px laptop, 768px tablet, 390px mobile).

### Key Deliverables
1. **Polished `/` Landing Page (`src/app/page.tsx`):**
   - Clean hero summarizing CareerVault AI (*Store real achievements once → Hand-pick mathematically → Polish without hallucination → Export ATS-safe PDF*).
   - Clear 4-step visual feature summary + direct `Sign In` / `Create Free Account` CTAs (redirects smoothly to `/dashboard` when already logged in).
2. **Cross-Page Visual & Responsive Sweep:**
   - Standardize page headers, spacing rhythm, primary/secondary/danger button styles, and status badge colors across `/dashboard`, `/profile`, `/vault`, `/tailor`, `/builder/[id]`, `/applications`, and `/admin/settings`.
   - Ensure `/builder/[id]` handles narrow/tablet screens gracefully (clean toggle between *Controls* and *Live Preview* tabs on smaller viewports while keeping side-by-side split on desktop).
   - Ensure long company names, URLs, and bullet lines wrap cleanly (`break-words` / `truncate`) with zero horizontal page scroll.

---

## Sub-phase 7B — Error Boundaries, Loading Skeletons & Free-Tier Resilience UX

> **Helper Note (What this sub-phase does):** Makes sure the app never shows a blank white screen or raw technical crash — especially if OpenRouter's 50 requests/day free cap is reached, the internet drops, or a user visits an invalid resume URL.

### Key Deliverables
1. **Next.js App Router Boundaries:**
   - `src/app/error.tsx` & `src/app/(app)/error.tsx`: Friendly recovery card with *"Try Again"* and *"Back to Dashboard"* buttons (never prints raw stack traces or secrets!).
   - `src/app/not-found.tsx`: Clean 404 screen for invalid routes or missing resume IDs.
   - Route-level `loading.tsx` skeletons for `/dashboard`, `/profile`, `/vault`, `/applications`, `/builder/[id]`, and `/admin/settings`.
2. **Free-Tier Resilience UX:**
   - Clear, actionable non-blocking alert when OpenRouter returns `429` or `MISSING_KEY` (*"Free AI quota reached or key not set — CareerVault switched to deterministic Keyword Matching. You can still edit bullets and download your ATS PDF, or check Admin Settings."*).
   - Clear indicator when Local Transformers.js is downloading its model on the very first run (*"Initializing local semantic model (~23 MB one-time download)..."*).
   - Consistent inline validation feedback on every form + double-submit prevention (disabled spinner button while saving/analyzing/rewriting).

---

## Sub-phase 7C — Accessibility & Client Hygiene Sweep

> **Helper Note (What this sub-phase does):** Tightens keyboard usability, form accessibility, and React rendering cleanliness so the app passes inspection cleanly in DevTools.

### Key Deliverables
- Every `<input>`, `<textarea>`, `<select>`, and slider has an associated `<label>` or `aria-label`.
- Modals (`Modal.tsx`, `ConfirmModal.tsx`) close on `Escape`, manage focus cleanly, and lock background scroll while open.
- Verify visible `:focus-visible` rings on buttons, tabs, links, and sliders.
- Eliminate all React hydration warnings, missing `key` warnings, nested `<button>` issues, and unhandled promise rejections across all routes.

---

## Sub-phase 7D — Production Build Config, Security Headers & Deployment Docs

> **Helper Note (What this sub-phase does):** Prepares CareerVault to run smoothly both locally on Windows and on free cloud tiers (Neon/Supabase PostgreSQL + Vercel Hobby), with standard HTTP security headers enabled by default.

### Key Deliverables
1. **`next.config.ts` Hardening:**
   - Confirm `serverExternalPackages: ['@huggingface/transformers', 'onnxruntime-node']`.
   - Add standard HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`).
2. **Complete `.env.example`:**
   - Every variable clearly commented (required vs. optional, how to generate `JWT_SECRET` and `SETTINGS_ENCRYPTION_KEY`, OpenRouter setup note, Neon/Supabase `?sslmode=require` note).
3. **Comprehensive `README.md`:**
   - Project overview & feature highlights.
   - Prerequisites (Node.js LTS, Git, PostgreSQL free tier, OpenRouter free key).
   - Exact Windows PowerShell setup commands using `npm.cmd` / `npx.cmd`.
   - First-run Admin Panel walkthrough (choosing Local vs. Cloud embeddings + running Re-index).
   - Free-tier cloud deployment checklist (GitHub → Neon/Supabase → Vercel Hobby — explicitly reminding to switch Admin Embedding Mode to **Cloud API** on Vercel Hobby for low memory usage!).

---

## Sub-phase 7E — Phase 7 Audit, Regression & Verification

> **Helper Note (What this sub-phase does):** Verifies a zero-warning production build, tests production server startup (`npm.cmd run start`), checks error/fallback screens, and verifies Phases 1–6 remain completely unbroken.

### Verification Checklist
1. **Production Build & Startup Check:**
   - `npm.cmd run typecheck` → 0 errors.
   - `npm.cmd run lint` → 0 errors / warnings reviewed.
   - `npm.cmd test` → all Phase 1–6 unit tests pass.
   - `npm.cmd run build` → succeeds cleanly.
   - Start production server (`npm.cmd run start`) and verify HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) are present on responses.
2. **Resilience & UX Verification:**
   - Visit `/builder/nonexistent-id` → renders clean 404 screen (no unhandled crash).
   - Verify loading skeletons, double-submit guards, and `429` fallback banner display cleanly.
   - Verify zero browser console errors or hydration warnings on desktop and mobile widths.
3. **Regression Check:**
   - Quick end-to-end check across Auth, Admin Settings, Profile, Vault, Tailor, Builder PDF download, and Application Tracker.
4. **Documentation Sync:**
   - Complete [Phase 7 - Tasklist.md](./Phase%207%20-%20Tasklist.md) and update Phase 7 in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md).

---

**Next Phase →** [Phase 8 - Final End-to-End Verification & Security Audit.md](./Phase%208%20-%20Final%20End-to-End%20Verification%20%26%20Security%20Audit.md)
