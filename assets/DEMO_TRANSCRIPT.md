# ExamAccess Demo Video Transcript

Narrated step-by-step walkthrough generated with Playwright and `edge-tts` (`en-US-AndrewNeural`).

### [00:00] Problem & One-Line Pitch

Teachers have one exam, while students often have approved accommodations like read-aloud audio, large print, high contrast, plain-language instructions, or extended time. Manually rebuilding one exam into four accessible formats takes hours. ExamAccess solves this with one rule-verified workflow: one examination, multiple accessible ways to take it, and the exact same learning objectives.

### [00:24] Offline Operation, Dark Theme & Sample OpenStax Quiz

ExamAccess runs locally with zero paid API keys, and supports both light and dark workspace themes. Let's toggle the dark theme and load our built-in five-question biology quiz adapted from OpenStax Biology 2e. Immediately, the structural analyzer locks every question, counts twenty answer options, preserves numeric tokens, flags negation traps, and identifies protected course terms.

### [00:49] Accommodations & Protected Course Terms

On the Analyze stage, teachers choose the exact accommodations needed, set an arithmetic extended-time multiplier like one-point-five-x, and inspect or customize the protected Key Course Terms dictionary so scientific vocabulary is never rewritten. Next, we generate the accessible editions and inspect the diffs.

### [01:08] Deterministic Plain-Language Rules & Word Diffs

All instruction simplifications run through transparent, deterministic rules, never touching question stems, numbers, or answer order. In the Review pane, teachers inspect inline word diffs and rule traces: academic filler becomes plain language, negation traps like NOT and ONLY are emphasized, and multi-clause timing directions are chunked into Given and Find lines. Every rule is toggleable and reversible.

### [01:32] Teacher Approval Authority & Export Gate

The teacher is the sole approval authority. Look at the Integrity Verification bar: five of five questions match verbatim, and two instruction revisions remain pending. Until approved, unapproved suggestions never leak into the student preview, and the Export stage enforces a strict approval lock.

### [01:50] Approval, High-Contrast Preview & Verbatim Read-Aloud

Once the teacher clicks Approve All, pending items drop to zero and the live student preview updates immediately. Teachers can verify large-print serif typography, WCAG triple-A high-contrast palettes, the arithmetic extended-time pacing table, underlined Key Course Terms, and browser-native verbatim read-aloud playback.

### [02:11] Multi-Format Integrity-Verified Export

With teacher approval complete, all export formats unlock: print or save as PDF, standalone high-contrast HTML, clean Markdown, or an integrity-verified JSON bundle.

### [02:23] Closing Summary

ExamAccess: zero external keys, verbatim assessment integrity, and full teacher approval control. Thank you for watching.
