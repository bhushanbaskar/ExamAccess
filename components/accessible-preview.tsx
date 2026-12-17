'use client';

import React, { useMemo, useState } from 'react';
import { Clock, KeyRound } from 'lucide-react';
import { ReadAloudPlayer } from '@/components/read-aloud-player';
import { Badge } from '@/components/ui/badge';
import { buildApprovedExamSnapshot } from '@/lib/export';
import { calculatePacingGuide } from '@/lib/pacing';
import { NEGATION_TRAP_REGEX } from '@/lib/simplifier';
import type {
  AccommodationKind,
  Exam,
  InstructionSuggestion,
  PresentationSettings,
  TimeMultiplier,
} from '@/lib/types';

interface AccessiblePreviewProps {
  originalExam: Exam;
  suggestions: InstructionSuggestion[];
  selectedAccommodations: AccommodationKind[];
  timeMultiplier: TimeMultiplier;
  presentation: PresentationSettings;
  protectedTerms: string[];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderFormattedLine(
  line: string,
  protectedTerms: string[],
  showKeyTermUnderlines: boolean,
  showNegationEmphasis: boolean,
): React.ReactNode[] {
  const sortedTerms = [...new Set(protectedTerms.map((t) => t.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );

  // Split by **BOLD** segments first
  const boldSegments = line.split(/(\*\*[^*]+\*\*)/g);
  const nodes: React.ReactNode[] = [];

  boldSegments.forEach((seg, segIdx) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      nodes.push(
        <strong key={`b-${segIdx}`} className="font-bold underline decoration-2 underline-offset-2">
          {seg.slice(2, -2)}
        </strong>,
      );
      return;
    }

    // Highlight negation traps + protected terms cleanly
    const tokenMatchers: string[] = [];
    if (showNegationEmphasis) {
      tokenMatchers.push('\\b(?:NOT|EXCEPT|LEAST|NEVER|ONLY)\\b');
    }
    if (showKeyTermUnderlines && sortedTerms.length > 0) {
      tokenMatchers.push(`\\b(?:${sortedTerms.map(escapeRegex).join('|')})\\b`);
    }

    if (tokenMatchers.length === 0) {
      nodes.push(<React.Fragment key={`t-${segIdx}`}>{seg}</React.Fragment>);
      return;
    }

    const combinedRegex = new RegExp(`(${tokenMatchers.join('|')})`, 'gi');
    const parts = seg.split(combinedRegex);

    parts.forEach((part, partIdx) => {
      if (!part) return;
      NEGATION_TRAP_REGEX.lastIndex = 0;
      const isNegation = showNegationEmphasis && NEGATION_TRAP_REGEX.test(part);
      NEGATION_TRAP_REGEX.lastIndex = 0;

      const isProtected =
        showKeyTermUnderlines &&
        sortedTerms.some((t) => t.toLowerCase() === part.toLowerCase());

      if (isNegation) {
        nodes.push(
          <strong
            key={`n-${segIdx}-${partIdx}`}
            className="font-bold uppercase tracking-wide underline decoration-2 underline-offset-2"
          >
            {part}
          </strong>,
        );
      } else if (isProtected) {
        nodes.push(
          <u
            key={`k-${segIdx}-${partIdx}`}
            title="Key Course Term (protected)"
            className="decoration-2 underline-offset-4"
          >
            {part}
          </u>,
        );
      } else {
        nodes.push(<React.Fragment key={`p-${segIdx}-${partIdx}`}>{part}</React.Fragment>);
      }
    });
  });

  return nodes;
}

function RichExamText({
  text,
  protectedTerms,
  showKeyTermUnderlines,
  showNegationEmphasis,
}: {
  text: string;
  protectedTerms: string[];
  showKeyTermUnderlines: boolean;
  showNegationEmphasis: boolean;
}) {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keyPrefix: number) => {
    if (bulletBuffer.length === 0) return;
    elements.push(
      <ul key={`ul-${keyPrefix}`} className="my-2 list-disc space-y-1 pl-6">
        {bulletBuffer.map((item, idx) => (
          <li key={idx}>
            {renderFormattedLine(item, protectedTerms, showKeyTermUnderlines, showNegationEmphasis)}
          </li>
        ))}
      </ul>,
    );
    bulletBuffer = [];
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushBullets(idx);
      return;
    }
    if (trimmed.startsWith('- ')) {
      bulletBuffer.push(trimmed.slice(2));
      return;
    }
    flushBullets(idx);
    elements.push(
      <p key={`p-${idx}`} className="mb-2 last:mb-0">
        {renderFormattedLine(trimmed, protectedTerms, showKeyTermUnderlines, showNegationEmphasis)}
      </p>,
    );
  });
  flushBullets(lines.length);

  return <>{elements}</>;
}

export function AccessiblePreview({
  originalExam,
  suggestions,
  selectedAccommodations,
  timeMultiplier,
  presentation,
  protectedTerms,
}: AccessiblePreviewProps) {
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);

  const approvedExam = useMemo(
    () => buildApprovedExamSnapshot(originalExam, suggestions, selectedAccommodations),
    [originalExam, suggestions, selectedAccommodations],
  );

  const assessmentQuestions = useMemo(
    () => approvedExam.questions.filter((q) => !q.isInstruction),
    [approvedExam],
  );

  const allProtected = useMemo(
    () => [
      ...new Set([
        ...protectedTerms,
        ...approvedExam.questions.flatMap((q) => q.protectedTerms ?? []),
      ]),
    ],
    [protectedTerms, approvedExam],
  );

  const useReadAloud = selectedAccommodations.includes('read-aloud');
  const useLargePrint = selectedAccommodations.includes('large-print');
  const useHighContrast = selectedAccommodations.includes('high-contrast');
  const useExtendedTime = selectedAccommodations.includes('extended-time');

  const pacing = useExtendedTime
    ? calculatePacingGuide(
        approvedExam.durationMinutes,
        assessmentQuestions.length,
        timeMultiplier,
      )
    : null;

  const surfaceClasses = useHighContrast
    ? presentation.highContrastPalette === 'amber-on-charcoal'
      ? 'bg-[#09090B] text-[#FDE68A] border-[#FBBF24]'
      : presentation.highContrastPalette === 'white-on-black'
        ? 'bg-black text-white border-white'
        : 'bg-[#FFFDF5] text-black border-black'
    : 'bg-white text-slate-900 border-border';

  const cardSurfaceClasses = useHighContrast
    ? presentation.highContrastPalette === 'amber-on-charcoal'
      ? 'bg-[#18181B] border-[#FBBF24]'
      : presentation.highContrastPalette === 'white-on-black'
        ? 'bg-[#111111] border-white'
        : 'bg-[#F5F0DC] border-black'
    : 'bg-slate-50/70 border-slate-300';

  const textSizeClass = useLargePrint
    ? presentation.fontScale === 'extra-large'
      ? 'text-[22px]'
      : 'text-[19px]'
    : 'text-base';

  const leadingClass = presentation.lineSpacing === 'loose' ? 'leading-[1.85]' : 'leading-[1.65]';

  const topSuggestion = suggestions.find((s) => s.id === 'inst-top-level');
  const topSimplifiedActive =
    selectedAccommodations.includes('simplified-instructions') &&
    topSuggestion?.status === 'approved';

  return (
    <div className="space-y-4">
      {useReadAloud && (
        <ReadAloudPlayer
          exam={approvedExam}
          activeSegmentId={activeSegmentId}
          onActiveSegmentChange={setActiveSegmentId}
        />
      )}

      <div
        className={`rounded-xl border-2 p-6 shadow-sm transition-colors ${surfaceClasses}`}
        aria-label="Accessible Student Exam Preview"
      >
        <div className={`font-serif ${textSizeClass} ${leadingClass}`}>
          <header className="mb-5 border-b-2 border-current/25 pb-4">
            <div className="mb-2 flex flex-wrap items-center gap-2 font-sans text-xs">
              <Badge variant={useHighContrast ? 'outline' : 'secondary'}>
                Student Edition Preview
              </Badge>
              {useLargePrint && (
                <Badge variant="outline">
                  Large Print ({presentation.fontScale === 'extra-large' ? '22px' : '19px'})
                </Badge>
              )}
              {useHighContrast && <Badge variant="outline">High Contrast</Badge>}
              {useExtendedTime && pacing && (
                <Badge variant="outline">
                  Extended Time: {pacing.extendedMinutes} min ({pacing.multiplier}x)
                </Badge>
              )}
            </div>
            <h2 className="text-[1.45em] font-bold leading-tight">{approvedExam.title}</h2>
            <p className="mt-1 font-sans text-[0.78em] opacity-85">
              Time Allowed:{' '}
              {pacing
                ? `${pacing.extendedMinutes} minutes (${pacing.multiplier}x of ${pacing.baseMinutes} min standard)`
                : `${approvedExam.durationMinutes} minutes`}{' '}
              · Questions: {assessmentQuestions.length}
            </p>
          </header>

          {approvedExam.instructions.trim() && (
            <section
              className={`mb-5 rounded-lg border-2 p-4 ${cardSurfaceClasses} ${
                activeSegmentId === 'instructions' ? 'ring-2 ring-blue-500 ring-offset-2' : ''
              }`}
              aria-label="Exam Instructions"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-sans text-xs font-bold uppercase tracking-wider">
                <span>Exam Instructions</span>
                {selectedAccommodations.includes('simplified-instructions') &&
                  topSuggestion && (
                    <span className="rounded border border-current/30 px-2 py-0.5 text-[11px] font-semibold normal-case tracking-normal">
                      {topSimplifiedActive
                        ? 'Teacher-Approved Revision'
                        : 'Original (Pending Teacher Approval)'}
                    </span>
                  )}
              </div>
              <RichExamText
                text={approvedExam.instructions}
                protectedTerms={allProtected}
                showKeyTermUnderlines={presentation.showKeyTermUnderlines}
                showNegationEmphasis={presentation.showNegationEmphasis}
              />
            </section>
          )}

          {pacing && (
            <section
              className={`mb-5 rounded-lg border-2 p-4 ${cardSurfaceClasses}`}
              aria-label="Extended-Time Pacing Guide"
            >
              <div className="mb-2 flex items-center gap-2 font-sans text-xs font-bold uppercase tracking-wider">
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>
                  Pacing Guide ({pacing.multiplier}x — {pacing.extendedMinutes} min total, ~
                  {pacing.minutesPerQuestion} min/question)
                </span>
              </div>
              <div className="overflow-x-auto font-sans text-[0.78em]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-current/25">
                      <th className="py-1.5 pr-3 font-semibold">Checkpoint</th>
                      <th className="py-1.5 pr-3 font-semibold">Target Elapsed</th>
                      <th className="py-1.5 font-semibold">Window</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pacing.checkpoints.map((cp) => (
                      <tr key={cp.afterQuestionNumber} className="border-b border-current/15">
                        <td className="py-1.5 pr-3">{cp.label}</td>
                        <td className="py-1.5 pr-3 font-mono">{cp.targetElapsedMinutes} min</td>
                        <td className="py-1.5 font-mono">{cp.recommendedWindowMinutes} min</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <div className="space-y-4">
            {approvedExam.questions.map((q) => {
              if (q.isInstruction) {
                const blockSuggestion = suggestions.find((s) => s.id === `inst-${q.id}`);
                const blockApproved =
                  selectedAccommodations.includes('simplified-instructions') &&
                  blockSuggestion?.status === 'approved';
                return (
                  <aside
                    key={q.id}
                    className={`rounded-lg border-2 p-4 ${cardSurfaceClasses} ${
                      activeSegmentId === q.id ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                    }`}
                    aria-label="Section Instructions"
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-sans text-xs font-bold uppercase tracking-wider">
                      <span>Section Instructions</span>
                      {selectedAccommodations.includes('simplified-instructions') &&
                        blockSuggestion && (
                          <span className="rounded border border-current/30 px-2 py-0.5 text-[11px] font-semibold normal-case tracking-normal">
                            {blockApproved
                              ? 'Teacher-Approved Revision'
                              : 'Original (Pending Teacher Approval)'}
                          </span>
                        )}
                    </div>
                    <RichExamText
                      text={q.prompt}
                      protectedTerms={allProtected}
                      showKeyTermUnderlines={presentation.showKeyTermUnderlines}
                      showNegationEmphasis={presentation.showNegationEmphasis}
                    />
                  </aside>
                );
              }

              return (
                <article
                  key={q.id}
                  className={`rounded-lg border-2 p-5 ${cardSurfaceClasses} ${
                    activeSegmentId === q.id ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2 font-sans">
                    <h3 className="text-[0.82em] font-bold uppercase tracking-wider">
                      Question {q.number}
                    </h3>
                    {q.protectedTerms && q.protectedTerms.length > 0 && presentation.showKeyTermUnderlines && (
                      <span className="inline-flex items-center gap-1 text-[11px] opacity-80">
                        <KeyRound className="h-3 w-3" aria-hidden="true" />
                        Key Course Terms underlined
                      </span>
                    )}
                  </div>

                  <div className="mb-3">
                    <RichExamText
                      text={q.prompt}
                      protectedTerms={allProtected}
                      showKeyTermUnderlines={presentation.showKeyTermUnderlines}
                      showNegationEmphasis={presentation.showNegationEmphasis}
                    />
                  </div>

                  {q.options && q.options.length > 0 && (
                    <ol className="space-y-2 pl-1" type="A">
                      {q.options.map((opt, idx) => {
                        const letter = String.fromCharCode(65 + idx);
                        return (
                          <li key={`${q.id}-opt-${idx}`} className="flex items-start gap-3">
                            <span className="mt-0.5 inline-flex h-[1.45em] w-[1.45em] shrink-0 items-center justify-center rounded border border-current/40 font-sans text-[0.78em] font-bold">
                              {letter}
                            </span>
                            <span className="flex-1">
                              {renderFormattedLine(
                                opt,
                                allProtected,
                                presentation.showKeyTermUnderlines,
                                presentation.showNegationEmphasis,
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
