# Phase 5 - Tasklist (Interactive Resume Builder & ATS PDF Studio)

> **Plan Reference:** [Phase 5 - Interactive Resume Builder & ATS PDF Studio.md](./Phase%205%20-%20Interactive%20Resume%20Builder%20%26%20ATS%20PDF%20Studio.md)
> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Status:** `Not Started`

---

## Sub-phase 5A — Shared `designConfigJson` Schema, Presets & ATS-Safe Validator
- [ ] Create `src/lib/resume/design-schema.ts` with complete Zod `ResumeDesignConfigSchema` (Layout, Sections, Styling, Header/Footer)
- [ ] Define the 3 density presets (`ultra_dense`, `compact_ats`, `standard_executive`) and default config (replacing Phase 4 stub seamlessly)
- [ ] Create `src/lib/resume/ats-check.ts` implementing `evaluateAtsSafety(config, resumeData)` returning pass/warn diagnostics
- [ ] Create `src/lib/resume/filename.ts` implementing safe PDF filename sanitizer (`Name_Resume_Company_Role.pdf`)

## Sub-phase 5B — Builder Load & Save APIs (`/api/resumes/[id]`)
- [ ] Implement `GET /api/resumes/[id]` (`requireAuth()` + strict `jobApplication.userId === session.userId` check; joins application, profile, education, certifications)
- [ ] Implement `PATCH /api/resumes/[id]` (Zod-validate `tailoredSummary`, `selectedSkills`, `selectedBulletsJson`, `designConfigJson`; increment `versionNumber`; leave Master Vault untouched)

## Sub-phase 5C — `/builder/[id]` Studio Shell & Top Action Bar
- [ ] Build `src/app/(app)/builder/[id]/page.tsx` loading saved resume data with clean loading & 404 states
- [ ] Build top sticky action bar matching reference layout: Back link, title + Company/Role pill, `v{versionNumber}`, live `ATS-Safe` badge, `Reset Defaults`, `Cancel` (with unsaved-changes guard), `Print`, `Save Resume Design`, `Download ATS PDF`
- [ ] Build split-pane Builder layout (left 360px independently scrollable control panel + center/right paper preview canvas with floating preview metadata pill & zoom control)

## Sub-phase 5D — Left 4-Tab Design Control Panel
- [ ] Build `src/components/builder/tabs/LayoutTab.tsx` (A4/Letter cards, 3 Density Preset cards with Active state, Page Margins slider, Section Vertical Gap slider, Item Gap slider)
- [ ] Build `src/components/builder/tabs/SectionsTab.tsx` (section visibility toggles, up/down reorder buttons, inline Summary editor, Skills chip manager, per-experience/bullet toggles, inline bullet editor, `Compare/Revert Original` helper)
- [ ] Build `src/components/builder/tabs/StylingTab.tsx` (ATS-safe font family selector, base/name/heading font size controls, line height slider, subtle accent color swatches, bullet style selector, section divider toggle)
- [ ] Build `src/components/builder/tabs/HeaderFooterTab.tsx` (Left/Center alignment, contact separator selector, individual contact/social visibility toggles, footer options)

## Sub-phase 5E — Live Printable Paper Sheet Preview & Print CSS
- [ ] Build `src/components/builder/ResumePaperPreview.tsx` rendering exact live sheet synced to `designConfigJson`
- [ ] Add `ResizeObserver` live page-count estimator + subtle page-break visual indicator line
- [ ] Add `@media print` rules in `src/app/globals.css` so browser Print outputs only the clean resume sheet with zero sidebar/toolbar chrome

## Sub-phase 5F — `@react-pdf/renderer` Synchronized ATS PDF Compiler
- [ ] Install `@react-pdf/renderer` via `npm.cmd install @react-pdf/renderer`
- [ ] Build `src/components/builder/ResumePdfDocument.tsx` reading the exact same `designConfigJson` & edited content (single-column linear layout, clickable `<Link>` URLs, zero decorative icons/images/emojis, standard ATS section headings)
- [ ] Build lazy-loaded client download helper `src/lib/resume/pdf-download.ts` (`pdf(...).toBlob()` + sanitized filename + toast feedback)
- [ ] Wire `Download ATS PDF` button on `/builder/[id]` and verify zero SSR bundling errors

## Sub-phase 5G — Phase 5 Audit, Regression & Verification
- [ ] Write unit tests in `tests/phase5-builder.test.ts` (design schema validation, 3 presets, `evaluateAtsSafety` pass/warn triggers, filename sanitizer)
- [ ] Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` — **Pass Criteria:** 0 errors
- [ ] Functional & security checks:
  - [ ] Edit layout, reorder sections, edit a bullet inline, click `Save Resume Design`, reload → every edit persists and `versionNumber` increments
  - [ ] Verify `/vault` Master Career Vault bullets are 100% unchanged after Builder edits
  - [ ] Cross-user IDOR check on `GET`/`PATCH /api/resumes/[id]` → `404`
  - [ ] Download PDF via `Download ATS PDF` → confirm valid `%PDF-` file with 100% selectable/extractable linear text matching live preview
- [ ] Regression check: Phases 1–4 remain unbroken
- [ ] Live browser visual walkthrough of `/builder/[id]` across all 4 tabs (zero console/hydration errors)
- [ ] Update Phase 5 notes in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)
- [ ] Mark this tasklist `Completed` and proceed to [Phase 6 - Application Tracker & Evaluation Export.md](./Phase%206%20-%20Application%20Tracker%20%26%20Evaluation%20Export.md)
