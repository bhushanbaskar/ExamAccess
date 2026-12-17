'use client';

import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { FileCheck2, RotateCcw } from 'lucide-react';
import { StageAnalyze } from '@/components/stage-analyze';
import { StageExport } from '@/components/stage-export';
import { StageGenerateReview } from '@/components/stage-generate-review';
import { StageUpload } from '@/components/stage-upload';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { WorkflowStepper } from '@/components/workflow-stepper';
import { SAMPLE_OPENSTAX_ATTRIBUTION } from '@/lib/sample-exam';
import { useExamAccessStore } from '@/lib/store';

export function ExamAccessWorkbench() {
  const {
    stage,
    rawInput,
    exam,
    analysis,
    selectedAccommodations,
    enabledRules,
    protectedTerms,
    suggestions,
    integrity,
    timeMultiplier,
    presentation,
    isProcessing,
    actionError,
    setStage,
    setRawInput,
    loadSampleExam,
    analyzeRawInput,
    generateOutputs,
    toggleAccommodation,
    toggleRule,
    addProtectedTerm,
    removeProtectedTerm,
    setSuggestionStatus,
    setAllSuggestionsStatus,
    setTimeMultiplier,
    updatePresentation,
    resetAll,
  } = useExamAccessStore();

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col">
        <header className="no-print border-b border-border bg-card">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">ExamAccess</h1>
                <p className="text-xs text-muted-foreground">
                  One examination. Multiple accessible ways to take it. The same learning objectives.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              {exam && (
                <Button type="button" variant="outline" size="sm" onClick={resetAll}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  New Exam
                </Button>
              )}
            </div>
          </div>
        </header>

        <WorkflowStepper
          currentStage={stage}
          hasExam={Boolean(exam)}
          integrity={integrity}
          onSelectStage={setStage}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={stage}
              initial={{ opacity: 1, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0.9, y: -2 }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
            >
              {stage === 'upload' && (
                <StageUpload
                  rawInput={rawInput}
                  isProcessing={isProcessing}
                  actionError={actionError}
                  onChangeRawInput={setRawInput}
                  onLoadSample={loadSampleExam}
                  onAnalyze={analyzeRawInput}
                />
              )}

              {stage === 'analyze' && exam && analysis && (
                <StageAnalyze
                  exam={exam}
                  analysis={analysis}
                  selectedAccommodations={selectedAccommodations}
                  protectedTerms={protectedTerms}
                  timeMultiplier={timeMultiplier}
                  isProcessing={isProcessing}
                  onToggleAccommodation={toggleAccommodation}
                  onAddProtectedTerm={addProtectedTerm}
                  onRemoveProtectedTerm={removeProtectedTerm}
                  onChangeTimeMultiplier={setTimeMultiplier}
                  onBack={() => setStage('upload')}
                  onNext={() => generateOutputs('generate')}
                />
              )}

              {(stage === 'generate' || stage === 'review' || stage === 'approve') &&
                exam &&
                integrity && (
                  <StageGenerateReview
                    stage={stage}
                    exam={exam}
                    suggestions={suggestions}
                    integrity={integrity}
                    selectedAccommodations={selectedAccommodations}
                    enabledRules={enabledRules}
                    protectedTerms={protectedTerms}
                    timeMultiplier={timeMultiplier}
                    presentation={presentation}
                    onSelectStage={setStage}
                    onToggleRule={toggleRule}
                    onToggleAccommodation={toggleAccommodation}
                    onSetSuggestionStatus={setSuggestionStatus}
                    onSetAllSuggestionsStatus={setAllSuggestionsStatus}
                    onChangeTimeMultiplier={setTimeMultiplier}
                    onUpdatePresentation={updatePresentation}
                  />
                )}

              {stage === 'export' && exam && integrity && (
                <StageExport
                  exam={exam}
                  suggestions={suggestions}
                  integrity={integrity}
                  selectedAccommodations={selectedAccommodations}
                  timeMultiplier={timeMultiplier}
                  presentation={presentation}
                  protectedTerms={protectedTerms}
                  onBackToReview={() => setStage('review')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="no-print border-t border-border bg-card">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-muted-foreground sm:px-6">
            <span>
              ExamAccess · Teacher Approval Authority · Zero-Key Offline Accommodation Workbench
            </span>
            <span>{SAMPLE_OPENSTAX_ATTRIBUTION}</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
