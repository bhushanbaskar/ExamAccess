'use server';

import {
  buildAccessibleHtmlExport,
  buildAccessibleJsonExport,
  buildAccessibleMarkdownExport,
  buildApprovedExamSnapshot,
} from '@/lib/export';
import { analyzeExam, verifyExamIntegrity } from '@/lib/integrity';
import { parseRawExamText } from '@/lib/parser';
import { generateInstructionSuggestions } from '@/lib/simplifier';
import type {
  AccommodationKind,
  Exam,
  ExamAnalysis,
  ExportFormat,
  InstructionSuggestion,
  IntegrityReport,
  PresentationSettings,
  SimplificationRuleId,
  TimeMultiplier,
} from '@/lib/types';

export interface AnalyzeActionResult {
  ok: true;
  exam: Exam;
  analysis: ExamAnalysis;
}

export interface AnalyzeActionError {
  ok: false;
  error: string;
}

export async function analyzeExamAction(
  rawText: string,
  protectedTerms: string[],
): Promise<AnalyzeActionResult | AnalyzeActionError> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste or upload an examination before analyzing.' };
  }

  const exam = parseRawExamText(trimmed, protectedTerms);
  const assessmentQuestions = exam.questions.filter((q) => !q.isInstruction);
  if (assessmentQuestions.length === 0) {
    return {
      ok: false,
      error:
        'No numbered questions detected. Format questions as "1. Question text" with optional "A. Option" lines.',
    };
  }

  const analysis = analyzeExam(exam, protectedTerms);
  return { ok: true, exam, analysis };
}

export interface GenerateActionResult {
  exam: Exam;
  analysis: ExamAnalysis;
  suggestions: InstructionSuggestion[];
  integrity: IntegrityReport;
}

export async function generateAccommodationsAction(
  exam: Exam,
  enabledRules: SimplificationRuleId[],
  protectedTerms: string[],
  selectedAccommodations: AccommodationKind[],
  previousSuggestions: InstructionSuggestion[] = [],
): Promise<GenerateActionResult> {
  const analysis = analyzeExam(exam, protectedTerms);
  const generated = generateInstructionSuggestions(exam, {
    enabledRules,
    protectedTerms,
  });

  // Preserve teacher decision if the exact original+suggestion pair already existed
  const suggestions = generated.map((nextItem) => {
    const prev = previousSuggestions.find(
      (p) =>
        p.id === nextItem.id &&
        p.original === nextItem.original &&
        p.suggestion === nextItem.suggestion,
    );
    return prev ? { ...nextItem, status: prev.status } : nextItem;
  });

  const candidateExam = buildApprovedExamSnapshot(exam, suggestions, selectedAccommodations);
  const integrity = verifyExamIntegrity(exam, candidateExam, suggestions, selectedAccommodations);

  return {
    exam,
    analysis,
    suggestions,
    integrity,
  };
}

export interface DecisionActionResult {
  suggestions: InstructionSuggestion[];
  integrity: IntegrityReport;
}

export async function applyTeacherDecisionAction(
  originalExam: Exam,
  suggestions: InstructionSuggestion[],
  suggestionId: string,
  nextStatus: 'pending' | 'approved' | 'rejected',
  selectedAccommodations: AccommodationKind[],
): Promise<DecisionActionResult> {
  const updated = suggestions.map((s) =>
    s.id === suggestionId ? { ...s, status: nextStatus } : s,
  );
  const candidateExam = buildApprovedExamSnapshot(originalExam, updated, selectedAccommodations);
  const integrity = verifyExamIntegrity(originalExam, candidateExam, updated, selectedAccommodations);
  return { suggestions: updated, integrity };
}

export async function bulkTeacherDecisionAction(
  originalExam: Exam,
  suggestions: InstructionSuggestion[],
  nextStatus: 'pending' | 'approved' | 'rejected',
  selectedAccommodations: AccommodationKind[],
): Promise<DecisionActionResult> {
  const updated = suggestions.map((s) => ({ ...s, status: nextStatus }));
  const candidateExam = buildApprovedExamSnapshot(originalExam, updated, selectedAccommodations);
  const integrity = verifyExamIntegrity(originalExam, candidateExam, updated, selectedAccommodations);
  return { suggestions: updated, integrity };
}

export interface PrepareExportResult {
  ok: true;
  filename: string;
  mimeType: string;
  content: string;
  integrity: IntegrityReport;
}

export interface PrepareExportError {
  ok: false;
  error: string;
  integrity: IntegrityReport;
}

export async function prepareExportAction(input: {
  originalExam: Exam;
  suggestions: InstructionSuggestion[];
  selectedAccommodations: AccommodationKind[];
  timeMultiplier: TimeMultiplier;
  presentation: PresentationSettings;
  protectedTerms: string[];
  format: ExportFormat;
}): Promise<PrepareExportResult | PrepareExportError> {
  const candidateExam = buildApprovedExamSnapshot(
    input.originalExam,
    input.suggestions,
    input.selectedAccommodations,
  );
  const integrity = verifyExamIntegrity(
    input.originalExam,
    candidateExam,
    input.suggestions,
    input.selectedAccommodations,
  );

  if (integrity.unapprovedChanges > 0) {
    return {
      ok: false,
      error:
        'Export blocked: approve or reject all pending instruction suggestions before exporting.',
      integrity,
    };
  }

  if (
    !integrity.numbersPreserved ||
    !integrity.optionsPreserved ||
    !integrity.orderPreserved ||
    integrity.questionsMatched !== integrity.questionsTotal
  ) {
    return {
      ok: false,
      error: 'Export blocked: assessment integrity check detected modified question content.',
      integrity,
    };
  }

  if (input.selectedAccommodations.length === 0) {
    return {
      ok: false,
      error: 'Select at least one accommodation format before exporting.',
      integrity,
    };
  }

  const slug = input.originalExam.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  const exportPayload = {
    originalExam: input.originalExam,
    suggestions: input.suggestions,
    selectedAccommodations: input.selectedAccommodations,
    timeMultiplier: input.timeMultiplier,
    presentation: input.presentation,
    protectedTerms: input.protectedTerms,
    integrity,
  };

  if (input.format === 'print-html') {
    return {
      ok: true,
      filename: `${slug || 'exam'}-accessible.html`,
      mimeType: 'text/html;charset=utf-8',
      content: buildAccessibleHtmlExport(exportPayload),
      integrity,
    };
  }

  if (input.format === 'markdown') {
    return {
      ok: true,
      filename: `${slug || 'exam'}-accessible.md`,
      mimeType: 'text/markdown;charset=utf-8',
      content: buildAccessibleMarkdownExport(exportPayload),
      integrity,
    };
  }

  return {
    ok: true,
    filename: `${slug || 'exam'}-accessible.json`,
    mimeType: 'application/json;charset=utf-8',
    content: buildAccessibleJsonExport(exportPayload),
    integrity,
  };
}
