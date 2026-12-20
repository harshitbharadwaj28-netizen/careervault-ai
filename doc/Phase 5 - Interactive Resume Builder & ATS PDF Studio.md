# Phase 5 - Interactive Resume Builder & ATS PDF Studio

> **Master Roadmap:** [00 - Master Roadmap & Project Audit.md](./00%20-%20Master%20Roadmap%20%26%20Project%20Audit.md)
> **Paired Tasklist:** [Phase 5 - Tasklist.md](./Phase%205%20-%20Tasklist.md)
> **Living Walkthrough:** [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md)

---

## Motive, Purpose & Outcome

- **Motive:** Build the signature interactive **Resume Builder & Live ATS PDF Studio** (`/builder/[id]`) modeled directly after your visual reference layout (`Sales Report Builder` → **Resume Builder**): a 4-tab left control panel (`Layout`, `Sections`, `Styling`, `Header/Footer`), a live printable paper canvas in the center/right, a clean top action bar (`Reset Defaults`, `Cancel`, `Save Resume Design`, `Download ATS PDF`, `Print`), and a synchronized `@react-pdf/renderer` compiler producing 100% single-column, selectable-text ATS PDFs.
- **Why This Phase Exists:** Even after perfect semantic ranking and bullet polishing, candidates need fine visual control (fitting cleanly onto 1 page vs. balanced 2-page flow, toggling/reordering sections, editing wording inline, and adjusting typography/margins) **without breaking ATS readability or accidentally overwriting their Master Career Vault**. Sharing one strict `designConfigJson` contract between the live preview and `@react-pdf/renderer` guarantees what you see on screen is exactly what downloads as a PDF.
- **What This Phase Accomplishes:**
  1. A Zod-validated `designConfigJson` schema, 3 one-click density presets (*Ultra-Dense 1-Page Fit*, *Compact ATS Recommended*, *Standard Executive*), and a live **ATS-Safe Validator**.
  2. Secure `GET` / `PATCH` `/api/resumes/[id]` endpoints that persist design + inline content edits (`versionNumber++`) while leaving the user's Master Career Vault 100% untouched.
  3. Full `/builder/[id]` interactive studio matching your reference layout with instant live preview, page count indicator, and browser `@media print` support.
  4. Production-grade `@react-pdf/renderer` export generating real, selectable-text, single-column ATS PDFs with sanitized filenames (`Name_Resume_Company_Role.pdf`).

---

## Sub-phase 5A — Shared `designConfigJson` Schema, Presets & ATS-Safe Validator

> **Helper Note (What this sub-phase does):** Creates the single source of truth (`src/lib/resume/design-schema.ts`) describing every visual knob in the Builder. Both the React live preview AND the `@react-pdf/renderer` PDF generator read from this exact typed object — zero drift between preview and export.

### Key Deliverables (`src/lib/resume/design-schema.ts` & `src/lib/resume/ats-check.ts`)
1. **Zod `ResumeDesignConfigSchema`:**
   - **Layout:** `pageSize` (`'A4' | 'LETTER'`), `densityPreset` (`'ultra_dense' | 'compact_ats' | 'standard_executive'`), `pageMarginMm` (`8`–`22`, default `12`), `sectionGapPx` (`6`–`24`, default `12`), `itemGapPx` (`3`–`12`, default `6`).
   - **Sections:** Ordered array `sectionOrder` (`['summary', 'experience', 'internships', 'projects', 'skills', 'education', 'certifications']`) + `visibleSections` boolean map.
   - **Styling:** `fontFamily` (`'Helvetica' | 'Times-Roman' | 'Courier'` or registered ATS-safe TTF pairs: Inter / Times New Roman / Georgia), `baseFontSizePt` (`8.5`–`12`, default `10`), `nameFontSizePt` (`15`–`24`, default `18`), `headingFontSizePt` (`10`–`14`, default `11`), `lineHeight` (`1.15`–`1.6`, default `1.32`), `accentColor` (`'#111827'` Charcoal / `'#1E3A5F'` Navy / `'#334155'` Slate / `'#0F766E'` Subtle Teal — always crisp monochrome/dark ATS-safe), `bulletStyle` (`'disc' | 'dash' | 'square'`), `showSectionDividers` (boolean).
   - **Header / Footer:** `headerAlignment` (`'left' | 'center'`), `contactSeparator` (`'|' | '•' | '—'`), `showPhone`, `showEmail`, `showLocation`, `showLinkedIn`, `showGitHub`, `showPortfolio`, `showHeadline`, `showFooter`, `footerTextMode` (`'none' | 'page_numbers' | 'updated_date'`).
2. **3 One-Click Density Presets (mirroring your reference screenshot!):**
   - **Ultra-Dense (1-Page Fit):** Tight margins (`9mm`), `9pt` font, `7px` section gap — maximizes content on a single sheet.
   - **Compact ATS (Recommended — Default):** Balanced `12mm` margins, `10pt` font, `12px` section gap — crisp zero-wasted-space flow.
   - **Standard Executive:** Spacious `16mm` margins, `10.5pt` font, `16px` section gap — comfortable reading for multi-page resumes.
3. **Live ATS-Safe Validator (`evaluateAtsSafety(config, resumeData)`):**
   - Always enforces **strict single-column linear flow**, **zero decorative images/icons/emojis**, and **standard ATS section headings**.
   - Returns `{ score: 'pass' | 'warn', checks: [...] }` — flags warnings if `baseFontSizePt < 9`, `pageMarginMm < 8`, or no contact email/skills are visible.

---

## Sub-phase 5B — Builder Load & Save APIs (`/api/resumes/[id]`)

> **Helper Note (What this sub-phase does):** Loads a saved `GeneratedResume` (joined with its parent `JobApplication`, Master Profile header, `Education`, and `Certification` records) and saves user edits safely with version incrementing.

### API Endpoints
- `GET /api/resumes/[id]`:
  - `requireAuth()` + fetches `GeneratedResume` where `id` matches AND `jobApplication.userId === session.userId` (`404` otherwise — blocks IDOR!).
  - Returns `{ resume, application, profile, education, certifications }`.
- `PATCH /api/resumes/[id]`:
  - `requireAuth()` + strict ownership check.
  - Zod validates `{ tailoredSummary, selectedSkills, selectedBulletsJson, designConfigJson }`.
  - Atomically updates `GeneratedResume`, increments `versionNumber: { increment: 1 }`, and updates `updatedAt`.
  - **Guarantee:** Never modifies `Experience` or `WorkBullet` rows in the Master Career Vault!

---

## Sub-phase 5C — `/builder/[id]` Studio Shell & Top Action Bar

> **Helper Note (What this sub-phase does):** Creates the clean full-viewport Builder Studio layout modeled closely on your reference screenshot so editing feels calm, responsive, and immediate.

### Layout Structure (`src/app/(app)/builder/[id]/page.tsx`)
- **Top Sticky Action Bar:**
  - Left: `×` / Back to Applications link + **`Resume Builder`** title + pill badge showing `Company — Role` + live **`v{versionNumber}`** indicator + live **`ATS-Safe ✓`** (or amber warning tooltip) badge.
  - Right: **`Reset Defaults`** (resets styling/layout preset with confirmation), **`Cancel`** (warns if unsaved changes exist before leaving), **`Print`** (triggers crisp `@media print` sheet), **`Save Resume Design`** (primary accented CTA with unsaved dot indicator), and **`Download ATS PDF`** (triggers `@react-pdf/renderer` download).
- **Split Workspace Body:**
  - Left fixed sidebar (`340px–380px`, scrollable independently): **RESUME DESIGN CONTROLS** header + 4 tabs (`Layout`, `Sections`, `Styling`, `Header/Footer`).
  - Center/Right canvas (subtle cool-gray background matching your reference image): Floating status pill (`Live Printable PDF Sheet Preview (A4 / Letter Portrait) • Zero Blank Space Flow • Est. X Page(s)`) centered above the realistic white paper sheet!

---

## Sub-phase 5D — Left 4-Tab Design Control Panel

> **Helper Note (What this sub-phase does):** Implements every tab in the left control panel so users can reshape both layout and resume wording directly without ever fighting Word margins.

### The 4 Tabs (`src/components/builder/tabs/`)
1. **`LayoutTab.tsx`:**
   - Page Size cards (`A4 — 210×297mm` vs. `Letter — 8.5"×11"`).
   - 3 visual Density Preset cards (`Ultra-Dense 1-Page Fit`, `Compact ATS Recommended ✓ Active`, `Standard Executive`) with descriptions.
   - Smooth range sliders showing exact live values: **Page Margins (`mm`)**, **Section Vertical Gap (`px`)**, **Item Gap (`px`)**.
2. **`SectionsTab.tsx`:**
   - Toggle switches + Up/Down reorder buttons for every section (`Summary`, `Experience`, `Internships`, `Projects`, `Skills`, `Education`, `Certifications`).
   - Expandable inline content editors:
     - Edit **Professional Summary** directly.
     - Add/remove/reorder **Skills** chips.
     - Toggle individual experiences/bullets on or off, edit bullet text inline, and view a one-click **"Compare Original"** / **"Revert to Original"** helper using the preserved `originalText`!
3. **`StylingTab.tsx`:**
   - ATS-Safe Font selector (`Helvetica / Clean Sans`, `Times New Roman / Classic Serif`, `Georgia / Modern Serif`).
   - Sliders/steppers for **Base Font Size (`pt`)**, **Name Font Size (`pt`)**, **Section Heading Size (`pt`)**, **Line Height**.
   - Subtle **Accent Color** swatches (Charcoal, Navy, Slate, Deep Teal) + **Bullet Style** (`•` / `–`) + **Section Divider Lines** toggle.
4. **`HeaderFooterTab.tsx`:**
   - Header Alignment (`Left` vs. `Center`) + Contact Separator (`|` / `•` / `—`).
   - Individual toggles: Show Headline, Phone, Email, Location, LinkedIn, GitHub, Portfolio.
   - Optional Footer selector (`None`, `Page X of Y`, `Updated Month Year`).

---

## Sub-phase 5E — Live Printable Paper Sheet Preview & Print CSS

> **Helper Note (What this sub-phase does):** Renders the live resume sheet inside the center canvas using the exact millimeter/point dimensions from `designConfigJson` so every slider movement or text edit updates in real time — and lets users also press `Print` directly cleanly.

### Key Deliverables (`src/components/builder/ResumePaperPreview.tsx`)
- Exact A4 (`210mm` width) or Letter (`8.5in` width) aspect ratio with clean paper shadow, responsive zoom control (`75% / 90% / 100% / Fit`), and visual **page-break guide line** (subtle dashed indicator showing where Page 1 ends so users can dial in a crisp 1-page fit!).
- Dynamically calculates **estimated page count** via `ResizeObserver` and displays it in the top preview pill.
- Clean `@media print` stylesheet (`src/app/globals.css`) hiding the top bar and left panel so browser printing outputs **only** the crisp resume sheet with zero UI chrome!

---

## Sub-phase 5F — `@react-pdf/renderer` Synchronized ATS PDF Compiler

> **Helper Note (What this sub-phase does):** Compiles a genuine, text-selectable, single-column ATS PDF directly from the **exact same `designConfigJson` and edited content** — zero headless browser, zero image rasterization, 100% readable by real ATS parsers.

### Key Deliverables (`src/components/builder/ResumePdfDocument.tsx` & `src/lib/resume/pdf-download.ts`)
1. Install `@react-pdf/renderer` via `npm.cmd install @react-pdf/renderer`.
2. Build `ResumePdfDocument.tsx` using `<Document>`, `<Page>`, `<View>`, `<Text>`, `<Link>`:
   - Reads **every** setting from `designConfigJson` (page size `A4`/`LETTER`, exact `mm` margins converted cleanly to points `mm * 2.83465`, exact font family, sizes, line height, accent color, header alignment, contact separators, ordered/visible sections, bullet style, optional footer).
   - Clickable `<Link>` tags for Email (`mailto:`), LinkedIn, GitHub, Portfolio, and Project/Certification URLs.
   - **Zero** decorative SVGs, images, emojis, or multi-column tables (guaranteed linear text order for ATS parsers!).
3. Client-side PDF blob download helper (`pdf(<ResumePdfDocument ... />).toBlob()`):
   - Lazy-loaded via dynamic `import()` so initial page load stays fast and SSR never crashes.
   - Sanitizes filename cleanly: `FirstName_LastName_Resume_Company_Role.pdf` (strips invalid Windows filename characters).
   - Displays subtle `"Generating ATS PDF..."` spinner + success toast.

> **Why we do it this way:** Generating the PDF from React components via `@react-pdf/renderer` avoids server timeouts/crashes on free cloud tiers and guarantees real selectable text every single time.

---

## Sub-phase 5G — Phase 5 Audit, Regression & Verification

> **Helper Note (What this sub-phase does):** Verifies visual parity between the Builder preview and downloaded PDF, proves text selectability in the generated PDF, verifies Master Vault safety, and runs full regression across Phases 1–4.

### Verification Checklist
1. **Unit Tests (`tests/phase5-builder.test.ts`):**
   - `ResumeDesignConfigSchema` validates all 3 presets and rejects out-of-range margins/font sizes.
   - `evaluateAtsSafety` returns `'pass'` on defaults and `'warn'` when font size `< 9pt` or margins `< 8mm`.
   - Filename sanitizer strips `/ \ : * ? " < > |` safely.
2. **Functional & Integrity Checks:**
   - Open `/builder/[id]` from a Phase 4 saved draft → loads all sections cleanly.
   - Change density preset, drag margin & section-gap sliders, reorder sections, edit a bullet inline, click **Save Resume Design** → reload page → verify every visual & content edit persisted (`versionNumber` incremented).
   - Confirm the edited bullet in `/vault` (Master Career Vault) remained **100% unchanged**!
   - Cross-user IDOR test: User B requesting `GET`/`PATCH /api/resumes/[userAResumeId]` → `404`.
3. **PDF Export & ATS Selectability Check:**
   - Download `*.pdf` via **Download ATS PDF** button.
   - Confirm file is non-empty valid PDF (`%PDF-`), single-column, and **100% selectable/extractable plain text** (verify text extraction cleanly contains the user's name, headings, skills, and tailored bullets in linear order!).
4. **Build, Static & Regression Checks:**
   - `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build` all pass (no SSR/client hydration issue with `@react-pdf/renderer`!).
   - Regression check: Phases 1–4 remain unbroken.
5. **Live Browser Visual Audit:**
   - Inspect `/builder/[id]` across all 4 tabs (`Layout`, `Sections`, `Styling`, `Header/Footer`), verify layout matches the clean reference design with zero overlapping panels or console errors.
6. **Documentation Sync:**
   - Complete [Phase 5 - Tasklist.md](./Phase%205%20-%20Tasklist.md) and update Phase 5 in [01 - End-to-End Development Walkthrough.md](./01%20-%20End-to-End%20Development%20Walkthrough.md).

---

**Next Phase →** [Phase 6 - Application Tracker & Evaluation Export.md](./Phase%206%20-%20Application%20Tracker%20%26%20Evaluation%20Export.md)
