export type QuestionId = string;

export interface Question {
  id: QuestionId;
  number: number;
  prompt: string; // immutable original
  options?: string[]; // immutable original, order locked
  answer?: string; // optional, never shown in formal mode
  isInstruction?: boolean; // true for instruction blocks
  protectedTerms?: string[]; // domain terms never to rewrite
}

export interface Exam {
  id: string;
  title: string;
  durationMinutes: number;
  questions: Question[];
  instructions: string; // top-level instructions block
}

export type AccommodationKind =
  | 'read-aloud'
  | 'large-print'
  | 'high-contrast'
  | 'simplified-instructions'
  | 'extended-time';

export interface InstructionSuggestion {
  id: string;
  original: string;
  suggestion: string;
  ruleIds: string[]; // which deterministic rules fired
  status: 'pending' | 'approved' | 'rejected';
  targetLabel?: string; // e.g., 'Exam Instructions' or 'Directive Block 1'
  ruleTraces?: SimplificationRuleTrace[];
}

export interface IntegrityReport {
  questionsMatched: number;
  questionsTotal: number;
  numbersPreserved: boolean;
  optionsPreserved: boolean;
  orderPreserved: boolean;
  instructionsModified: number; // count of approved changes
  unapprovedChanges: number; // must be 0 to export
  issues: IntegrityIssue[];
}

export interface IntegrityIssue {
  severity: 'error' | 'warning';
  questionId?: QuestionId;
  message: string;
}

export type WorkflowStage =
  | 'upload'
  | 'analyze'
  | 'generate'
  | 'review'
  | 'approve'
  | 'export';

export type SimplificationRuleId =
  | 'ACADEMIC_FILLER'
  | 'SPLIT_COMPOUND'
  | 'BOLD_NEGATION'
  | 'CHUNK_WORD_PROBLEM'
  | 'PROTECTED_TERMS';

export interface SimplificationRuleMeta {
  id: SimplificationRuleId;
  name: string;
  description: string;
  reversible: boolean;
}

export interface SimplificationRuleTrace {
  ruleId: SimplificationRuleId;
  label: string;
  matchCount: number;
  details: string[];
}

export type TimeMultiplier = 1 | 1.25 | 1.5 | 2;

export interface PacingCheckpoint {
  afterQuestionNumber: number;
  targetElapsedMinutes: number;
  recommendedWindowMinutes: number;
  label: string;
}

export interface PacingGuide {
  baseMinutes: number;
  multiplier: TimeMultiplier;
  extendedMinutes: number;
  minutesPerQuestion: number;
  checkpoints: PacingCheckpoint[];
}

export interface ExamAnalysis {
  questionCount: number;
  instructionBlockCount: number;
  optionCount: number;
  numericTokenCount: number;
  negationTrapCount: number;
  protectedTermHits: string[];
  compoundInstructionSentences: number;
  fillerPhraseHits: number;
  wordCount: number;
  estimatedReadAloudMinutes: number;
}

export interface PresentationSettings {
  fontScale: 'large' | 'extra-large';
  highContrastPalette: 'amber-on-charcoal' | 'white-on-black' | 'black-on-cream';
  lineSpacing: 'relaxed' | 'loose';
  showKeyTermUnderlines: boolean;
  showNegationEmphasis: boolean;
}

export type ExportFormat = 'print-html' | 'markdown' | 'json';
