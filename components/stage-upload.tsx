'use client';

import React, { useRef } from 'react';
import { ArrowRight, BookOpen, FileText, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SAMPLE_OPENSTAX_ATTRIBUTION } from '@/lib/sample-exam';

interface StageUploadProps {
  rawInput: string;
  isProcessing: boolean;
  actionError: string | null;
  onChangeRawInput: (value: string) => void;
  onLoadSample: () => Promise<void>;
  onAnalyze: () => Promise<boolean>;
}

export function StageUpload({
  rawInput,
  isProcessing,
  actionError,
  onChangeRawInput,
  onLoadSample,
  onAnalyze,
}: StageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onChangeRawInput(text);
    event.target.value = '';
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-8">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">1. Upload or Paste Examination</CardTitle>
              <CardDescription className="mt-1">
                Paste plain text, Markdown, or JSON, or upload an exam file. Question wording,
                numbers, options, and order are locked verbatim.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.json"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload exam file (.txt, .md, or .json)"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload File
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isProcessing}
                onClick={onLoadSample}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Load Sample Exam
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <label htmlFor="exam-raw-input" className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Source Examination Document
          </label>
          <textarea
            id="exam-raw-input"
            value={rawInput}
            onChange={(e) => onChangeRawInput(e.target.value)}
            rows={15}
            placeholder={`Title: Biology Unit 2 Assessment\nDuration: 30 minutes\nInstructions: It is necessary that you read each question carefully prior to selecting an answer.\n\n1. Which organelle produces ATP during aerobic cellular respiration?\n   A. Ribosome\n   B. Mitochondria\n   C. Golgi apparatus\n   D. Lysosome`}
            className="w-full rounded-md border border-border bg-background p-3.5 font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/70"
          />

          {actionError && (
            <div
              role="alert"
              className="mt-3 rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
            >
              {actionError}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">{SAMPLE_OPENSTAX_ATTRIBUTION}</span>
            <Button
              type="button"
              disabled={isProcessing || rawInput.trim().length === 0}
              onClick={onAnalyze}
            >
              Analyze Examination
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4 lg:col-span-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
              What ExamAccess Preserves
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <p>
              <strong className="text-foreground">Verbatim Questions:</strong> Prompt text,
              numbers, equations, answer choices, and option order are never modified.
            </p>
            <p>
              <strong className="text-foreground">Instruction-Only Simplification:</strong>{' '}
              Deterministic plain-language rules propose revisions solely for exam instructions and
              procedural directives.
            </p>
            <p>
              <strong className="text-foreground">Teacher Approval Authority:</strong> Every
              proposed instruction change stays pending until explicitly approved or rejected.
              Unapproved suggestions never appear in exported files.
            </p>
            <p>
              <strong className="text-foreground">Offline Operation:</strong> Runs locally in your
              browser and Node server with zero external API keys.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Supported Input Format</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 font-mono text-[11px] text-muted-foreground">
            <p>Title: Exam Title</p>
            <p>Duration: 30 minutes</p>
            <p>Instructions: Top-level directions...</p>
            <p>[Instruction] Optional section block...</p>
            <p>1. Question text...</p>
            <p>&nbsp;&nbsp;&nbsp;A. Choice one</p>
            <p>&nbsp;&nbsp;&nbsp;B. Choice two</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
