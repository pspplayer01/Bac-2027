import { SUBJECTS } from '../data/subjects';
import type {
  Flashcard,
  FocusSessionRecord,
  Lesson,
  MistakeEntry,
  RecommendationMode,
  SessionActivity,
  StudySessionRecord,
  Subject,
} from '../types';
import { getLessonStageCount, getLessonStatus, computeUnitProgressList } from './metrics';
import { isCardDue } from './sm2';

export interface SubjectRecommendationScore {
  subject: Subject;
  score: number; // 0..100
  breakdown: {
    coefficient: number; // 0..1
    unfinishedUnits: number; // 0..1
    weakAndMistakes: number; // 0..1
    recencyGap: number; // 0..1
    dueFlashcards: number; // 0..1
  };
  unfinishedUnitCount: number;
  unfinishedLessonCount: number;
  weakSpotCount: number;
  unresolvedMistakeCount: number;
  dueFlashcardCount: number;
  daysSinceLastSession: number | null;
  suggestedLesson: Lesson | null;
  suggestedActivity: SessionActivity;
  suggestedMinutes: number;
  reasonAr: string;
}

export interface StudyRecommendationResult {
  mode: RecommendationMode;
  topPick: SubjectRecommendationScore | null;
  alternatives: SubjectRecommendationScore[];
  ranked: SubjectRecommendationScore[];
  hasSufficientHistory: boolean;
  headlineAr: string;
  explanationAr: string;
}

export interface RecommendationInput {
  lessons: Lesson[];
  flashcards: Flashcard[];
  mistakes: MistakeEntry[];
  sessionHistory: StudySessionRecord[];
  focusSessions: FocusSessionRecord[];
  mode?: RecommendationMode;
  now?: Date;
}

const WEIGHTS = {
  coefficient: 0.25,
  unfinishedUnits: 0.25,
  weakAndMistakes: 0.20,
  recencyGap: 0.15,
  dueFlashcards: 0.15,
} as const;

function daysBetween(isoDate: string, now: Date): number {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return 14;
  return Math.max(0, Math.floor((now.getTime() - ts) / 86_400_000));
}

function getLastSessionDaysBySubject(
  sessionHistory: StudySessionRecord[],
  focusSessions: FocusSessionRecord[],
  now: Date
): Map<string, number> {
  const latestTs = new Map<string, number>();

  for (const rec of sessionHistory) {
    const ts = new Date(rec.endTimestamp || rec.startTimestamp).getTime();
    if (!Number.isFinite(ts)) continue;
    const prev = latestTs.get(rec.subjectId) ?? 0;
    if (ts > prev) latestTs.set(rec.subjectId, ts);
  }
  for (const fs of focusSessions) {
    const ts = new Date(fs.completedAt).getTime();
    if (!Number.isFinite(ts)) continue;
    const prev = latestTs.get(fs.subjectId) ?? 0;
    if (ts > prev) latestTs.set(fs.subjectId, ts);
  }

  const out = new Map<string, number>();
  for (const [subjectId, ts] of latestTs.entries()) {
    out.set(subjectId, Math.max(0, Math.floor((now.getTime() - ts) / 86_400_000)));
  }
  return out;
}

function pickBestLessonForSubject(
  subjectLessons: Lesson[],
  mistakes: MistakeEntry[],
  mode: RecommendationMode
): Lesson | null {
  if (subjectLessons.length === 0) return null;

  const mistakeCountByLesson = new Map<string, number>();
  for (const m of mistakes) {
    if (m.isCorrected) continue;
    if (!m.lessonId) continue;
    mistakeCountByLesson.set(m.lessonId, (mistakeCountByLesson.get(m.lessonId) ?? 0) + Math.max(1, m.repeatCount));
  }

  const sorted = [...subjectLessons].sort((a, b) => {
    const aStatus = getLessonStatus(a);
    const bStatus = getLessonStatus(b);
    const aMistakes = mistakeCountByLesson.get(a.id) ?? 0;
    const bMistakes = mistakeCountByLesson.get(b.id) ?? 0;

    if (mode === 'review-only') {
      // Prefer lessons with unresolved mistakes, weakSpots, or partially studied lessons
      const aScore = aMistakes * 4 + (a.weakSpot ? 3 : 0) + (aStatus === 'reviewing' ? 2 : aStatus === 'mastered' ? 1 : 0);
      const bScore = bMistakes * 4 + (b.weakSpot ? 3 : 0) + (bStatus === 'reviewing' ? 2 : bStatus === 'mastered' ? 1 : 0);
      if (bScore !== aScore) return bScore - aScore;
    } else {
      // Prefer started-but-unfinished lessons first, then weak spots, then first unstarted lesson
      const rank = (s: Lesson, mCount: number) => {
        const st = getLessonStatus(s);
        if (st === 'reviewing') return 30 + mCount * 3 + (s.weakSpot ? 4 : 0) + getLessonStageCount(s);
        if (st === 'not-started') return 20 + mCount * 3 + (s.weakSpot ? 4 : 0);
        return 5 + mCount * 3 + (s.weakSpot ? 4 : 0);
      };
      const diff = rank(b, bMistakes) - rank(a, aMistakes);
      if (diff !== 0) return diff;
    }
    if (a.trimester !== b.trimester) return a.trimester - b.trimester;
    return a.order - b.order;
  });

  return sorted[0];
}

function buildReasonText(
  subject: Subject,
  stats: {
    unfinishedUnitCount: number;
    unfinishedLessonCount: number;
    weakSpotCount: number;
    unresolvedMistakeCount: number;
    dueFlashcardCount: number;
    daysSinceLastSession: number | null;
    suggestedLesson: Lesson | null;
  },
  mode: RecommendationMode,
  hasSufficientHistory: boolean
): string {
  const reasons: string[] = [];

  if (mode === 'review-only') {
    if (stats.dueFlashcardCount > 0) {
      reasons.push(`${stats.dueFlashcardCount} بطاقة مستحقة للمراجعة`);
    }
    if (stats.unresolvedMistakeCount > 0) {
      reasons.push(`${stats.unresolvedMistakeCount} خطأ غير مصحح`);
    }
    if (stats.weakSpotCount > 0) {
      reasons.push(`${stats.weakSpotCount} درس مصنّف كنقطة ضعف`);
    }
  } else {
    if (subject.coefficient >= 5) {
      reasons.push(`معامل مرتفع (×${subject.coefficient})`);
    }
    if (stats.unfinishedUnitCount > 0) {
      reasons.push(`${stats.unfinishedUnitCount} وحدة بدأت ولم تكتمل`);
    }
    if (stats.unresolvedMistakeCount > 0) {
      reasons.push(`${stats.unresolvedMistakeCount} خطأ بانتظار التصحيح`);
    } else if (stats.weakSpotCount > 0) {
      reasons.push(`${stats.weakSpotCount} درس يحتاج تثبيتًا`);
    }
    if (stats.dueFlashcardCount > 0) {
      reasons.push(`${stats.dueFlashcardCount} بطاقة مستحقة`);
    }
    if (stats.daysSinceLastSession !== null && stats.daysSinceLastSession >= 3) {
      reasons.push(`آخر جلسة قبل ${stats.daysSinceLastSession} أيام`);
    }
  }

  if (reasons.length === 0) {
    if (!hasSufficientHistory) {
      return `اقتراح مبدئي مبني على وزن المادة الرسمي (×${subject.coefficient}) وبداية المنهاج لعدم وجود سجل جلسات كافٍ بعد.`;
    }
    return `خيار متوازن للحفاظ على وتيرة المراجعة في ${subject.nameAr} (×${subject.coefficient}).`;
  }

  const lessonHint = stats.suggestedLesson ? ` — الأفضل البدء بـ «${stats.suggestedLesson.title}»` : '';
  return `${reasons.slice(0, 3).join(' • ')}${lessonHint}.`;
}

export function computeStudyRecommendation(input: RecommendationInput): StudyRecommendationResult {
  const mode: RecommendationMode = input.mode ?? 'balanced';
  const now = input.now ?? new Date();
  const maxCoeff = Math.max(1, ...SUBJECTS.map((s) => s.coefficient));

  const unitProgressList = computeUnitProgressList(input.lessons);
  const lastSessionDays = getLastSessionDaysBySubject(input.sessionHistory, input.focusSessions, now);
  const totalHistoryEvents = input.sessionHistory.length + input.focusSessions.length;
  const hasSufficientHistory =
    totalHistoryEvents >= 2 ||
    input.mistakes.length > 0 ||
    input.lessons.some((l) => getLessonStageCount(l) > 0);

  const ranked: SubjectRecommendationScore[] = SUBJECTS.map((subject) => {
    const subjectLessons = input.lessons.filter((l) => l.subjectId === subject.id);
    const subjectUnits = unitProgressList.filter((u) => u.subject.id === subject.id);
    const incompleteUnits = subjectUnits.filter((u) => u.status === 'incomplete');
    const unfinishedLessonCount = incompleteUnits.reduce((sum, u) => sum + u.unfinishedLessons.length, 0);
    const weakSpotCount = subjectLessons.filter((l) => l.weakSpot && getLessonStatus(l) !== 'mastered').length;
    const unresolvedMistakeCount = input.mistakes.filter(
      (m) => m.subjectId === subject.id && !m.isCorrected
    ).length;
    const dueFlashcardCount = input.flashcards.filter(
      (c) => c.subjectId === subject.id && isCardDue(c, now)
    ).length;
    const daysSinceLastSession = lastSessionDays.has(subject.id) ? lastSessionDays.get(subject.id)! : null;

    // Normalize each factor into 0..1
    const coeffFactor = subject.coefficient / maxCoeff;
    const unfinishedFactor = Math.min(1, incompleteUnits.length * 0.45 + unfinishedLessonCount * 0.12);
    const weakFactor = Math.min(1, weakSpotCount * 0.28 + unresolvedMistakeCount * 0.35);
    const recencyFactor =
      daysSinceLastSession === null
        ? 0.55 // neutral prior when no real session has been logged yet
        : Math.min(1, daysSinceLastSession / 7);
    const dueFactor = Math.min(1, dueFlashcardCount / 5);

    // Adjust emphasis smoothly based on requested mode while preserving transparent base weights
    let weighted =
      coeffFactor * WEIGHTS.coefficient +
      unfinishedFactor * WEIGHTS.unfinishedUnits +
      weakFactor * WEIGHTS.weakAndMistakes +
      recencyFactor * WEIGHTS.recencyGap +
      dueFactor * WEIGHTS.dueFlashcards;

    if (mode === 'review-only') {
      weighted = weighted * 0.55 + dueFactor * 0.25 + weakFactor * 0.20;
    } else if (mode === 'quick-25') {
      // Favor immediate unfinished checks, due cards, or quick mistake fixes
      weighted = weighted * 0.75 + unfinishedFactor * 0.15 + dueFactor * 0.10;
    }

    const score = Math.round(Math.min(100, weighted * 100));
    const suggestedLesson = pickBestLessonForSubject(subjectLessons, input.mistakes, mode);

    let suggestedActivity: SessionActivity = 'resume';
    if (mode === 'review-only') {
      suggestedActivity = dueFlashcardCount > 0 ? 'flashcards' : 'review';
    } else if (mode === 'quick-25') {
      suggestedActivity =
        dueFlashcardCount >= 3
          ? 'flashcards'
          : unresolvedMistakeCount > 0
          ? 'review'
          : suggestedLesson && getLessonStatus(suggestedLesson) === 'reviewing'
          ? 'resume'
          : 'exercises';
    } else if (suggestedLesson) {
      const st = getLessonStatus(suggestedLesson);
      if (st === 'not-started') suggestedActivity = 'new-lesson';
      else if (st === 'reviewing') suggestedActivity = suggestedLesson.stages.rulesWritten ? 'exercises' : 'resume';
      else suggestedActivity = dueFlashcardCount > 0 ? 'flashcards' : 'review';
    }

    const suggestedMinutes =
      mode === 'quick-25'
        ? 25
        : mode === 'review-only'
        ? dueFlashcardCount > 0
          ? 20
          : 30
        : subject.coefficient >= 5
        ? 50
        : 35;

    const reasonAr = buildReasonText(
      subject,
      {
        unfinishedUnitCount: incompleteUnits.length,
        unfinishedLessonCount,
        weakSpotCount,
        unresolvedMistakeCount,
        dueFlashcardCount,
        daysSinceLastSession,
        suggestedLesson,
      },
      mode,
      hasSufficientHistory
    );

    return {
      subject,
      score,
      breakdown: {
        coefficient: coeffFactor,
        unfinishedUnits: unfinishedFactor,
        weakAndMistakes: weakFactor,
        recencyGap: recencyFactor,
        dueFlashcards: dueFactor,
      },
      unfinishedUnitCount: incompleteUnits.length,
      unfinishedLessonCount,
      weakSpotCount,
      unresolvedMistakeCount,
      dueFlashcardCount,
      daysSinceLastSession,
      suggestedLesson,
      suggestedActivity,
      suggestedMinutes,
      reasonAr,
    };
  });

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.subject.coefficient - a.subject.coefficient;
  });

  const topPick = ranked[0] ?? null;
  const alternatives = ranked.slice(1, 4);

  const headlineAr = !topPick
    ? 'اختر مادة للبدء'
    : mode === 'quick-25'
    ? `جلسة سريعة (25 د): ${topPick.subject.shortNameAr}`
    : mode === 'review-only'
    ? `مراجعة مركزة: ${topPick.subject.shortNameAr}`
    : `الأولوية الآن: ${topPick.subject.nameAr}`;

  const explanationAr = !topPick
    ? 'لا توجد دروس متاحة حالياً.'
    : !hasSufficientHistory
    ? `لا توجد بيانات جلسات أو تقدم كافية بعد — اقترحنا ${topPick.subject.nameAr} (معامل ×${topPick.subject.coefficient}) كأفضل نقطة انطلاق، وسيصبح الترتيب أدق تلقائيًا مع تقدمك.`
    : topPick.reasonAr;

  return {
    mode,
    topPick,
    alternatives,
    ranked,
    hasSufficientHistory,
    headlineAr,
    explanationAr,
  };
}

export { daysBetween };
