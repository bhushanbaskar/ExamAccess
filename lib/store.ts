'use client';

import { create } from 'zustand';
import {
  analyzeExamAction,
  applyTeacherDecisionAction,
  bulkTeacherDecisionAction,
  generateAccommodationsAction,
} from '@/app/actions';
import { serializeExamToInputText } from '@/lib/parser';
import { DEFAULT_PROTECTED_TERMS, SAMPLE_OPENSTAX_BIOLOGY_EXAM } from '@/lib/sample-exam';
import type {
  AccommodationKind,
  Exam,
  ExamAnalysis,
  InstructionSuggestion,
  IntegrityReport,
  PresentationSettings,
  SimplificationRuleId,
  TimeMultiplier,
  WorkflowStage,
} from '@/lib/types';

const ALL_RULES: SimplificationRuleId[] = [
  'ACADEMIC_FILLER',
  'SPLIT_COMPOUND',
  'BOLD_NEGATION',
  'CHUNK_WORD_PROBLEM',
  'PROTECTED_TERMS',
];

const DEFAULT_ACCOMMODATIONS: AccommodationKind[] = [
  'read-aloud',
  'large-print',
  'high-contrast',
  'simplified-instructions',
  'extended-time',
];

export interface ExamAccessState {
  stage: WorkflowStage;
  rawInput: string;
  exam: Exam | null;
  analysis: ExamAnalysis | null;
  selectedAccommodations: AccommodationKind[];
  enabledRules: SimplificationRuleId[];
  protectedTerms: string[];
  suggestions: InstructionSuggestion[];
  integrity: IntegrityReport | null;
  timeMultiplier: TimeMultiplier;
  presentation: PresentationSettings;
  isProcessing: boolean;
  actionError: string | null;

  setStage: (stage: WorkflowStage) => void;
  setRawInput: (rawInput: string) => void;
  clearError: () => void;
  loadSampleExam: () => Promise<void>;
  analyzeRawInput: () => Promise<boolean>;
  generateOutputs: (nextStage?: WorkflowStage) => Promise<void>;
  toggleAccommodation: (kind: AccommodationKind) => Promise<void>;
  toggleRule: (ruleId: SimplificationRuleId) => Promise<void>;
  addProtectedTerm: (term: string) => Promise<void>;
  removeProtectedTerm: (term: string) => Promise<void>;
  setSuggestionStatus: (
    suggestionId: string,
    status: 'pending' | 'approved' | 'rejected',
  ) => Promise<void>;
  setAllSuggestionsStatus: (status: 'pending' | 'approved' | 'rejected') => Promise<void>;
  setTimeMultiplier: (multiplier: TimeMultiplier) => void;
  updatePresentation: (patch: Partial<PresentationSettings>) => void;
  resetAll: () => void;
}

export const useExamAccessStore = create<ExamAccessState>((set, get) => ({
  stage: 'upload',
  rawInput: '',
  exam: null,
  analysis: null,
  selectedAccommodations: DEFAULT_ACCOMMODATIONS,
  enabledRules: ALL_RULES,
  protectedTerms: DEFAULT_PROTECTED_TERMS,
  suggestions: [],
  integrity: null,
  timeMultiplier: 1.5,
  presentation: {
    fontScale: 'large',
    highContrastPalette: 'amber-on-charcoal',
    lineSpacing: 'relaxed',
    showKeyTermUnderlines: true,
    showNegationEmphasis: true,
  },
  isProcessing: false,
  actionError: null,

  setStage: (stage) => set({ stage, actionError: null }),
  setRawInput: (rawInput) => set({ rawInput, actionError: null }),
  clearError: () => set({ actionError: null }),

  loadSampleExam: async () => {
    const sample = SAMPLE_OPENSTAX_BIOLOGY_EXAM;
    const rawInput = serializeExamToInputText(sample);
    const terms = [
      ...new Set([
        ...DEFAULT_PROTECTED_TERMS,
        ...sample.questions.flatMap((q) => q.protectedTerms ?? []),
      ]),
    ];

    set({
      isProcessing: true,
      actionError: null,
      rawInput,
      protectedTerms: terms,
    });

    const generated = await generateAccommodationsAction(
      sample,
      get().enabledRules,
      terms,
      get().selectedAccommodations,
    );

    set({
      exam: generated.exam,
      analysis: generated.analysis,
      suggestions: generated.suggestions,
      integrity: generated.integrity,
      stage: 'analyze',
      isProcessing: false,
    });
  },

  analyzeRawInput: async () => {
    const { rawInput, protectedTerms } = get();
    set({ isProcessing: true, actionError: null });

    const res = await analyzeExamAction(rawInput, protectedTerms);
    if (!res.ok) {
      set({ isProcessing: false, actionError: res.error });
      return false;
    }

    const generated = await generateAccommodationsAction(
      res.exam,
      get().enabledRules,
      protectedTerms,
      get().selectedAccommodations,
    );

    set({
      exam: generated.exam,
      analysis: generated.analysis,
      suggestions: generated.suggestions,
      integrity: generated.integrity,
      stage: 'analyze',
      isProcessing: false,
    });
    return true;
  },

  generateOutputs: async (nextStage = 'generate') => {
    const { exam, enabledRules, protectedTerms, selectedAccommodations, suggestions } = get();
    if (!exam) return;

    set({ isProcessing: true, actionError: null });
    const res = await generateAccommodationsAction(
      exam,
      enabledRules,
      protectedTerms,
      selectedAccommodations,
      suggestions,
    );

    set({
      exam: res.exam,
      analysis: res.analysis,
      suggestions: res.suggestions,
      integrity: res.integrity,
      stage: nextStage,
      isProcessing: false,
    });
  },

  toggleAccommodation: async (kind) => {
    const { selectedAccommodations, exam, enabledRules, protectedTerms, suggestions } = get();
    const exists = selectedAccommodations.includes(kind);
    const next = exists
      ? selectedAccommodations.filter((k) => k !== kind)
      : [...selectedAccommodations, kind];

    set({ selectedAccommodations: next, actionError: null });

    if (exam) {
      const res = await generateAccommodationsAction(
        exam,
        enabledRules,
        protectedTerms,
        next,
        suggestions,
      );
      set({
        suggestions: res.suggestions,
        integrity: res.integrity,
      });
    }
  },

  toggleRule: async (ruleId) => {
    const { enabledRules, exam, protectedTerms, selectedAccommodations } = get();
    const exists = enabledRules.includes(ruleId);
    const nextRules = exists
      ? enabledRules.filter((r) => r !== ruleId)
      : [...enabledRules, ruleId];

    set({ enabledRules: nextRules, actionError: null });

    if (exam) {
      const res = await generateAccommodationsAction(
        exam,
        nextRules,
        protectedTerms,
        selectedAccommodations,
      );
      set({
        analysis: res.analysis,
        suggestions: res.suggestions,
        integrity: res.integrity,
      });
    }
  },

  addProtectedTerm: async (term) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    const { protectedTerms, exam, enabledRules, selectedAccommodations } = get();
    if (protectedTerms.some((t) => t.toLowerCase() === cleaned.toLowerCase())) return;

    const nextTerms = [...protectedTerms, cleaned];
    set({ protectedTerms: nextTerms, actionError: null });

    if (exam) {
      const res = await generateAccommodationsAction(
        exam,
        enabledRules,
        nextTerms,
        selectedAccommodations,
      );
      set({
        analysis: res.analysis,
        suggestions: res.suggestions,
        integrity: res.integrity,
      });
    }
  },

  removeProtectedTerm: async (term) => {
    const { protectedTerms, exam, enabledRules, selectedAccommodations } = get();
    const nextTerms = protectedTerms.filter((t) => t.toLowerCase() !== term.toLowerCase());
    set({ protectedTerms: nextTerms, actionError: null });

    if (exam) {
      const res = await generateAccommodationsAction(
        exam,
        enabledRules,
        nextTerms,
        selectedAccommodations,
      );
      set({
        analysis: res.analysis,
        suggestions: res.suggestions,
        integrity: res.integrity,
      });
    }
  },

  setSuggestionStatus: async (suggestionId, status) => {
    const { exam, suggestions, selectedAccommodations } = get();
    if (!exam) return;

    const res = await applyTeacherDecisionAction(
      exam,
      suggestions,
      suggestionId,
      status,
      selectedAccommodations,
    );

    set({
      suggestions: res.suggestions,
      integrity: res.integrity,
      actionError: null,
    });
  },

  setAllSuggestionsStatus: async (status) => {
    const { exam, suggestions, selectedAccommodations } = get();
    if (!exam) return;

    const res = await bulkTeacherDecisionAction(
      exam,
      suggestions,
      status,
      selectedAccommodations,
    );

    set({
      suggestions: res.suggestions,
      integrity: res.integrity,
      actionError: null,
    });
  },

  setTimeMultiplier: (timeMultiplier) => set({ timeMultiplier }),

  updatePresentation: (patch) =>
    set((state) => ({
      presentation: { ...state.presentation, ...patch },
    })),

  resetAll: () =>
    set({
      stage: 'upload',
      rawInput: '',
      exam: null,
      analysis: null,
      suggestions: [],
      integrity: null,
      actionError: null,
    }),
}));
