'use client';

import React from 'react';
import { Check, Lock, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { IntegrityReport, WorkflowStage } from '@/lib/types';

const STAGES: { id: WorkflowStage; stepNumber: number; label: string }[] = [
  { id: 'upload', stepNumber: 1, label: 'Upload / Paste' },
  { id: 'analyze', stepNumber: 2, label: 'Analyze' },
  { id: 'generate', stepNumber: 3, label: 'Generate' },
  { id: 'review', stepNumber: 4, label: 'Review' },
  { id: 'approve', stepNumber: 5, label: 'Approve' },
  { id: 'export', stepNumber: 6, label: 'Export' },
];

interface WorkflowStepperProps {
  currentStage: WorkflowStage;
  hasExam: boolean;
  integrity: IntegrityReport | null;
  onSelectStage: (stage: WorkflowStage) => void;
}

export function WorkflowStepper({
  currentStage,
  hasExam,
  integrity,
  onSelectStage,
}: WorkflowStepperProps) {
  const currentIndex = STAGES.findIndex((s) => s.id === currentStage);

  return (
    <section
      aria-label="Workflow Stages and Integrity Status"
      className="no-print border-b border-border bg-card"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Exam preparation stages" className="overflow-x-auto">
          <ol className="flex min-w-max items-center gap-1.5">
            {STAGES.map((stage, idx) => {
              const isCurrent = stage.id === currentStage;
              const isCompleted = hasExam && idx < currentIndex;
              const isDisabled = !hasExam && stage.id !== 'upload';

              return (
                <li key={stage.id} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => onSelectStage(stage.id)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45',
                      isCurrent
                        ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                        : isCompleted
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:bg-emerald-900'
                          : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold',
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : isCompleted
                            ? 'bg-emerald-700 text-white'
                            : 'bg-muted text-foreground',
                      )}
                    >
                      {isCompleted ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : stage.stepNumber}
                    </span>
                    <span>{stage.label}</span>
                  </button>
                  {idx < STAGES.length - 1 && (
                    <span className="text-xs text-muted-foreground" aria-hidden="true">
                      →
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {integrity && (
          <div className="flex items-center gap-2 text-xs">
            {integrity.unapprovedChanges === 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {integrity.questionsMatched}/{integrity.questionsTotal} Verbatim · Ready to Export
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 font-medium text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Approval Gate: {integrity.unapprovedChanges} pending
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
