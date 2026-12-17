# ExamAccess

> **One examination. Multiple accessible ways to take it. The same learning objectives.**

ExamAccess is an offline-capable examination accessibility and accommodation preparation workbench for teachers. It converts a single source exam into multiple student-ready formats while locking assessment questions, numbers, answer options, and option order verbatim—and enforcing explicit teacher approval before anything can be exported.

![ExamAccess Logo](assets/examaccess-logo.svg)

---

## Why ExamAccess Exists

When a teacher has one exam and students have approved accommodations—such as read-aloud audio, large print, high contrast, plain-language instructions, or extended time—manually rebuilding that exam into separate versions takes hours. At the same time, handing an exam to an unverified rewriter risks mutating numbers, altering answer choices, or diluting what is being assessed.

ExamAccess separates **presentation and instruction clarity** from **assessment integrity**:

- **Question content is locked verbatim.** Question stems, numbers, chemical/mathematical notation, answer options, and option order are never modified.
- **Plain-language rules run deterministically on instructions only.** Five transparent, toggleable, reversible TypeScript rules propose clearer exam directions and procedural setups.
- **The teacher is the approval authority.** Every proposed instruction revision starts as `pending`. Unapproved suggestions never appear in the live student preview or in any exported document, and the export stage remains locked until all pending decisions are resolved.
- **Zero keys, zero external APIs.** Runs locally in Next.js 15 and the browser with no API keys or network calls required.

---

## Workflow

`Upload / Paste → Analyze → Generate → Review → Approve → Export`

1. **Upload / Paste:** Paste plain text, Markdown, or JSON, upload a `.txt` / `.md` / `.json` file, or click **Load Sample Exam** to load a 5-question biology quiz adapted from OpenStax *Biology 2e* (CC BY 4.0).
2. **Analyze:** Inspect locked structural metrics (question count, instruction blocks, answer options, numeric tokens, qualifying negation traps, protected Key Course Terms, academic filler hits, and estimated read-aloud time), select accommodation formats, configure extended-time multipliers, and customize the protected terms dictionary.
3. **Generate:** Produce live accessible editions and deterministic instruction revision proposals.
4. **Review:** Inspect side-by-side diffs, inline word-level diffs, and exact rule traces (`ACADEMIC_FILLER`, `SPLIT_COMPOUND`, `BOLD_NEGATION`, `CHUNK_WORD_PROBLEM`, `PROTECTED_TERMS`). Toggle individual rules on or off reversibly and preview light/dark workspace themes alongside student-facing presentation modes.
5. **Approve:** Explicitly approve or reject each proposed instruction revision (or use bulk **Approve All** / **Reset All**). An `IntegrityReport` tracks `questionsMatched`, `numbersPreserved`, `optionsPreserved`, `orderPreserved`, `instructionsModified`, and `unapprovedChanges`.
6. **Export:** Once `unapprovedChanges === 0`, export a **Print / Save as PDF** packet, standalone **Accessible HTML** (`.html`), **Clean Markdown** (`.md`), or **Verified JSON Bundle** (`.json`).

---

## Accommodation Capabilities

| Accommodation | How ExamAccess Prepares It |
| --- | --- |
| **Read-Aloud Audio (TTS)** | Browser-native Web Speech API player reading instructions, questions, and options verbatim with speed (`0.8x`–`1.25x`), voice selection, and per-item playback. |
| **Large Print Layout** | `19px` or `22px` `Source Serif 4` exam typography with relaxed (`1.65`) or loose (`1.85`) line spacing. |
| **High-Contrast Mode** | Three WCAG AAA student palettes: `Amber on Charcoal`, `White on Black`, and `Black on Cream`. |
| **Plain-Language Instructions** | Deterministic, rule-traceable revisions for instructions and `isInstruction` blocks only, gated behind explicit teacher approval. |
| **Extended-Time Pacing Guide** | Arithmetic-only time multipliers (`1.0x`, `1.25x`, `1.5x`, `2.0x`) generating per-question budgets and checkpoint tables. |

---

## Deterministic Plain-Language Rules (`lib/simplifier.ts`)

| Rule ID | Behavior |
| --- | --- |
| `ACADEMIC_FILLER` | Replaces wordy phrasing (`"In order to determine"` → `"To find"`, `"It is necessary that you"` → `"You must"`, `"prior to"` → `"before"`, `"subsequent to"` → `"after"`, `"utilize"` → `"use"`, `"demonstrate"` → `"show"`). |
| `SPLIT_COMPOUND` | Splits long compound instruction sentences at clause-level conjunctions (`and`, `but`, `so`, `because`). |
| `BOLD_NEGATION` | Emphasizes qualifying traps (`NOT`, `EXCEPT`, `LEAST`, `NEVER`, `ONLY`) via case-insensitive word-boundary matching. |
| `CHUNK_WORD_PROBLEM` | Converts multi-clause procedural directives into a `Given:` bullet list and a `Find:` action line. |
| `PROTECTED_TERMS` | Masks configurable domain terms before any transform runs and marks occurrences as underlined **Key Course Terms**. |

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, Server Actions) & React 19
- **Language:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, Radix UI / shadcn/ui primitives, `lucide-react`, Framer Motion (`reducedMotion="user"`)
- **State:** Zustand
- **Offline Typography:** `next/font/local` backed by `@fontsource-variable/inter`, `@fontsource-variable/source-serif-4`, and `@fontsource-variable/jetbrains-mono`
- **Testing & Quality:** Playwright, `@axe-core/playwright`, ESLint, Prettier

---

## Getting Started

Prerequisites: **Node.js 20+** and **npm**.

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev
```

Open `http://localhost:3000` and click **Load Sample Exam** to walk through the complete workflow.

### Production Build & Verification

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

### End-to-End & Accessibility Tests

```bash
npm run test:e2e
```

Playwright tests verify the full 6-stage flow, teacher approval gate, unapproved-suggestion isolation, verbatim integrity preservation, reversible rule toggles, `.md` export download, and zero `axe-core` accessibility violations in both light and dark themes.

---

## Project Structure

```text
app/
  actions.ts            # Next.js Server Actions (analyze, generate, decision, gated export)
  globals.css           # Tailwind v4 tokens & light/dark theme variables
  layout.tsx            # Local variable fonts (Inter, Source Serif 4, JetBrains Mono)
  page.tsx              # Entry page
components/
  accessible-preview.tsx
  exam-access-workbench.tsx
  integrity-panel.tsx
  read-aloud-player.tsx
  stage-analyze.tsx
  stage-export.tsx
  stage-generate-review.tsx
  stage-upload.tsx
  theme-toggle.tsx
  workflow-stepper.tsx
  ui/                   # Accessible Radix-based UI primitives
lib/
  export.ts             # Approval-gated HTML, Markdown, and JSON exporters
  integrity.ts          # Exam analysis & IntegrityReport verification
  pacing.ts             # Arithmetic extended-time pacing calculator
  parser.ts             # Plain-text, Markdown, and JSON exam parser
  sample-exam.ts        # 5-question OpenStax Biology 2e (CC BY 4.0) sample quiz
  simplifier.ts         # 5 deterministic plain-language instruction rules
  store.ts              # Zustand client state store
  types.ts              # Core TypeScript data model
tests/
  examaccess.spec.ts    # Playwright + axe-core E2E & accessibility suite
assets/
  examaccess-demo.mp4   # Narrated demo walkthrough (Playwright + edge-tts)
  examaccess-demo.vtt   # WebVTT captions
  examaccess-demo.srt   # SRT captions
  DEMO_TRANSCRIPT.md    # Timestamped demo transcript
  HACKATHON_SUBMISSION.md
  examaccess-logo.svg
  examaccess-logo.png
  screenshots/          # Stage screenshots in light, dark, and high-contrast modes
```

---

## Demo & Hackathon Assets

- **Demo Video:** [`assets/examaccess-demo.mp4`](assets/examaccess-demo.mp4) (with [`examaccess-demo.vtt`](assets/examaccess-demo.vtt), [`examaccess-demo.srt`](assets/examaccess-demo.srt), and [`DEMO_TRANSCRIPT.md`](assets/DEMO_TRANSCRIPT.md))
- **Submission Write-up:** [`assets/HACKATHON_SUBMISSION.md`](assets/HACKATHON_SUBMISSION.md)
- **Screenshots:** [`assets/screenshots/`](assets/screenshots/)

---

## Attribution & Scope

- Sample Biology Quiz content is adapted from *Biology 2e* by OpenStax (Rice University), licensed under **CC BY 4.0** (`https://openstax.org/details/books/biology-2e`).
- ExamAccess is an accommodation preparation and integrity-verification tool for educators; it is not an LMS, does not store user accounts or grades, and does not provide legal certification.
