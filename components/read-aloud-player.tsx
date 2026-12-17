'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Exam } from '@/lib/types';

interface ReadAloudPlayerProps {
  exam: Exam;
  activeSegmentId: string | null;
  onActiveSegmentChange: (id: string | null) => void;
}

interface SpeechSegment {
  id: string;
  label: string;
  text: string;
}

export function buildSpeechSegments(exam: Exam): SpeechSegment[] {
  const segments: SpeechSegment[] = [];
  if (exam.instructions.trim()) {
    segments.push({
      id: 'instructions',
      label: 'Exam Instructions',
      text: `${exam.title}. Instructions: ${exam.instructions}`,
    });
  }

  for (const q of exam.questions) {
    if (q.isInstruction) {
      segments.push({
        id: q.id,
        label: 'Section Instructions',
        text: `Section instructions: ${q.prompt}`,
      });
      continue;
    }

    const optsText = q.options
      ? q.options
          .map((opt, idx) => `Option ${String.fromCharCode(65 + idx)}: ${opt}`)
          .join('. ')
      : '';
    segments.push({
      id: q.id,
      label: `Question ${q.number}`,
      text: `Question ${q.number}. ${q.prompt}${optsText ? `. ${optsText}` : ''}`,
    });
  }
  return segments;
}

export function ReadAloudPlayer({
  exam,
  activeSegmentId,
  onActiveSegmentChange,
}: ReadAloudPlayerProps) {
  const [supported, setSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [rate, setRate] = useState<number>(0.95);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const segments = useMemo(() => buildSpeechSegments(exam), [exam]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSupported(false);
      return;
    }
    setSupported(true);

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      const english = available.filter((v) => v.lang.toLowerCase().startsWith('en'));
      const list = english.length > 0 ? english : available;
      setVoices(list);
      if (list.length > 0 && !selectedVoiceUri) {
        const preferred = list.find((v) => v.default) ?? list[0];
        if (preferred) {
          setSelectedVoiceUri(preferred.voiceURI);
        }
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.cancel();
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [selectedVoiceUri]);

  const stopSpeech = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
    onActiveSegmentChange(null);
  };

  const speakFromIndex = (startIndex: number) => {
    if (!supported || startIndex >= segments.length) {
      stopSpeech();
      return;
    }

    window.speechSynthesis.cancel();
    const seg = segments[startIndex]!;
    const utterance = new SpeechSynthesisUtterance(seg.text);
    utterance.rate = rate;
    const voice = voices.find((v) => v.voiceURI === selectedVoiceUri);
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
      onActiveSegmentChange(seg.id);
    };

    utterance.onend = () => {
      if (startIndex + 1 < segments.length) {
        speakFromIndex(startIndex + 1);
      } else {
        setIsSpeaking(false);
        setIsPaused(false);
        onActiveSegmentChange(null);
      }
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      onActiveSegmentChange(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePlayPause = () => {
    if (!supported) return;
    if (isSpeaking && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      return;
    }
    if (isSpeaking && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      return;
    }
    speakFromIndex(0);
  };

  const activeLabel = segments.find((s) => s.id === activeSegmentId)?.label;

  return (
    <div
      className="rounded-lg border border-border bg-card p-3.5 shadow-xs"
      role="region"
      aria-label="Read-Aloud Audio Controls"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="text-sm font-semibold">Read-Aloud Player (Verbatim TTS)</span>
          {activeLabel && (
            <span
              className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-900 dark:bg-blue-950 dark:text-blue-100"
              aria-live="polite"
            >
              Reading: {activeLabel}
            </span>
          )}
        </div>

        {!supported ? (
          <span className="text-xs text-muted-foreground">
            Browser Web Speech API unavailable in this environment.
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="tts-rate" className="text-xs text-muted-foreground">
              Speed
            </label>
            <select
              id="tts-rate"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs"
              aria-label="Speech playback speed"
            >
              <option value={0.8}>0.8x</option>
              <option value={0.95}>0.95x</option>
              <option value={1.0}>1.0x</option>
              <option value={1.15}>1.15x</option>
              <option value={1.25}>1.25x</option>
            </select>

            {voices.length > 0 && (
              <>
                <label htmlFor="tts-voice" className="sr-only">
                  Speech voice
                </label>
                <select
                  id="tts-voice"
                  value={selectedVoiceUri}
                  onChange={(e) => setSelectedVoiceUri(e.target.value)}
                  className="h-8 max-w-[180px] rounded-md border border-border bg-background px-2 text-xs"
                  aria-label="Speech voice"
                >
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </>
            )}

            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={handlePlayPause}
              aria-label={isSpeaking && !isPaused ? 'Pause read-aloud' : 'Play read-aloud'}
            >
              {isSpeaking && !isPaused ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {isPaused ? 'Resume' : 'Read All'}
                </>
              )}
            </Button>

            {isSpeaking && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={stopSpeech}
                aria-label="Stop read-aloud"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                Stop
              </Button>
            )}
          </div>
        )}
      </div>

      {supported && segments.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border pt-2.5">
          {segments.map((seg, idx) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => speakFromIndex(idx)}
              className={`cursor-pointer rounded border px-2 py-0.5 text-xs transition-colors ${
                activeSegmentId === seg.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-muted text-foreground hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {seg.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
