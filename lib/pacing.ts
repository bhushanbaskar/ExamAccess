import type { PacingCheckpoint, PacingGuide, TimeMultiplier } from './types';

export const TIME_MULTIPLIERS: { value: TimeMultiplier; label: string; description: string }[] = [
  { value: 1, label: '1.0x (Standard)', description: 'Original base duration' },
  { value: 1.25, label: '1.25x (+25%)', description: 'Quarter extra time' },
  { value: 1.5, label: '1.5x (+50%)', description: 'Time and a half' },
  { value: 2, label: '2.0x (+100%)', description: 'Double time' },
];

/**
 * Pure arithmetic pacing calculator (Rule B: arithmetic only).
 */
export function calculatePacingGuide(
  baseMinutes: number,
  questionCount: number,
  multiplier: TimeMultiplier,
): PacingGuide {
  const safeBase = Math.max(1, Math.round(baseMinutes));
  const safeCount = Math.max(1, questionCount);
  const extendedMinutes = Math.round(safeBase * multiplier);
  const minutesPerQuestion = Number((extendedMinutes / safeCount).toFixed(1));

  const checkpointNumbers = new Set<number>();
  if (safeCount <= 4) {
    for (let i = 1; i <= safeCount; i += 1) {
      checkpointNumbers.add(i);
    }
  } else {
    const step = Math.max(1, Math.round(safeCount / 4));
    for (let q = step; q < safeCount; q += step) {
      checkpointNumbers.add(q);
    }
    checkpointNumbers.add(safeCount);
  }

  const checkpoints: PacingCheckpoint[] = [...checkpointNumbers]
    .sort((a, b) => a - b)
    .map((qNum, idx, arr) => {
      const targetElapsedMinutes = Math.round((qNum / safeCount) * extendedMinutes);
      const prevElapsed =
        idx === 0 ? 0 : Math.round((arr[idx - 1]! / safeCount) * extendedMinutes);
      const recommendedWindowMinutes = Math.max(1, targetElapsedMinutes - prevElapsed);
      const label =
        qNum === safeCount
          ? `Finish & review through Question ${qNum}`
          : `Complete Question ${qNum} of ${safeCount}`;
      return {
        afterQuestionNumber: qNum,
        targetElapsedMinutes,
        recommendedWindowMinutes,
        label,
      };
    });

  return {
    baseMinutes: safeBase,
    multiplier,
    extendedMinutes,
    minutesPerQuestion,
    checkpoints,
  };
}
