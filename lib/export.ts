import { resolveApprovedInstructionText } from './integrity';
import { calculatePacingGuide } from './pacing';
import { NEGATION_TRAP_REGEX } from './simplifier';
import type {
  AccommodationKind,
  Exam,
  InstructionSuggestion,
  IntegrityReport,
  PresentationSettings,
  TimeMultiplier,
} from './types';

export interface ExportPayloadInput {
  originalExam: Exam;
  suggestions: InstructionSuggestion[];
  selectedAccommodations: AccommodationKind[];
  timeMultiplier: TimeMultiplier;
  presentation: PresentationSettings;
  protectedTerms: string[];
  integrity: IntegrityReport;
}

/**
 * Produces the exportable Exam object reflecting ONLY teacher-approved changes.
 * Unapproved or rejected suggestions never alter exported text.
 */
export function buildApprovedExamSnapshot(
  originalExam: Exam,
  suggestions: InstructionSuggestion[],
  selectedAccommodations: AccommodationKind[],
): Exam {
  const applySimplification = selectedAccommodations.includes('simplified-instructions');
  const topSuggestion = suggestions.find((s) => s.id === 'inst-top-level');

  const resolvedInstructions = applySimplification
    ? resolveApprovedInstructionText(originalExam.instructions, topSuggestion)
    : originalExam.instructions;

  const resolvedQuestions = originalExam.questions.map((q) => {
    if (!q.isInstruction) {
      // Assessment items are returned strictly verbatim
      return {
        ...q,
        options: q.options ? [...q.options] : undefined,
        protectedTerms: q.protectedTerms ? [...q.protectedTerms] : undefined,
      };
    }

    const blockSuggestion = suggestions.find((s) => s.id === `inst-${q.id}`);
    return {
      ...q,
      prompt: applySimplification
        ? resolveApprovedInstructionText(q.prompt, blockSuggestion)
        : q.prompt,
      protectedTerms: q.protectedTerms ? [...q.protectedTerms] : undefined,
    };
  });

  return {
    ...originalExam,
    instructions: resolvedInstructions,
    questions: resolvedQuestions,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatRichExamHtml(
  text: string,
  protectedTerms: string[],
  showKeyTermUnderlines: boolean,
  showNegationEmphasis: boolean,
): string {
  // Convert **WORD** markers from approved instruction suggestions safely
  let html = escapeHtml(text);

  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  if (showNegationEmphasis) {
    NEGATION_TRAP_REGEX.lastIndex = 0;
    html = html.replace(
      /(<strong>)?\b(NOT|EXCEPT|LEAST|NEVER|ONLY)\b(<\/strong>)?/gi,
      (full, pre, word, post) => {
        if (pre && post) return full;
        return `<strong>${String(word).toUpperCase()}</strong>`;
      },
    );
    NEGATION_TRAP_REGEX.lastIndex = 0;
  }

  if (showKeyTermUnderlines && protectedTerms.length > 0) {
    const sorted = [...new Set(protectedTerms.map((t) => t.trim()).filter(Boolean))].sort(
      (a, b) => b.length - a.length,
    );
    if (sorted.length > 0) {
      const pattern = new RegExp(`\\b(${sorted.map(escapeRegex).join('|')})\\b`, 'gi');
      html = html.replace(
        pattern,
        '<u class="key-term" title="Key Course Term">$1</u>',
      );
    }
  }

  // Format line breaks & bullet lines cleanly
  const lines = html.split('\n');
  const out: string[] = [];
  let inList = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ')) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${trimmed.slice(2)}</li>`);
    } else {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      if (trimmed.length > 0) {
        out.push(`<p>${trimmed}</p>`);
      }
    }
  }
  if (inList) out.push('</ul>');
  return out.join('\n');
}

export function buildAccessibleHtmlExport(input: ExportPayloadInput): string {
  const approvedExam = buildApprovedExamSnapshot(
    input.originalExam,
    input.suggestions,
    input.selectedAccommodations,
  );
  const assessmentQuestions = approvedExam.questions.filter((q) => !q.isInstruction);
  const useLargePrint = input.selectedAccommodations.includes('large-print');
  const useHighContrast = input.selectedAccommodations.includes('high-contrast');
  const useExtendedTime = input.selectedAccommodations.includes('extended-time');

  const pacing = useExtendedTime
    ? calculatePacingGuide(
        approvedExam.durationMinutes,
        assessmentQuestions.length,
        input.timeMultiplier,
      )
    : null;

  const baseFontPx = useLargePrint
    ? input.presentation.fontScale === 'extra-large'
      ? 22
      : 19
    : 16;

  const lineHeight = input.presentation.lineSpacing === 'loose' ? 1.85 : 1.65;

  let bg = '#ffffff';
  let fg = '#111827';
  let cardBg = '#f8fafc';
  let border = '#cbd5e1';
  let accent = '#0f172a';

  if (useHighContrast) {
    if (input.presentation.highContrastPalette === 'amber-on-charcoal') {
      bg = '#09090b';
      fg = '#fde68a';
      cardBg = '#18181b';
      border = '#fbbf24';
      accent = '#fcd34d';
    } else if (input.presentation.highContrastPalette === 'white-on-black') {
      bg = '#000000';
      fg = '#ffffff';
      cardBg = '#111111';
      border = '#ffffff';
      accent = '#ffffff';
    } else {
      bg = '#fffdf5';
      fg = '#000000';
      cardBg = '#f5f0dc';
      border = '#000000';
      accent = '#000000';
    }
  }

  const allProtected = [
    ...new Set([
      ...input.protectedTerms,
      ...approvedExam.questions.flatMap((q) => q.protectedTerms ?? []),
    ]),
  ];

  const blocksHtml = approvedExam.questions
    .map((q) => {
      if (q.isInstruction) {
        return `
      <aside class="directive-block" aria-label="Section Instructions">
        <div class="block-label">Section Instructions</div>
        ${formatRichExamHtml(
          q.prompt,
          allProtected,
          input.presentation.showKeyTermUnderlines,
          input.presentation.showNegationEmphasis,
        )}
      </aside>`;
      }

      const optionsHtml = q.options
        ? `<ol class="options" type="A">
            ${q.options
              .map(
                (opt) =>
                  `<li>${formatRichExamHtml(
                    opt,
                    allProtected,
                    input.presentation.showKeyTermUnderlines,
                    input.presentation.showNegationEmphasis,
                  )}</li>`,
              )
              .join('\n')}
          </ol>`
        : '<div class="open-response-box" aria-label="Written response space"></div>';

      return `
      <article class="question-card">
        <h2 class="question-number">Question ${q.number}</h2>
        <div class="question-prompt">
          ${formatRichExamHtml(
            q.prompt,
            allProtected,
            input.presentation.showKeyTermUnderlines,
            input.presentation.showNegationEmphasis,
          )}
        </div>
        ${optionsHtml}
      </article>`;
    })
    .join('\n');

  const pacingHtml = pacing
    ? `
    <section class="pacing-panel" aria-label="Extended Time Pacing Guide">
      <h2>Extended-Time Pacing Guide (${pacing.multiplier}x — ${pacing.extendedMinutes} Minutes Total)</h2>
      <p>Standard duration: ${pacing.baseMinutes} min · Adjusted duration: ${pacing.extendedMinutes} min (~${pacing.minutesPerQuestion} min per question)</p>
      <table>
        <thead>
          <tr><th>Checkpoint</th><th>Target Elapsed</th><th>Segment Window</th></tr>
        </thead>
        <tbody>
          ${pacing.checkpoints
            .map(
              (cp) =>
                `<tr><td>${escapeHtml(cp.label)}</td><td>${cp.targetElapsedMinutes} min</td><td>${cp.recommendedWindowMinutes} min</td></tr>`,
            )
            .join('\n')}
        </tbody>
      </table>
    </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(approvedExam.title)} — Accessible Edition</title>
  <style>
    :root { color-scheme: ${useHighContrast && input.presentation.highContrastPalette !== 'black-on-cream' ? 'dark' : 'light'}; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 2.5rem 1.5rem;
      background: ${bg};
      color: ${fg};
      font-family: Georgia, "Times New Roman", serif;
      font-size: ${baseFontPx}px;
      line-height: ${lineHeight};
    }
    main { max-width: 780px; margin: 0 auto; }
    header { border-bottom: 2px solid ${border}; padding-bottom: 1rem; margin-bottom: 1.5rem; }
    h1 { margin: 0 0 0.5rem 0; font-size: 1.65em; line-height: 1.25; color: ${accent}; }
    .meta { font-family: system-ui, sans-serif; font-size: 0.85em; opacity: 0.9; }
    .instructions, .directive-block, .pacing-panel, .question-card {
      background: ${cardBg};
      border: 2px solid ${border};
      border-radius: 8px;
      padding: 1.25rem 1.4rem;
      margin-bottom: 1.25rem;
      break-inside: avoid;
    }
    .block-label {
      font-family: system-ui, sans-serif;
      font-size: 0.78em;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-bottom: 0.5rem;
    }
    .question-number {
      font-family: system-ui, sans-serif;
      font-size: 0.92em;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin: 0 0 0.5rem 0;
      color: ${accent};
    }
    .options { padding-left: 1.5rem; margin: 0.75rem 0 0 0; }
    .options li { margin-bottom: 0.55rem; }
    .options li p { margin: 0; display: inline; }
    u.key-term { text-decoration-thickness: 2px; text-underline-offset: 3px; }
    table { width: 100%; border-collapse: collapse; margin-top: 0.75rem; font-family: system-ui, sans-serif; font-size: 0.9em; }
    th, td { text-align: left; padding: 0.5rem 0.6rem; border-bottom: 1px solid ${border}; }
    .open-response-box { height: 7rem; border: 1.5px dashed ${border}; border-radius: 6px; margin-top: 0.8rem; }
    footer { margin-top: 2rem; font-family: system-ui, sans-serif; font-size: 0.78em; border-top: 1px solid ${border}; padding-top: 0.75rem; }
    @media print {
      body { padding: 0.5in; }
      .question-card, .directive-block, .pacing-panel { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>${escapeHtml(approvedExam.title)}</h1>
      <div class="meta">
        Total Time: ${pacing ? `${pacing.extendedMinutes} minutes (${pacing.multiplier}x extended time)` : `${approvedExam.durationMinutes} minutes`}
        · Questions: ${assessmentQuestions.length}
        · Accommodations: ${escapeHtml(input.selectedAccommodations.join(', '))}
      </div>
    </header>

    ${
      approvedExam.instructions.trim()
        ? `<section class="instructions" aria-label="Exam Instructions">
            <div class="block-label">Exam Instructions</div>
            ${formatRichExamHtml(
              approvedExam.instructions,
              allProtected,
              input.presentation.showKeyTermUnderlines,
              input.presentation.showNegationEmphasis,
            )}
          </section>`
        : ''
    }

    ${pacingHtml}

    <section aria-label="Assessment Questions">
      ${blocksHtml}
    </section>

    <footer>
      Prepared with ExamAccess · Integrity check: ${input.integrity.questionsMatched}/${input.integrity.questionsTotal} questions verified verbatim · ${input.integrity.instructionsModified} teacher-approved instruction change(s).
    </footer>
  </main>
</body>
</html>`;
}

export function buildAccessibleMarkdownExport(input: ExportPayloadInput): string {
  const approvedExam = buildApprovedExamSnapshot(
    input.originalExam,
    input.suggestions,
    input.selectedAccommodations,
  );
  const assessmentQuestions = approvedExam.questions.filter((q) => !q.isInstruction);
  const useExtendedTime = input.selectedAccommodations.includes('extended-time');
  const pacing = useExtendedTime
    ? calculatePacingGuide(
        approvedExam.durationMinutes,
        assessmentQuestions.length,
        input.timeMultiplier,
      )
    : null;

  const lines: string[] = [];
  lines.push(`# ${approvedExam.title}`);
  lines.push('');
  lines.push(
    `**Time Allowed:** ${
      pacing
        ? `${pacing.extendedMinutes} minutes (${pacing.multiplier}x extended time; base ${pacing.baseMinutes} min)`
        : `${approvedExam.durationMinutes} minutes`
    }`,
  );
  lines.push(`**Accommodations:** ${input.selectedAccommodations.join(', ')}`);
  lines.push('');

  if (approvedExam.instructions.trim()) {
    lines.push('## Exam Instructions');
    lines.push('');
    lines.push(approvedExam.instructions.trim());
    lines.push('');
  }

  if (pacing) {
    lines.push(`## Pacing Guide (${pacing.multiplier}x — ~${pacing.minutesPerQuestion} min/question)`);
    lines.push('');
    for (const cp of pacing.checkpoints) {
      lines.push(
        `- **${cp.targetElapsedMinutes} min:** ${cp.label} (${cp.recommendedWindowMinutes} min window)`,
      );
    }
    lines.push('');
  }

  lines.push('## Questions');
  lines.push('');

  for (const q of approvedExam.questions) {
    if (q.isInstruction) {
      lines.push(`> **Section Instructions:** ${q.prompt}`);
      lines.push('');
      continue;
    }

    lines.push(`### Question ${q.number}`);
    lines.push('');
    lines.push(q.prompt);
    lines.push('');
    if (q.options && q.options.length > 0) {
      q.options.forEach((opt, idx) => {
        const letter = String.fromCharCode(65 + idx);
        lines.push(`- **${letter}.** ${opt}`);
      });
      lines.push('');
    }
  }

  lines.push('---');
  lines.push(
    `_Integrity Verification: ${input.integrity.questionsMatched}/${input.integrity.questionsTotal} questions matched verbatim | Numbers preserved: ${input.integrity.numbersPreserved} | Options & order preserved: ${input.integrity.optionsPreserved && input.integrity.orderPreserved} | Approved instruction updates: ${input.integrity.instructionsModified}_`,
  );

  return lines.join('\n');
}

export function buildAccessibleJsonExport(input: ExportPayloadInput): string {
  const approvedExam = buildApprovedExamSnapshot(
    input.originalExam,
    input.suggestions,
    input.selectedAccommodations,
  );
  const assessmentCount = approvedExam.questions.filter((q) => !q.isInstruction).length;
  const pacing = input.selectedAccommodations.includes('extended-time')
    ? calculatePacingGuide(approvedExam.durationMinutes, assessmentCount, input.timeMultiplier)
    : null;

  const payload = {
    schema: 'examaccess.export.v1',
    exportedAt: new Date().toISOString(),
    accommodations: input.selectedAccommodations,
    presentation: input.presentation,
    pacingGuide: pacing,
    integrityReport: input.integrity,
    exam: {
      ...approvedExam,
      // Omit answer keys from formal student export bundle
      questions: approvedExam.questions.map((q) => ({
        id: q.id,
        number: q.number,
        prompt: q.prompt,
        ...(q.options ? { options: q.options } : {}),
        ...(q.isInstruction ? { isInstruction: q.isInstruction } : {}),
        ...(q.protectedTerms ? { protectedTerms: q.protectedTerms } : {}),
      })),
    },
  };

  return JSON.stringify(payload, null, 2);
}
