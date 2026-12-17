'use client';

import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, Eye, FileCheck2, KeyRound, Plus, Volume2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { TIME_MULTIPLIERS } from '@/lib/pacing';
import type { AccommodationKind, Exam, ExamAnalysis, TimeMultiplier } from '@/lib/types';

interface StageAnalyzeProps {
  exam: Exam;
  analysis: ExamAnalysis;
  selectedAccommodations: AccommodationKind[];
  protectedTerms: string[];
  timeMultiplier: TimeMultiplier;
  isProcessing: boolean;
  onToggleAccommodation: (kind: AccommodationKind) => Promise<void>;
  onAddProtectedTerm: (term: string) => Promise<void>;
  onRemoveProtectedTerm: (term: string) => Promise<void>;
  onChangeTimeMultiplier: (multiplier: TimeMultiplier) => void;
  onBack: () => void;
  onNext: () => Promise<void>;
}

const ACCOMMODATION_OPTIONS: {
  id: AccommodationKind;
  title: string;
  detail: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'read-aloud',
    title: 'Read-Aloud Audio (TTS)',
    detail: 'Browser Web Speech API playback reading instructions, prompts, and options verbatim.',
    icon: <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
  {
    id: 'large-print',
    title: 'Large Print Layout',
    detail: '19px–22px high-legibility serif typography with relaxed line spacing (presentation only).',
    icon: <Eye className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
  {
    id: 'high-contrast',
    title: 'High-Contrast Mode',
    detail: 'WCAG AAA contrast palettes (Amber-on-Charcoal, White-on-Black, Black-on-Cream).',
    icon: <Eye className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
  {
    id: 'simplified-instructions',
    title: 'Plain-Language Instructions',
    detail: 'Deterministic rules propose clearer instructions only. Requires explicit teacher approval.',
    icon: <FileCheck2 className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
  {
    id: 'extended-time',
    title: 'Extended-Time Pacing Guide',
    detail: 'Arithmetic time multiplier (1.25x, 1.5x, 2.0x) with checkpoint pacing milestones.',
    icon: <Clock className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
];

export function StageAnalyze({
  exam,
  analysis,
  selectedAccommodations,
  protectedTerms,
  timeMultiplier,
  isProcessing,
  onToggleAccommodation,
  onAddProtectedTerm,
  onRemoveProtectedTerm,
  onChangeTimeMultiplier,
  onBack,
  onNext,
}: StageAnalyzeProps) {
  const [newTerm, setNewTerm] = useState('');

  const handleAddTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerm.trim()) return;
    await onAddProtectedTerm(newTerm.trim());
    setNewTerm('');
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">2. Structural Analysis — {exam.title}</CardTitle>
              <CardDescription className="mt-1">
                Deterministic inspection of locked assessment items, numeric tokens, qualifying
                traps, and protected domain vocabulary.
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono">
              Base Duration: {exam.durationMinutes} min
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <div className="rounded-md border border-border bg-muted/50 p-3">
              <dt className="text-[11px] text-muted-foreground">Questions</dt>
              <dd className="mt-1 font-mono text-lg font-semibold">{analysis.questionCount}</dd>
            </div>
            <div className="rounded-md border border-border bg-muted/50 p-3">
              <dt className="text-[11px] text-muted-foreground">Instruction Blocks</dt>
              <dd className="mt-1 font-mono text-lg font-semibold">
                {analysis.instructionBlockCount}
              </dd>
            </div>
            <div className="rounded-md border border-border bg-muted/50 p-3">
              <dt className="text-[11px] text-muted-foreground">Answer Options</dt>
              <dd className="mt-1 font-mono text-lg font-semibold">{analysis.optionCount}</dd>
            </div>
            <div className="rounded-md border border-border bg-muted/50 p-3">
              <dt className="text-[11px] text-muted-foreground">Numbers Locked</dt>
              <dd className="mt-1 font-mono text-lg font-semibold">{analysis.numericTokenCount}</dd>
            </div>
            <div className="rounded-md border border-border bg-muted/50 p-3">
              <dt className="text-[11px] text-muted-foreground">Negation Traps</dt>
              <dd className="mt-1 font-mono text-lg font-semibold">{analysis.negationTrapCount}</dd>
            </div>
            <div className="rounded-md border border-border bg-muted/50 p-3">
              <dt className="text-[11px] text-muted-foreground">Key Terms</dt>
              <dd className="mt-1 font-mono text-lg font-semibold">
                {analysis.protectedTermHits.length}
              </dd>
            </div>
            <div className="rounded-md border border-border bg-muted/50 p-3">
              <dt className="text-[11px] text-muted-foreground">Filler Phrases</dt>
              <dd className="mt-1 font-mono text-lg font-semibold">{analysis.fillerPhraseHits}</dd>
            </div>
            <div className="rounded-md border border-border bg-muted/50 p-3">
              <dt className="text-[11px] text-muted-foreground">Read-Aloud Est.</dt>
              <dd className="mt-1 font-mono text-lg font-semibold">
                ~{analysis.estimatedReadAloudMinutes}m
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Select Accommodation Formats</CardTitle>
            <CardDescription>
              Choose the accessible formats to generate for this examination.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {ACCOMMODATION_OPTIONS.map((opt) => {
              const checked = selectedAccommodations.includes(opt.id);
              return (
                <div
                  key={opt.id}
                  className={`flex items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                    checked
                      ? 'border-primary/50 bg-blue-50/40 dark:border-blue-500/60 dark:bg-blue-950/35'
                      : 'border-border bg-background'
                  }`}
                >
                  <Checkbox
                    id={`acc-${opt.id}`}
                    checked={checked}
                    onCheckedChange={() => onToggleAccommodation(opt.id)}
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <label
                      htmlFor={`acc-${opt.id}`}
                      className="flex cursor-pointer items-center gap-2 text-sm font-medium"
                    >
                      {opt.icon}
                      <span>{opt.title}</span>
                    </label>
                    <p className="mt-0.5 text-xs text-muted-foreground">{opt.detail}</p>

                    {opt.id === 'extended-time' && checked && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-foreground">Multiplier:</span>
                        {TIME_MULTIPLIERS.map((m) => (
                          <button
                            key={m.value}
                            type="button"
                            onClick={() => onChangeTimeMultiplier(m.value)}
                            className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                              timeMultiplier === m.value
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card hover:bg-muted'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
              Protected Key Course Terms
            </CardTitle>
            <CardDescription>
              Domain vocabulary locked against rewriting and underlined as Key Course Terms in the
              accessible output.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddTerm} className="flex gap-2">
              <label htmlFor="add-protected-term" className="sr-only">
                Add protected course term
              </label>
              <input
                id="add-protected-term"
                type="text"
                value={newTerm}
                onChange={(e) => setNewTerm(e.target.value)}
                placeholder="Add term (e.g. denominator, amendment)"
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-xs"
              />
              <Button type="submit" size="sm" variant="outline">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </Button>
            </form>

            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Matched in current exam ({analysis.protectedTermHits.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {analysis.protectedTermHits.length > 0 ? (
                  analysis.protectedTermHits.map((term) => (
                    <Badge key={term} variant="success">
                      <u>{term}</u>
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">No protected terms matched yet.</span>
                )}
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Configurable Protected Dictionary ({protectedTerms.length}):
              </p>
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {protectedTerms.map((term) => (
                  <span
                    key={term}
                    className="inline-flex items-center gap-1 rounded border border-border bg-muted px-2 py-0.5 text-xs"
                  >
                    {term}
                    <button
                      type="button"
                      onClick={() => onRemoveProtectedTerm(term)}
                      aria-label={`Remove ${term} from protected terms`}
                      className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <Button type="button" variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Source
        </Button>
        <Button
          type="button"
          disabled={isProcessing || selectedAccommodations.length === 0}
          onClick={onNext}
        >
          Generate &amp; Inspect Diffs
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
