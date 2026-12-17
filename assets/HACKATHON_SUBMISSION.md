# ExamAccess — Hackathon Submission Package

---

## 1. Project Page (Devpost Draft)

**Project Name:** ExamAccess  
**Tagline / Short Pitch:** One examination. Multiple accessible ways to take it. The same learning objectives.

**Logo:** [`assets/examaccess-logo.svg`](./examaccess-logo.svg) / [`assets/examaccess-logo.png`](./examaccess-logo.png)

**Contributing Team Members:**
- `[Add Team Member Name / Devpost Handle]` — Full-stack engineering, deterministic accessibility engine, UI/UX design, Playwright + axe-core verification

---

## 2. The Learning Story

### Problem
A teacher prepares one exam. A student in that class has an approved accommodation—such as read-aloud audio, large print, high contrast, plain-language instructions, or extended time. Rebuilding the same assessment into four distinct formats by hand takes hours teachers do not have, and copy-pasting questions into generic generative tools risks silently changing numbers, altering answer options, or weakening the rigor of what is being tested.

### Intended Users
- **Classroom teachers and instructors** preparing accessible editions of existing quizzes and exams while retaining full editorial control.
- **Accessibility coordinators and paraprofessionals** who need printable, high-contrast, large-print, and paced student packets without altering test items.

### Solution
**ExamAccess** is an offline-capable examination accessibility workbench built around a strict six-stage workflow:

`Upload / Paste → Analyze → Generate → Review → Approve → Export`

The teacher is the **approval authority**:
1. **Verbatim Question Lock:** Assessment prompts, numbers, equations, answer options, and option order are never modified.
2. **Deterministic Plain-Language Rules (Instructions Only):** Instead of opaque rewriting, five transparent, toggleable TypeScript rules simplify *instructions and procedural directives only*:
   - `ACADEMIC_FILLER`: replaces wordy boilerplate (`"In order to determine"` → `"To find"`, `"It is necessary that you"` → `"You must"`, `"prior to"` → `"before"`, `"subsequent to"` → `"after"`, `"utilize"` → `"use"`, `"demonstrate"` → `"show"`).
   - `SPLIT_COMPOUND`: splits long compound instruction sentences at conjunctions (`and`, `but`, `so`, `because`).
   - `BOLD_NEGATION`: emphasizes qualifying traps (`NOT`, `EXCEPT`, `LEAST`, `NEVER`, `ONLY`) via case-insensitive word-boundary matching.
   - `CHUNK_WORD_PROBLEM`: separates multi-clause directives into a `Given:` bullet list and a `Find:` action line.
   - `PROTECTED_TERMS`: locks configurable domain vocabulary (such as `photosynthesis`, `cellular respiration`, `osmosis`, `enzyme`, `denominator`, `amendment`) against rewriting and marks them as underlined **Key Course Terms**.
3. **Teacher Approval Gate:** Every instruction revision begins as `pending`. Unapproved suggestions never appear in the live student preview or in any exported document, and the export stage blocks output until `unapprovedChanges === 0`.
4. **Zero-Key Offline Accommodations:** Browser-native Web Speech API read-aloud (`Read-Aloud Player`), large-print serif layout (`19px`–`22px`), WCAG AAA high-contrast palettes (`Amber on Charcoal`, `White on Black`, `Black on Cream`), and arithmetic extended-time pacing guides (`1.0x`, `1.25x`, `1.5x`, `2.0x`).

### Concrete Before-and-After Example
From the built-in 5-question OpenStax Biology 2e sample quiz (`lib/sample-exam.ts`):

- **Before (Original Top-Level Instructions):**  
  > *"It is necessary that you read every question carefully prior to selecting a response, and you must utilize only the reference formula sheet provided at your desk. In order to determine the most accurate choice, check whether a prompt asks for what is NOT true or what occurs ONLY in a specific organelle, because misreading qualifying words changes the meaning of the item. Subsequent to answering all 5 questions, review your responses so you can demonstrate understanding of photosynthesis, cellular respiration, osmosis, and enzyme catalysis before submitting."*

- **After (Deterministic Plain-Language Proposal — Applied Only After Teacher Approval):**  
  > **You must** read every question carefully **before** selecting a response.  
  > You must **use** **ONLY** the reference formula sheet provided at your desk.  
  > **To find** the most accurate choice, check whether a prompt asks for what is **NOT** true or what occurs **ONLY** in a specific <u>organelle</u>.  
  > Because misreading qualifying words changes the meaning of the item.  
  > **After** answering all 5 questions, review your responses.  
  > So you can **show** understanding of <u>photosynthesis</u>, <u>cellular respiration</u>, <u>osmosis</u>, and <u>enzyme</u> catalysis before submitting.

- **Meanwhile, Question 4 (Actual Assessment Item) Remains 100% Verbatim:**  
  > *"In the overall equation for oxygenic photosynthesis (6 CO2 + 6 H2O + light energy -> C6H12O6 + 6 O2), where do the light-dependent reactions that generate ATP and NADPH take place?"*  
  All numbers, chemical formulas, options A–D, and option order remain untouched (`5/5` matched in `IntegrityReport`).

### Tools & Stack
- **Next.js 15 (App Router)** + **TypeScript (strict mode)** + **Server Actions** (`app/actions.ts`)
- **Tailwind CSS v4** + **Radix UI / shadcn/ui** accessible primitives + **Framer Motion** (`reducedMotion="user"`) + **Zustand**
- **Local Variable Fonts (`next/font/local`)**: `Inter`, `Source Serif 4`, and `JetBrains Mono` via `@fontsource-variable/*` for true offline builds
- **Verification**: Playwright + `@axe-core/playwright` (verified 0 WCAG violations in both light and dark modes)

### Challenges & What We Learned
1. **Preventing Over-Splitting Noun Lists in Deterministic Rules:** A naive regex on `"and"` breaks phrases like `"photosynthesis and osmosis"`. We learned to constrain `SPLIT_COMPOUND` to clause boundaries where both halves contain substantive word counts (`>= 4` words) and to mask `PROTECTED_TERMS` before running any text transform so scientific terms are never fractured.
2. **Eliminating Transient Contrast Failures Under `axe-core`:** Automated `axe-core` audits caught real edge cases—heading-level jumps (`h1` directly to `h3`), un-landmarked status banners, and CSS color-transition blending frames (`transition-colors` mid-interpolation). Fixing those at the CSS and semantic-HTML level made the entire workbench pass `axe-core` cleanly in both light and dark themes.
3. **Truly Offline Fonts in Next.js 15:** Standard `next/font/google` fetches font files over the network during `next build`. Switching to `next/font/local` backed by `@fontsource-variable/*` packages makes even `next build` work offline.

---

## 3. Something to Evaluate

### Local Setup (Runs 100% Offline, No API Keys Required)
Prerequisites: **Node.js 20+** and **npm**.

```bash
npm install
npm run build
npm run start
```

Or run in development mode:

```bash
npm run dev
```

Open `http://localhost:3000` and click **Load Sample Exam** to walk through the complete 6-stage flow in under 90 seconds.

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
npx playwright test
```

### Known Limitations
- **Text-Based Exam Parsing:** Currently accepts plain text, Markdown, and structured JSON (`.txt`, `.md`, `.json`). Direct PDF/DOCX binary extraction and OCR for scanned worksheets are not included to keep the runtime zero-dependency and offline.
- **Browser Web Speech API Variance:** Read-aloud voices depend on the host operating system and browser's installed speech synthesis voices (for example, Edge/Chrome on Windows vs. headless Linux).
- **Stateless Session:** No database or user accounts are used; refreshing the browser resets the session unless the teacher exports the `.json`, `.md`, or `.html` bundle.
- **Not a Legal Verification Tool:** ExamAccess assists teachers with format preparation and deterministic integrity checks; educators and schools remain responsible for reviewing accommodations against individual student plans.

---

## 4. Visual Evidence

- **Demo Video (with `edge-tts` narration):** [`assets/examaccess-demo.mp4`](./examaccess-demo.mp4)
- **Captions:** [`assets/examaccess-demo.vtt`](./examaccess-demo.vtt) and [`assets/examaccess-demo.srt`](./examaccess-demo.srt)
- **Full Timestamped Transcript:** [`assets/DEMO_TRANSCRIPT.md`](./DEMO_TRANSCRIPT.md)
- **Screenshots:**
  1. [`assets/screenshots/01-upload-light.png`](./screenshots/01-upload-light.png) — Stage 1: Upload / Paste (Light Theme)
  2. [`assets/screenshots/02-analyze-dark.png`](./screenshots/02-analyze-dark.png) — Stage 2: Structural Analysis & Accommodations (Dark Theme)
  3. [`assets/screenshots/03-review-diff-inline.png`](./screenshots/03-review-diff-inline.png) — Stage 4: Inline Word Diff & Deterministic Rule Traces
  4. [`assets/screenshots/04-approval-gate-locked.png`](./screenshots/04-approval-gate-locked.png) — Stage 6: Teacher Approval Gate Blocking Unapproved Export
  5. [`assets/screenshots/05-high-contrast-preview.png`](./screenshots/05-high-contrast-preview.png) — Stage 5: Approved High-Contrast Preview, Pacing Table & Read-Aloud Player
  6. [`assets/screenshots/06-export-unlocked.png`](./screenshots/06-export-unlocked.png) — Stage 6: Integrity Verified & Multi-Format Export Unlocked

---

## 5. Transparent Credits

### Source Code & Key Project Files
- Deterministic rules & integrity engine: [`lib/simplifier.ts`](../lib/simplifier.ts), [`lib/integrity.ts`](../lib/integrity.ts), [`lib/pacing.ts`](../lib/pacing.ts), [`lib/parser.ts`](../lib/parser.ts), [`lib/export.ts`](../lib/export.ts)
- Server actions & client state: [`app/actions.ts`](../app/actions.ts), [`lib/store.ts`](../lib/store.ts)
- UI workbench & previews: [`components/exam-access-workbench.tsx`](../components/exam-access-workbench.tsx), [`components/accessible-preview.tsx`](../components/accessible-preview.tsx), [`components/read-aloud-player.tsx`](../components/read-aloud-player.tsx), [`components/theme-toggle.tsx`](../components/theme-toggle.tsx)
- Automated accessibility & E2E tests: [`tests/examaccess.spec.ts`](../tests/examaccess.spec.ts)

### Open-Source Libraries
- **Application Runtime:** `next`, `react`, `react-dom`, `zustand`, `framer-motion`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `@radix-ui/react-checkbox`, `@radix-ui/react-dialog`, `@radix-ui/react-label`, `@radix-ui/react-select`, `@radix-ui/react-separator`, `@radix-ui/react-slot`, `@radix-ui/react-switch`, `@radix-ui/react-tabs`, `@radix-ui/react-tooltip`
- **Fonts:** `@fontsource-variable/inter`, `@fontsource-variable/source-serif-4`, `@fontsource-variable/jetbrains-mono` (SIL Open Font License)
- **Testing & Tooling:** `typescript`, `tailwindcss`, `@tailwindcss/postcss`, `eslint`, `eslint-config-next`, `prettier`, `@playwright/test`, `@axe-core/playwright`
- **Demo Production Tooling:** `edge-tts` (narration synthesis), Playwright Chromium (screen capture & PNG logo rasterization), `imageio-ffmpeg` / FFmpeg (MP4 + AAC muxing)

### Dataset & Educational Content
- **Sample Quiz Content:** Adapted from *Biology 2e* by OpenStax (Rice University), licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**. Source: https://openstax.org/details/books/biology-2e

### AI Assistance & Pre-Existing Work Disclosure
- **Pre-existing work:** None; the ExamAccess application was built fresh for this submission, using standard open-source frameworks and OpenStax Biology 2e CC BY 4.0 content.
- **AI assistance:** Built with AI coding agent assistance (Google Antigravity) for architecture implementation, TypeScript components, deterministic rule scaffolding, Playwright/axe-core test authoring, and demo narration scripting. All deterministic plain-language rules, integrity verification logic, and exported outputs are inspectable in source and verified via automated Playwright and `axe-core` tests.
