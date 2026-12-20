# Phase 7 - Tasklist (UI Polish, Resilience & Deployment Prep)

> **Plan Reference:** [Phase 7 - UI Polish, Resilience & Deployment Prep.md](./Phase%207%20-%20UI%20Polish%2C%20Resilience%20%26%20Deployment%20Prep.md)
> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Status:** `Not Started`

---

## Sub-phase 7A — Visual Consistency, Landing Page & Responsive Layout Polish
- [ ] Polish `src/app/page.tsx` landing page (clear hero, 4-step workflow overview, `Sign In` / `Create Account` CTAs, automatic redirect to `/dashboard` when signed in)
- [ ] Audit typography, button hierarchy, card borders/shadows, and status pill colors across all 7 authenticated routes for visual consistency
- [ ] Add responsive mobile/tablet Controls ↔ Preview switcher on `/builder/[id]`
- [ ] Verify long strings (company names, URLs, bullets) wrap cleanly with zero horizontal overflow at `1280px`, `768px`, and `390px`

## Sub-phase 7B — Error Boundaries, Loading Skeletons & Free-Tier Resilience UX
- [ ] Create `src/app/error.tsx` and `src/app/(app)/error.tsx` friendly error boundaries (no stack traces or secrets exposed)
- [ ] Create `src/app/not-found.tsx` clean 404 screen
- [ ] Add route `loading.tsx` skeletons for `/dashboard`, `/profile`, `/vault`, `/applications`, `/builder/[id]`, and `/admin/settings`
- [ ] Polish clear, actionable fallback banners for OpenRouter `429`/quota limits, missing keys, and Local model first-time download notice
- [ ] Verify every mutation button prevents double-submission with disabled/loading states

## Sub-phase 7C — Accessibility & Client Hygiene Sweep
- [ ] Verify every form control and Builder slider has an explicit `<label>` or `aria-label`
- [ ] Verify `Modal.tsx` and `ConfirmModal.tsx` support `Escape` close, focus styling, and scroll lock
- [ ] Verify crisp `:focus-visible` keyboard navigation across sidebar, tabs, forms, and Builder controls
- [ ] Sweep every route in browser DevTools to confirm 0 React hydration warnings and 0 console errors

## Sub-phase 7D — Production Build Config, Security Headers & Deployment Docs
- [ ] Harden `next.config.ts` with `serverExternalPackages` and HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`)
- [ ] Review and finalize `.env.example` with clear comments and secret-generation instructions
- [ ] Write complete `README.md` covering architecture, Windows `npm.cmd` local setup, seed logins, Admin Panel Local vs. Cloud embedding guide, and free Neon/Supabase + Vercel deployment steps

## Sub-phase 7E — Phase 7 Audit, Regression & Verification
- [ ] Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` — **Pass Criteria:** 0 errors
- [ ] Start production server (`npm.cmd run start`) and verify HTTP security headers on live responses
- [ ] Verify invalid route/resume ID renders clean 404 screen without crashes
- [ ] Verify `429`/offline fallback UX displays cleanly
- [ ] Regression check across Phases 1–6 (Auth, Admin, Profile, Vault, Tailor, Builder PDF, Tracker/Export)
- [ ] Live browser check on desktop & narrow viewports (0 console/hydration errors)
- [ ] Update Phase 7 notes in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)
- [ ] Mark this tasklist `Completed` and proceed to [Phase 8 - Final End-to-End Verification & Security Audit.md](./Phase%208%20-%20Final%20End-to-End%20Verification%20%26%20Security%20Audit.md)
