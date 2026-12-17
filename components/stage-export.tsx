'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Download,
  FileText,
  Lock,
  Printer,
} from 'lucide-react';
import { prepareExportAction } from '@/app/actions';
import { IntegrityPanel } from '@/components/integrity-panel';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type {
  AccommodationKind,
  Exam,
  ExportFormat,
  InstructionSuggestion,
  IntegrityReport,
  PresentationSettings,
  TimeMultiplier,
} from '@/lib/types';

interface StageExportProps {
  exam: Exam;
  suggestions: InstructionSuggestion[];
  integrity: IntegrityReport;
  selectedAccommodations: AccommodationKind[];
  timeMultiplier: TimeMultiplier;
  presentation: PresentationSettings;
  protectedTerms: string[];
  onBackToReview: () => void;
}

function triggerDownload(filename: string, mimeType: string, content: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function StageExport({
  exam,
  suggestions,
  integrity,
  selectedAccommodations,
  timeMultiplier,
  presentation,
  protectedTerms,
  onBackToReview,
}: StageExportProps) {
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const isLocked =
    integrity.unapprovedChanges > 0 ||
    !integrity.numbersPreserved ||
    !integrity.optionsPreserved ||
    !integrity.orderPreserved ||
    integrity.questionsMatched !== integrity.questionsTotal ||
    selectedAccommodations.length === 0;

  const handleExport = async (format: ExportFormat, printAfter = false) => {
    setIsExporting(true);
    setExportError(null);
    setExportStatus(null);

    const res = await prepareExportAction({
      originalExam: exam,
      suggestions,
      selectedAccommodations,
      timeMultiplier,
      presentation,
      protectedTerms,
      format,
    });

    setIsExporting(false);

    if (!res.ok) {
      setExportError(res.error);
      return;
    }

    if (printAfter) {
      const printWin = window.open('', '_blank', 'noopener,noreferrer');
      if (printWin) {
        printWin.document.open();
        printWin.document.write(res.content);
        printWin.document.close();
        printWin.focus();
        setTimeout(() => {
          printWin.print();
        }, 250);
        setExportStatus('Opened print-ready accessible packet.');
        return;
      }
    }

    triggerDownload(res.filename, res.mimeType, res.content);
    setExportStatus(`Exported ${res.filename} (${res.integrity.instructionsModified} approved instruction update(s)).`);
  };

  return (
    <div className="space-y-6">
      <IntegrityPanel report={integrity} />

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">6. Teacher-Approved Export</CardTitle>
              <CardDescription className="mt-1">
                Exports reflect only teacher-approved instruction revisions. Assessment prompts,
                numbers, options, and option order are verified verbatim.
              </CardDescription>
            </div>
            {isLocked && (
              <Button type="button" variant="default" size="sm" onClick={onBackToReview}>
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Resolve Pending Decisions
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {isLocked && (
            <div
              role="alert"
              className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
            >
              <div className="font-semibold">Export Gate Active</div>
              <p className="mt-1 text-xs">
                {integrity.unapprovedChanges > 0
                  ? `${integrity.unapprovedChanges} instruction simplification suggestion(s) remain pending. Approve or reject every suggestion in Review & Approve before exporting.`
                  : 'Ensure at least one accommodation is selected and all integrity checks pass.'}
              </p>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col justify-between rounded-lg border border-border bg-muted/30 p-4">
              <div>
                <Printer className="h-5 w-5 text-primary" aria-hidden="true" />
                <h3 className="mt-2.5 text-sm font-semibold">Print / Save as PDF</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Opens formatted accessible edition for direct printing or browser Save as PDF.
                </p>
              </div>
              <Button
                type="button"
                className="mt-4 w-full"
                disabled={isLocked || isExporting}
                onClick={() => handleExport('print-html', true)}
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print / PDF
              </Button>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-border bg-muted/30 p-4">
              <div>
                <Download className="h-5 w-5 text-primary" aria-hidden="true" />
                <h3 className="mt-2.5 text-sm font-semibold">Accessible HTML</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Standalone semantic HTML5 document with embedded high-contrast and large-print
                  styles.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-4 w-full"
                disabled={isLocked || isExporting}
                onClick={() => handleExport('print-html', false)}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download .html
              </Button>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-border bg-muted/30 p-4">
              <div>
                <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
                <h3 className="mt-2.5 text-sm font-semibold">Clean Markdown</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Structured Markdown packet with approved instructions, pacing guide, and verbatim
                  items.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-4 w-full"
                disabled={isLocked || isExporting}
                onClick={() => handleExport('markdown', false)}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download .md
              </Button>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-border bg-muted/30 p-4">
              <div>
                <Code2 className="h-5 w-5 text-primary" aria-hidden="true" />
                <h3 className="mt-2.5 text-sm font-semibold">Verified JSON Bundle</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Machine-readable exam packet including pacing guide and integrity verification
                  record.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-4 w-full"
                disabled={isLocked || isExporting}
                onClick={() => handleExport('json', false)}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download .json
              </Button>
            </div>
          </div>

          {exportError && (
            <div
              role="alert"
              className="rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
            >
              {exportError}
            </div>
          )}

          {exportStatus && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {exportStatus}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button type="button" variant="outline" onClick={onBackToReview}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Review &amp; Approve
        </Button>
      </div>
    </div>
  );
}
