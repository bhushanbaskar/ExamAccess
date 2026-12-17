'use client';

import React from 'react';
import { CheckCircle2, Lock, ShieldAlert, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { IntegrityReport } from '@/lib/types';

interface IntegrityPanelProps {
  report: IntegrityReport;
}

export function IntegrityPanel({ report }: IntegrityPanelProps) {
  const allVerbatim =
    report.questionsMatched === report.questionsTotal &&
    report.numbersPreserved &&
    report.optionsPreserved &&
    report.orderPreserved;

  const readyToExport = allVerbatim && report.unapprovedChanges === 0;

  return (
    <section
      aria-label="Integrity Verification Report"
      className="rounded-lg border border-border bg-card p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Integrity Verification</h2>
        </div>
        {readyToExport ? (
          <Badge variant="success">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Ready to Export
          </Badge>
        ) : (
          <Badge variant="warning">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            {report.unapprovedChanges} Pending Approval
          </Badge>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-5">
        <div className="rounded border border-border bg-muted/60 p-2.5">
          <dt className="text-muted-foreground">Questions Matched</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold">
            {report.questionsMatched}/{report.questionsTotal}
          </dd>
        </div>

        <div className="rounded border border-border bg-muted/60 p-2.5">
          <dt className="text-muted-foreground">Numbers Preserved</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-mono text-sm font-semibold">
            {report.numbersPreserved ? (
              <>
                <CheckCircle2
                  className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                Exact
              </>
            ) : (
              <>
                <XCircle
                  className="h-3.5 w-3.5 text-red-700 dark:text-red-400"
                  aria-hidden="true"
                />
                Changed
              </>
            )}
          </dd>
        </div>

        <div className="rounded border border-border bg-muted/60 p-2.5">
          <dt className="text-muted-foreground">Options &amp; Order</dt>
          <dd className="mt-0.5 flex items-center gap-1 font-mono text-sm font-semibold">
            {report.optionsPreserved && report.orderPreserved ? (
              <>
                <CheckCircle2
                  className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                Locked
              </>
            ) : (
              <>
                <XCircle
                  className="h-3.5 w-3.5 text-red-700 dark:text-red-400"
                  aria-hidden="true"
                />
                Altered
              </>
            )}
          </dd>
        </div>

        <div className="rounded border border-border bg-muted/60 p-2.5">
          <dt className="text-muted-foreground">Approved Rewrites</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold">
            {report.instructionsModified}
          </dd>
        </div>

        <div className="rounded border border-border bg-muted/60 p-2.5">
          <dt className="text-muted-foreground">Unapproved Gate</dt>
          <dd
            className={`mt-0.5 font-mono text-sm font-semibold ${
              report.unapprovedChanges === 0
                ? 'text-emerald-800 dark:text-emerald-300'
                : 'text-amber-800 dark:text-amber-300'
            }`}
          >
            {report.unapprovedChanges} pending
          </dd>
        </div>
      </dl>

      {report.issues.length > 0 && (
        <ul className="mt-3 space-y-1.5" aria-label="Integrity Issues">
          {report.issues.map((issue, idx) => (
            <li
              key={`${issue.questionId ?? 'global'}-${idx}`}
              className={`rounded border px-3 py-2 text-xs ${
                issue.severity === 'error'
                  ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100'
                  : 'border-border bg-muted text-foreground'
              }`}
            >
              {issue.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
