import type { Flashcard } from '../types';

export type Sm2Rating = 0 | 3 | 4 | 5; // Again | Hard | Good | Easy

export interface Sm2Schedule {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
  lastReviewedAt: string;
}

export function scheduleSm2(
  card: Pick<Flashcard, 'easeFactor' | 'intervalDays' | 'repetitions'>,
  rating: Sm2Rating,
  now: Date = new Date()
): Sm2Schedule {
  const prevEase = Number.isFinite(card.easeFactor) ? Math.max(1.3, card.easeFactor) : 2.5;
  const prevInterval = Math.max(0, Math.round(card.intervalDays || 0));
  const prevReps = Math.max(0, Math.round(card.repetitions || 0));

  let easeFactor = prevEase;
  let intervalDays = prevInterval;
  let repetitions = prevReps;

  if (rating < 3) {
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
  } else {
    if (prevReps === 0) {
      intervalDays = rating === 3 ? 1 : rating === 4 ? 1 : 4;
    } else if (prevReps === 1) {
      intervalDays = rating === 3 ? 3 : rating === 4 ? 6 : 10;
    } else {
      const mult = rating === 3 ? 1.2 : rating === 5 ? 1.3 : 1.0;
      intervalDays = Math.max(1, Math.round(prevInterval * prevEase * mult));
    }
    repetitions = prevReps + 1;
    const delta = 0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02);
    easeFactor = Math.max(1.3, Number((prevEase + delta).toFixed(2)));
  }

  const nextDate = new Date(now.getTime());
  if (intervalDays === 0) {
    nextDate.setMinutes(nextDate.getMinutes() + 10);
  } else {
    nextDate.setDate(nextDate.getDate() + intervalDays);
    nextDate.setHours(0, 0, 0, 0);
  }

  return {
    easeFactor,
    intervalDays,
    repetitions,
    nextReviewAt: nextDate.toISOString(),
    lastReviewedAt: now.toISOString(),
  };
}

export function isCardDue(card: Pick<Flashcard, 'nextReviewAt'>, now: Date = new Date()): boolean {
  if (!card.nextReviewAt) return true;
  const ms = Date.parse(card.nextReviewAt);
  if (Number.isNaN(ms)) return true;
  return ms <= now.getTime();
}

export function formatIntervalAr(days: number): string {
  if (days <= 0) return '10 د';
  if (days === 1) return 'يوم';
  if (days === 2) return 'يومان';
  if (days <= 10) return `${days} أيام`;
  if (days < 30) return `${days} يوماً`;
  const months = Math.round(days / 30);
  return months === 1 ? 'شهر' : months === 2 ? 'شهران' : `${months} أشهر`;
}

export function previewSm2(
  card: Pick<Flashcard, 'easeFactor' | 'intervalDays' | 'repetitions'>,
  now: Date = new Date()
): Record<Sm2Rating, string> {
  return {
    0: formatIntervalAr(scheduleSm2(card, 0, now).intervalDays),
    3: formatIntervalAr(scheduleSm2(card, 3, now).intervalDays),
    4: formatIntervalAr(scheduleSm2(card, 4, now).intervalDays),
    5: formatIntervalAr(scheduleSm2(card, 5, now).intervalDays),
  };
}
