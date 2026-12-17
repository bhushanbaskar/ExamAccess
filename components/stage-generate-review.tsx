'use client';

import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AccessiblePreview } from '@/components/accessible-preview';
import { IntegrityPanel } from '@/components/integrity-panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TIME_MULTIPLIERS } from '@/lib/pacing';
import { SIMPLIFICATION_RULES } from '@/lib/simplifier';
import type {
  AccommodationKind,
  Exam,
  InstructionSuggestion,
  IntegrityReport,
  PresentationSettings,
  SimplificationRuleId,
  TimeMultiplier,
  WorkflowStage,
} from '@/lib/types';

interface StageGenerateReviewProps {
  stage: WorkflowStage;
  exam: Exam;
  suggestions: InstructionSuggestion[];
  integrity: IntegrityReport;
  selectedAccommodations: AccommodationKind[];
  enabledRules: SimplificationRuleId[];
  protectedTerms: string[];
  timeMultiplier: TimeMultiplier;
  presentation: PresentationSettings;
  onSelectStage: (stage: WorkflowStage) => void;
  onToggleRule: (ruleId: SimplificationRuleId) => Promise<void>;
  onToggleAccommodation: (kind: AccommodationKind) => Promise<void>;
  onSetSuggestionStatus: (id: string, status: 'pending' | 'approved' | 'rejected') => Promise<void>;
  onSetAllSuggestionsStatus: (status: 'pending' | 'approved' | 'rejected') => Promise<void>;
  onChangeTimeMultiplier: (multiplier: TimeMultiplier) => void;
  onUpdatePresentation: (patch: Partial<PresentationSettings>) => void;
}

interface DiffToken {
  type: 'equal' | 'removed' | 'added';
  value: string;
}

/**
 * Simple deterministic LCS word diff for instruction review.
 */
function computeWordDiff(original: string, suggested: string): DiffToken[] {
  const a = original.split(/(\s+)/).filter((t) => t.length > 0);
  const b = suggested.split(/(\s+)/).filter((t) => t.length > 0);

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i]![j] = (dp[i + 1]?.[j + 1] ?? 0) + 1;
      } else {
        dp[i]![j] = Math.max(dp[i + 1]?.[j] ?? 0, dp[i]?.[j + 1] ?? 0);
      }
    }
  }

  const tokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      tokens.push({ type: 'equal', value: a[i]! });
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      tokens.push({ type: 'removed', value: a[i]! });
      i += 1;
    } else {
      tokens.push({ type: 'added', value: b[j]! });
      j += 1;
    }
  }
  while (i < m) {
    tokens.push({ type: 'removed', value: a[i]! });
    i += 1;
  }
  while (j < n) {
    tokens.push({ type: 'added', value: b[j]! });
    j += 1;
  }
  return tokens;
}

function SuggestionDiffCard({
  suggestion,
  onApprove,
  onReject,
  onReset,
}: {
  suggestion: InstructionSuggestion;
  onApprove: () => Promise<void>;
  onReject: () => Promise<void>;
  onReset: () => Promise<void>;
}) {
  const diffTokens = useMemo(
    () => computeWordDiff(suggestion.original, suggestion.suggestion),
    [suggestion.original, suggestion.suggestion],
  );

  return (
    <Card className="border-border">
      <CardHeader className="border-b border-border pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle as="h3" className="text-sm">
              {suggestion.targetLabel ?? suggestion.id}
            </CardTitle>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {suggestion.ruleIds.map((ruleId) => (
                <Badge key={ruleId} variant="secondary" className="font-mono text-[10px]">
                  {ruleId}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {suggestion.status === 'pending' && (
              <Badge variant="warning">Pending Teacher Decision</Badge>
            )}
            {suggestion.status === 'approved' && (
              <Badge variant="success">Approved for Export</Badge>
            )}
            {suggestion.status === 'rejected' && (
              <Badge variant="destructive">Rejected (Original Kept)</Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <Tabs defaultValue="side-by-side">
          <TabsList>
            <TabsTrigger value="side-by-side">Side-by-Side</TabsTrigger>
            <TabsTrigger value="inline-diff">Inline Word Diff</TabsTrigger>
            <TabsTrigger value="rule-trace">Rule Trace</TabsTrigger>
          </TabsList>

          <TabsContent value="side-by-side" className="grid gap-3 md:grid-cols-2">
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase text-muted-foreground">
                Original Instruction
              </div>
              <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-foreground">
                {suggestion.original}
              </p>
            </div>
            <div className="rounded-md border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-800 dark:bg-blue-950/40">
              <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase text-blue-900 dark:text-blue-200">
                Proposed Plain-Language Revision
              </div>
              <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-foreground">
                {suggestion.suggestion}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="inline-diff">
            <div className="rounded-md border border-border bg-muted/30 p-3.5 font-mono text-xs leading-relaxed">
              {diffTokens.map((tok, idx) => {
                if (tok.type === 'removed') {
                  return (
                    <del
                      key={idx}
                      className="rounded bg-red-100 px-0.5 text-red-900 line-through dark:bg-red-950 dark:text-red-200"
                    >
                      {tok.value}
                    </del>
                  );
                }
                if (tok.type === 'added') {
                  return (
                    <ins
                      key={idx}
                      className="rounded bg-emerald-100 px-0.5 font-semibold text-emerald-950 no-underline dark:bg-emerald-950 dark:text-emerald-100"
                    >
                      {tok.value}
                    </ins>
                  );
                }
                return <span key={idx}>{tok.value}</span>;
              })}
            </div>
          </TabsContent>

          <TabsContent value="rule-trace">
            {suggestion.ruleTraces && suggestion.ruleTraces.length > 0 ? (
              <ul className="space-y-2 text-xs">
                {suggestion.ruleTraces.map((trace) => (
                  <li
                    key={trace.ruleId}
                    className="rounded border border-border bg-muted/40 px-3 py-2"
                  >
                    <div className="flex items-center justify-between font-medium">
                      <span className="font-mono">{trace.ruleId}</span>
                      <span className="text-muted-foreground">{trace.matchCount} match(es)</span>
                    </div>
                    <p className="mt-1 text-muted-foreground">{trace.details.join(' · ')}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">No rule transforms triggered.</p>
            )}
          </TabsContent>
        </Tabs>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
          {suggestion.status !== 'pending' && (
            <Button type="button" size="sm" variant="ghost" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset to Pending
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant={suggestion.status === 'rejected' ? 'destructive' : 'outline'}
            onClick={onReject}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Keep Original
          </Button>
          <Button
            type="button"
            size="sm"
            variant={suggestion.status === 'approved' ? 'success' : 'default'}
            onClick={onApprove}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Approve Revision
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function StageGenerateReview({
  stage,
  exam,
  suggestions,
  integrity,
  selectedAccommodations,
  enabledRules,
  protectedTerms,
  timeMultiplier,
  presentation,
  onSelectStage,
  onToggleRule,
  onToggleAccommodation,
  onSetSuggestionStatus,
  onSetAllSuggestionsStatus,
  onChangeTimeMultiplier,
  onUpdatePresentation,
}: StageGenerateReviewProps) {
  const simplificationSelected = selectedAccommodations.includes('simplified-instructions');
  const pendingCount = suggestions.filter((s) => s.status === 'pending').length;

  return (
    <div className="space-y-6">
      <IntegrityPanel report={integrity} />

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Workbench: Rules, Presentation Controls, and Teacher Diff Approval */}
        <div className="space-y-5 xl:col-span-6">
          <Card>
            <CardHeader className="border-b border-border pb-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
                    Accommodation &amp; Rule Controls
                  </CardTitle>
                  <CardDescription>
                    Inspect and toggle deterministic rules or visual presentation settings.
                  </CardDescription>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={stage === 'generate' ? 'default' : 'outline'}
                    onClick={() => onSelectStage('generate')}
                  >
                    Generate
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={stage === 'review' ? 'default' : 'outline'}
                    onClick={() => onSelectStage('review')}
                  >
                    Review
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={stage === 'approve' ? 'default' : 'outline'}
                    onClick={() => onSelectStage('approve')}
                  >
                    Approve
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Active Formats
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['read-aloud', 'Read-Aloud'],
                      ['large-print', 'Large Print'],
                      ['high-contrast', 'High Contrast'],
                      ['simplified-instructions', 'Plain Instructions'],
                      ['extended-time', 'Extended Time'],
                    ] as [AccommodationKind, string][]
                  ).map(([id, label]) => {
                    const active = selectedAccommodations.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onToggleAccommodation(id)}
                        aria-pressed={active}
                        className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background text-foreground hover:bg-muted'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                {selectedAccommodations.includes('large-print') && (
                  <div>
                    <label htmlFor="font-scale" className="mb-1 block text-xs font-medium">
                      Large Print Font Size
                    </label>
                    <select
                      id="font-scale"
                      value={presentation.fontScale}
                      onChange={(e) =>
                        onUpdatePresentation({
                          fontScale: e.target.value as PresentationSettings['fontScale'],
                        })
                      }
                      className="h-8 w-full rounded border border-border bg-background px-2 text-xs"
                    >
                      <option value="large">Large (19px serif)</option>
                      <option value="extra-large">Extra-Large (22px serif)</option>
                    </select>
                  </div>
                )}

                {selectedAccommodations.includes('high-contrast') && (
                  <div>
                    <label htmlFor="contrast-palette" className="mb-1 block text-xs font-medium">
                      High-Contrast Palette
                    </label>
                    <select
                      id="contrast-palette"
                      value={presentation.highContrastPalette}
                      onChange={(e) =>
                        onUpdatePresentation({
                          highContrastPalette: e.target
                            .value as PresentationSettings['highContrastPalette'],
                        })
                      }
                      className="h-8 w-full rounded border border-border bg-background px-2 text-xs"
                    >
                      <option value="amber-on-charcoal">Amber on Charcoal (AAA)</option>
                      <option value="white-on-black">White on Black (AAA)</option>
                      <option value="black-on-cream">Black on Cream (AAA)</option>
                    </select>
                  </div>
                )}

                {selectedAccommodations.includes('extended-time') && (
                  <div>
                    <label htmlFor="time-multiplier" className="mb-1 block text-xs font-medium">
                      Extended-Time Multiplier
                    </label>
                    <select
                      id="time-multiplier"
                      value={timeMultiplier}
                      onChange={(e) =>
                        onChangeTimeMultiplier(Number(e.target.value) as TimeMultiplier)
                      }
                      className="h-8 w-full rounded border border-border bg-background px-2 text-xs"
                    >
                      {TIME_MULTIPLIERS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="line-spacing" className="mb-1 block text-xs font-medium">
                    Line Spacing
                  </label>
                  <select
                    id="line-spacing"
                    value={presentation.lineSpacing}
                    onChange={(e) =>
                      onUpdatePresentation({
                        lineSpacing: e.target.value as PresentationSettings['lineSpacing'],
                      })
                    }
                    className="h-8 w-full rounded border border-border bg-background px-2 text-xs"
                  >
                    <option value="relaxed">Relaxed (1.65)</option>
                    <option value="loose">Loose (1.85)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-xs">
                <label className="flex cursor-pointer items-center gap-2">
                  <Switch
                    checked={presentation.showKeyTermUnderlines}
                    onCheckedChange={(checked) =>
                      onUpdatePresentation({ showKeyTermUnderlines: checked })
                    }
                  />
                  <span>Underline Key Course Terms</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <Switch
                    checked={presentation.showNegationEmphasis}
                    onCheckedChange={(checked) =>
                      onUpdatePresentation({ showNegationEmphasis: checked })
                    }
                  />
                  <span>Emphasize Negation Traps</span>
                </label>
              </div>
            </CardContent>
          </Card>

          {simplificationSelected && (
            <Card>
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="text-base">
                  Deterministic Plain-Language Rules (Inspectable &amp; Reversible)
                </CardTitle>
                <CardDescription>
                  Rules operate solely on instructions and directives. Toggle any rule to recompute
                  diffs immediately.
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-border pt-2">
                {SIMPLIFICATION_RULES.map((rule) => {
                  const enabled = enabledRules.includes(rule.id);
                  return (
                    <div key={rule.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold">{rule.name}</span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {rule.id}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{rule.description}</p>
                      </div>
                      <Switch
                        checked={enabled}
                        onCheckedChange={() => onToggleRule(rule.id)}
                        aria-label={`Toggle rule ${rule.name}`}
                      />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Teacher Approval Queue */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">
                  4–5. Instruction Diff Review &amp; Teacher Approval
                </h2>
                <p className="text-xs text-muted-foreground">
                  Unapproved suggestions remain visible here and never enter the exported version.
                </p>
              </div>
              {simplificationSelected && suggestions.length > 0 && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onSetAllSuggestionsStatus('pending')}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset All
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="success"
                    disabled={pendingCount === 0}
                    onClick={() => onSetAllSuggestionsStatus('approved')}
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve All ({pendingCount})
                  </Button>
                </div>
              )}
            </div>

            {!simplificationSelected ? (
              <Card>
                <CardContent className="pt-5 text-xs text-muted-foreground">
                  Plain-language instruction simplification is currently turned off. Original
                  instructions are preserved verbatim.
                </CardContent>
              </Card>
            ) : suggestions.length === 0 ? (
              <Card>
                <CardContent className="pt-5 text-xs text-muted-foreground">
                  No instruction blocks matched active simplification rules.
                </CardContent>
              </Card>
            ) : (
              suggestions.map((suggestion) => (
                <SuggestionDiffCard
                  key={suggestion.id}
                  suggestion={suggestion}
                  onApprove={() => onSetSuggestionStatus(suggestion.id, 'approved')}
                  onReject={() => onSetSuggestionStatus(suggestion.id, 'rejected')}
                  onReset={() => onSetSuggestionStatus(suggestion.id, 'pending')}
                />
              ))
            )}
          </div>
        </div>

        {/* Right Pane: Live Student-Facing Accessible Preview */}
        <div className="space-y-4 xl:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Live Student Accessible Preview</h2>
              <p className="text-xs text-muted-foreground">
                Reflects only teacher-approved instruction changes and verbatim assessment items.
              </p>
            </div>
          </div>

          <AccessiblePreview
            originalExam={exam}
            suggestions={suggestions}
            selectedAccommodations={selectedAccommodations}
            timeMultiplier={timeMultiplier}
            presentation={presentation}
            protectedTerms={protectedTerms}
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={() => onSelectStage('analyze')}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Analyze
        </Button>
        <Button type="button" onClick={() => onSelectStage('export')}>
          Continue to Export
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
