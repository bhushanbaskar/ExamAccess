import { findProtectedTermsInText, NEGATION_TRAP_REGEX } from './simplifier';
import type {
  AccommodationKind,
  Exam,
  ExamAnalysis,
  InstructionSuggestion,
  IntegrityIssue,
  IntegrityReport,
} from './types';

function extractNumericTokens(text: string): string[] {
  return text.match(/\b\d+(?:[.,:/-]\d+)*%?\b/g) ?? [];
}

/**
 * Analyzes an immutable Exam to surface structural metrics (zero LLM commentary).
 */
export function analyzeExam(exam: Exam, protectedTerms: string[]): ExamAnalysis {
  const assessmentQuestions = exam.questions.filter((q) => !q.isInstruction);
  const instructionBlocks = exam.questions.filter((q) => q.isInstruction);

  let optionCount = 0;
  let numericTokenCount = extractNumericTokens(exam.instructions).length;
  let negationTrapCount = 0;
  let wordCount = exam.instructions.trim().split(/\s+/).filter(Boolean).length;

  const fullTextParts: string[] = [exam.instructions];

  NEGATION_TRAP_REGEX.lastIndex = 0;
  const topNegations = exam.instructions.match(NEGATION_TRAP_REGEX);
  negationTrapCount += topNegations ? topNegations.length : 0;

  for (const q of exam.questions) {
    fullTextParts.push(q.prompt);
    wordCount += q.prompt.trim().split(/\s+/).filter(Boolean).length;
    numericTokenCount += extractNumericTokens(q.prompt).length;

    NEGATION_TRAP_REGEX.lastIndex = 0;
    const promptNegations = q.prompt.match(NEGATION_TRAP_REGEX);
    negationTrapCount += promptNegations ? promptNegations.length : 0;

    if (q.options) {
      optionCount += q.options.length;
      for (const opt of q.options) {
        fullTextParts.push(opt);
        wordCount += opt.trim().split(/\s+/).filter(Boolean).length;
        numericTokenCount += extractNumericTokens(opt).length;
        NEGATION_TRAP_REGEX.lastIndex = 0;
        const optNegations = opt.match(NEGATION_TRAP_REGEX);
        negationTrapCount += optNegations ? optNegations.length : 0;
      }
    }
  }

  const combinedText = fullTextParts.join(' ');
  const allProtected = [
    ...new Set([
      ...protectedTerms,
      ...exam.questions.flatMap((q) => q.protectedTerms ?? []),
    ]),
  ];
  const protectedTermHits = findProtectedTermsInText(combinedText, allProtected);

  const instructionText = [
    exam.instructions,
    ...instructionBlocks.map((b) => b.prompt),
  ].join(' ');
  const compoundMatches = instructionText.match(/\b(and|but|so|because)\b/gi);
  const fillerMatches = instructionText.match(
    /\b(in order to determine|it is necessary that you|prior to|subsequent to|utilize|utilizing|utilized|demonstrate|demonstrates|demonstrated)\b/gi,
  );

  // Average clear read-aloud speech rate ~ 145 wpm
  const estimatedReadAloudMinutes = Math.max(1, Math.ceil(wordCount / 145));

  return {
    questionCount: assessmentQuestions.length,
    instructionBlockCount: (exam.instructions.trim() ? 1 : 0) + instructionBlocks.length,
    optionCount,
    numericTokenCount,
    negationTrapCount,
    protectedTermHits,
    compoundInstructionSentences: compoundMatches ? compoundMatches.length : 0,
    fillerPhraseHits: fillerMatches ? fillerMatches.length : 0,
    wordCount,
    estimatedReadAloudMinutes,
  };
}

/**
 * Resolves the effective text for an instruction block given teacher approval state.
 * Unapproved ('pending') or 'rejected' suggestions NEVER alter the exported text.
 */
export function resolveApprovedInstructionText(
  original: string,
  suggestion: InstructionSuggestion | undefined,
): string {
  if (!suggestion) return original;
  if (suggestion.status === 'approved') {
    return suggestion.suggestion;
  }
  return original;
}

/**
 * Runs deterministic verification comparing originalExam against exported output & approvals.
 */
export function verifyExamIntegrity(
  originalExam: Exam,
  candidateExam: Exam,
  suggestions: InstructionSuggestion[],
  selectedAccommodations: AccommodationKind[],
): IntegrityReport {
  const issues: IntegrityIssue[] = [];
  const origQuestions = originalExam.questions.filter((q) => !q.isInstruction);
  const candQuestions = candidateExam.questions.filter((q) => !q.isInstruction);

  let questionsMatched = 0;
  let numbersPreserved = true;
  let optionsPreserved = true;
  let orderPreserved = origQuestions.length === candQuestions.length;

  if (!orderPreserved) {
    issues.push({
      severity: 'error',
      message: `Question count mismatch: original has ${origQuestions.length}, output has ${candQuestions.length}.`,
    });
  }

  for (let i = 0; i < origQuestions.length; i += 1) {
    const orig = origQuestions[i]!;
    const cand = candQuestions[i];

    if (!cand) {
      optionsPreserved = false;
      numbersPreserved = false;
      continue;
    }

    if (orig.id !== cand.id || orig.number !== cand.number) {
      orderPreserved = false;
      issues.push({
        severity: 'error',
        questionId: orig.id,
        message: `Question ${orig.number} order or identifier changed.`,
      });
    }

    const promptExact = orig.prompt === cand.prompt;
    if (!promptExact) {
      issues.push({
        severity: 'error',
        questionId: orig.id,
        message: `Question ${orig.number} prompt was modified. Assessment prompts must remain verbatim.`,
      });
    }

    const origOpts = orig.options ?? [];
    const candOpts = cand.options ?? [];
    const optsExact =
      origOpts.length === candOpts.length &&
      origOpts.every((opt, optIdx) => opt === candOpts[optIdx]);

    if (!optsExact) {
      optionsPreserved = false;
      issues.push({
        severity: 'error',
        questionId: orig.id,
        message: `Question ${orig.number} answer options or order changed.`,
      });
    }

    const origNums = [
      ...extractNumericTokens(orig.prompt),
      ...origOpts.flatMap(extractNumericTokens),
    ];
    const candNums = [
      ...extractNumericTokens(cand.prompt),
      ...candOpts.flatMap(extractNumericTokens),
    ];

    if (JSON.stringify(origNums) !== JSON.stringify(candNums)) {
      numbersPreserved = false;
      issues.push({
        severity: 'error',
        questionId: orig.id,
        message: `Numeric tokens altered in Question ${orig.number}.`,
      });
    }

    if (promptExact && optsExact && orig.number === cand.number) {
      questionsMatched += 1;
    }
  }

  const simplificationActive = selectedAccommodations.includes('simplified-instructions');
  const relevantSuggestions = simplificationActive ? suggestions : [];
  const instructionsModified = relevantSuggestions.filter((s) => s.status === 'approved').length;
  const unapprovedChanges = relevantSuggestions.filter((s) => s.status === 'pending').length;

  if (unapprovedChanges > 0) {
    issues.push({
      severity: 'error',
      message: `${unapprovedChanges} instruction simplification suggestion${unapprovedChanges === 1 ? '' : 's'} awaiting teacher approval or rejection before export.`,
    });
  }

  if (selectedAccommodations.length === 0) {
    issues.push({
      severity: 'warning',
      message: 'Select at least one accommodation format before exporting.',
    });
  }

  return {
    questionsMatched,
    questionsTotal: origQuestions.length,
    numbersPreserved,
    optionsPreserved,
    orderPreserved,
    instructionsModified,
    unapprovedChanges,
    issues,
  };
}
