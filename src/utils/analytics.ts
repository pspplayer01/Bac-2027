import { SUBJECT_BY_ID } from '../data/subjects';
import type {
  BacPaperAttempt,
  Lesson,
  MistakeEntry,
  MistakeErrorType,
  StudySessionRecord,
  Subject,
} from '../types';

export const MISTAKE_ERROR_LABELS: Record<MistakeErrorType, string> = {
  understanding: 'خطأ في الفهم',
  calculation: 'خطأ في الحساب',
  'forgotten-rule': 'نسيان قانون',
  misread: 'سوء قراءة السؤال',
  methodology: 'خطأ منهجي',
  justification: 'نقص في التعليل',
  'time-pressure': 'ضيق الوقت',
};

export const MISTAKE_ERROR_TYPES: MistakeErrorType[] = [
  'understanding',
  'calculation',
  'forgotten-rule',
  'misread',
  'methodology',
  'justification',
  'time-pressure',
];

export interface MistakeSummary {
  total: number;
  unresolved: number;
  corrected: number;
  repeated: number;
  mostFrequentSubject: { subject: Subject; count: number } | null;
  mostFrequentErrorType: { errorType: MistakeErrorType; label: string; count: number } | null;
}

export function computeMistakeSummary(mistakes: MistakeEntry[]): MistakeSummary {
  if (mistakes.length === 0) {
    return {
      total: 0,
      unresolved: 0,
      corrected: 0,
      repeated: 0,
      mostFrequentSubject: null,
      mostFrequentErrorType: null,
    };
  }

  let unresolved = 0;
  let corrected = 0;
  let repeated = 0;
  const bySubject = new Map<string, number>();
  const byError = new Map<MistakeErrorType, number>();

  for (const m of mistakes) {
    if (m.isCorrected) corrected += 1;
    else unresolved += 1;
    if (m.repeatCount > 1) repeated += 1;

    const weight = Math.max(1, m.repeatCount);
    bySubject.set(m.subjectId, (bySubject.get(m.subjectId) ?? 0) + weight);
    byError.set(m.errorType, (byError.get(m.errorType) ?? 0) + weight);
  }

  let topSubj: { subject: Subject; count: number } | null = null;
  for (const [id, count] of bySubject.entries()) {
    const subject = SUBJECT_BY_ID.get(id);
    if (!subject) continue;
    if (!topSubj || count > topSubj.count) {
      topSubj = { subject, count };
    }
  }

  let topErr: { errorType: MistakeErrorType; label: string; count: number } | null = null;
  for (const [errorType, count] of byError.entries()) {
    if (!topErr || count > topErr.count) {
      topErr = { errorType, label: MISTAKE_ERROR_LABELS[errorType], count };
    }
  }

  return {
    total: mistakes.length,
    unresolved,
    corrected,
    repeated,
    mostFrequentSubject: topSubj,
    mostFrequentErrorType: topErr,
  };
}

export interface BacPaperGroupComparison {
  key: string; // `${subjectId}::${year}::${topicNumber}`
  subjectId: string;
  year: number;
  topicNumber: 1 | 2;
  attempts: BacPaperAttempt[]; // sorted chronologically
  firstScore: number;
  latestScore: number;
  bestScore: number;
  delta: number | null; // null if only 1 attempt
}

export interface BacPaperStats {
  totalAttempts: number;
  averageScore: number | null;
  bestScore: number | null;
  correctedCount: number;
  retriedGroups: BacPaperGroupComparison[];
  comparisonByAttemptId: Map<string, { previousScore: number; delta: number }>;
}

export function computeBacPaperStats(attempts: BacPaperAttempt[]): BacPaperStats {
  if (attempts.length === 0) {
    return {
      totalAttempts: 0,
      averageScore: null,
      bestScore: null,
      correctedCount: 0,
      retriedGroups: [],
      comparisonByAttemptId: new Map(),
    };
  }

  const totalScore = attempts.reduce((s, a) => s + a.score, 0);
  const averageScore = Number((totalScore / attempts.length).toFixed(2));
  const bestScore = Math.max(...attempts.map((a) => a.score));
  const correctedCount = attempts.filter((a) => a.isCorrected).length;

  const groups = new Map<string, BacPaperAttempt[]>();
  for (const a of attempts) {
    const key = `${a.subjectId}::${a.year}::${a.topicNumber}`;
    const list = groups.get(key) ?? [];
    list.push(a);
    groups.set(key, list);
  }

  const retriedGroups: BacPaperGroupComparison[] = [];
  const comparisonByAttemptId = new Map<string, { previousScore: number; delta: number }>();

  for (const [key, list] of groups.entries()) {
    const sorted = [...list].sort((a, b) => a.attemptedAt.localeCompare(b.attemptedAt));
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      comparisonByAttemptId.set(curr.id, {
        previousScore: prev.score,
        delta: Number((curr.score - prev.score).toFixed(2)),
      });
    }
    if (sorted.length >= 2) {
      const firstScore = sorted[0].score;
      const latestScore = sorted[sorted.length - 1].score;
      retriedGroups.push({
        key,
        subjectId: sorted[0].subjectId,
        year: sorted[0].year,
        topicNumber: sorted[0].topicNumber,
        attempts: sorted,
        firstScore,
        latestScore,
        bestScore: Math.max(...sorted.map((x) => x.score)),
        delta: Number((latestScore - firstScore).toFixed(2)),
      });
    }
  }

  return {
    totalAttempts: attempts.length,
    averageScore,
    bestScore,
    correctedCount,
    retriedGroups,
    comparisonByAttemptId,
  };
}

export interface DayFocusBucket {
  dateKey: string; // YYYY-MM-DD
  labelAr: string; // short Arabic day name
  minutes: number;
  sessionCount: number;
  sessions: StudySessionRecord[];
}

export interface SubjectFocusShare {
  subject: Subject;
  minutes: number;
  percent: number;
  sessionCount: number;
}

export interface WeeklyAnalytics {
  hasAnyData: boolean;
  totalMinutes: number;
  totalHours: number;
  sessionCount: number;
  prevWeekMinutes: number | null; // null if zero sessions in previous week
  weekOverWeekDeltaMinutes: number | null;
  masteredLessonsThisWeek: number;
  flashcardsReviewedThisWeek: number;
  mostStudiedSubject: SubjectFocusShare | null;
  bestTimeWindowAr: string | null;
  days: DayFocusBucket[];
  subjectBreakdown: SubjectFocusShare[];
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const ARABIC_SHORT_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function getTimeWindowBucket(isoTimestamp: string): 'morning' | 'afternoon' | 'evening' | 'night' | null {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return null;
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 22) return 'evening';
  return 'night';
}

const TIME_WINDOW_LABELS: Record<'morning' | 'afternoon' | 'evening' | 'night', string> = {
  morning: 'الصباح (05:00 - 12:00)',
  afternoon: 'الظهيرة (12:00 - 17:00)',
  evening: 'المساء (17:00 - 22:00)',
  night: 'الليل (22:00 - 05:00)',
};

export function computeWeeklyAnalytics(
  sessionHistory: StudySessionRecord[],
  lessons: Lesson[],
  now: Date = new Date()
): WeeklyAnalytics {
  const endDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const days: DayFocusBucket[] = [];
  const dayMap = new Map<string, DayFocusBucket>();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(endDay);
    d.setDate(endDay.getDate() - offset);
    const key = getLocalDateKey(d);
    const bucket: DayFocusBucket = {
      dateKey: key,
      labelAr: ARABIC_SHORT_DAYS[d.getDay()],
      minutes: 0,
      sessionCount: 0,
      sessions: [],
    };
    days.push(bucket);
    dayMap.set(key, bucket);
  }

  const prevWeekKeys = new Set<string>();
  for (let offset = 13; offset >= 7; offset--) {
    const d = new Date(endDay);
    d.setDate(endDay.getDate() - offset);
    prevWeekKeys.add(getLocalDateKey(d));
  }

  let totalMinutes = 0;
  let sessionCount = 0;
  let prevWeekTotal = 0;
  let prevWeekSessions = 0;
  let flashcardsReviewedThisWeek = 0;
  let masteredTransitions = 0;
  const masteredLessonIdsThisWeek = new Set<string>();

  const bySubject = new Map<string, { minutes: number; sessionCount: number }>();
  const byWindow = new Map<'morning' | 'afternoon' | 'evening' | 'night', number>();

  for (const rec of sessionHistory) {
    const ts = new Date(rec.endTimestamp || rec.startTimestamp);
    if (Number.isNaN(ts.getTime())) continue;
    const key = getLocalDateKey(ts);
    const bucket = dayMap.get(key);
    if (bucket) {
      bucket.minutes += rec.actualFocusMinutes;
      bucket.sessionCount += 1;
      bucket.sessions.push(rec);
      totalMinutes += rec.actualFocusMinutes;
      sessionCount += 1;
      flashcardsReviewedThisWeek += rec.flashcardsReviewedCount;

      if (
        rec.masteryAfter === 3 &&
        (rec.masteryBefore === undefined || rec.masteryBefore < 3) &&
        rec.lessonId
      ) {
        masteredLessonIdsThisWeek.add(rec.lessonId);
      }

      const prevSubj = bySubject.get(rec.subjectId) ?? { minutes: 0, sessionCount: 0 };
      prevSubj.minutes += rec.actualFocusMinutes;
      prevSubj.sessionCount += 1;
      bySubject.set(rec.subjectId, prevSubj);

      const win = getTimeWindowBucket(rec.startTimestamp || rec.endTimestamp);
      if (win) {
        byWindow.set(win, (byWindow.get(win) ?? 0) + rec.actualFocusMinutes);
      }
    } else if (prevWeekKeys.has(key)) {
      prevWeekTotal += rec.actualFocusMinutes;
      prevWeekSessions += 1;
    }
  }

  // Also count lessons mastered in the last 7 days even if outside a timed session
  const weekStartMs = new Date(endDay.getTime() - 6 * 86_400_000).getTime();
  for (const l of lessons) {
    const isMastered = l.stages.lessonDone && l.stages.rulesWritten && l.stages.exercisesDone;
    if (!isMastered) continue;
    const updatedMs = new Date(l.updatedAt).getTime();
    if (Number.isFinite(updatedMs) && updatedMs >= weekStartMs && updatedMs <= now.getTime()) {
      masteredLessonIdsThisWeek.add(l.id);
    }
  }
  masteredTransitions = masteredLessonIdsThisWeek.size;

  const subjectBreakdown: SubjectFocusShare[] = Array.from(bySubject.entries())
    .map(([id, info]) => {
      const subject = SUBJECT_BY_ID.get(id);
      if (!subject) return null;
      return {
        subject,
        minutes: info.minutes,
        sessionCount: info.sessionCount,
        percent: totalMinutes > 0 ? Math.round((info.minutes / totalMinutes) * 100) : 0,
      };
    })
    .filter((x): x is SubjectFocusShare => x !== null)
    .sort((a, b) => b.minutes - a.minutes);

  let bestWindowKey: 'morning' | 'afternoon' | 'evening' | 'night' | null = null;
  let bestWindowMins = 0;
  for (const [k, mins] of byWindow.entries()) {
    if (mins > bestWindowMins) {
      bestWindowMins = mins;
      bestWindowKey = k;
    }
  }

  return {
    hasAnyData: sessionCount > 0,
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    sessionCount,
    prevWeekMinutes: prevWeekSessions > 0 ? prevWeekTotal : null,
    weekOverWeekDeltaMinutes: prevWeekSessions > 0 ? totalMinutes - prevWeekTotal : null,
    masteredLessonsThisWeek: masteredTransitions,
    flashcardsReviewedThisWeek,
    mostStudiedSubject: subjectBreakdown[0] ?? null,
    bestTimeWindowAr: bestWindowKey ? TIME_WINDOW_LABELS[bestWindowKey] : null,
    days,
    subjectBreakdown,
  };
}
