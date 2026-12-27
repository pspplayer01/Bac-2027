import { BASE_COEFFICIENT_SUM, STAGE_KEYS, SUBJECT_BY_ID, SUBJECTS } from '../data/subjects';
import type { GradeSimState, Lesson, LessonStatus, Subject, Trimester, UnitStatus } from '../types';

export function getLessonStageCount(lesson: Lesson): number {
  return STAGE_KEYS.reduce((acc, k) => acc + (lesson.stages[k] ? 1 : 0), 0);
}

export function getLessonStatus(lesson: Lesson): LessonStatus {
  const count = getLessonStageCount(lesson);
  if (count === 3) return 'mastered';
  if (count > 0) return 'reviewing';
  return 'not-started';
}

export function getLessonMasteryFraction(lesson: Lesson): number {
  return getLessonStageCount(lesson) / 3;
}

export interface UnitProgress {
  key: string; // `${subjectId}::${trimester}::${unit}`
  subject: Subject;
  trimester: Trimester;
  unit: string;
  lessons: Lesson[];
  totalLessons: number;
  masteredLessons: number;
  unfinishedLessons: Lesson[];
  checkmarksDone: number;
  checkmarksTotal: number;
  lessonDoneCount: number;
  rulesWrittenCount: number;
  exercisesDoneCount: number;
  hasAnyActivity: boolean;
  status: UnitStatus;
  percent: number;
}

export function getUnitGroupKey(subjectId: string, trimester: Trimester, unit: string): string {
  return `${subjectId}::${trimester}::${unit}`;
}

/**
 * Smart Unit Status prevents alert spam:
 * - All lessons 0/3 and no notes -> 'not-started' (NO alert)
 * - At least 1 lesson has 1+ check OR saved note, and not all lessons are 3/3 -> 'incomplete' (ALERT)
 * - Every lesson in unit is 3/3 -> 'completed' (resolved)
 */
export function computeUnitProgressList(lessons: Lesson[]): UnitProgress[] {
  const buckets = new Map<string, { subjectId: string; trimester: Trimester; unit: string; lessons: Lesson[] }>();
  for (const l of lessons) {
    const key = getUnitGroupKey(l.subjectId, l.trimester, l.unit);
    const existing = buckets.get(key);
    if (existing) {
      existing.lessons.push(l);
    } else {
      buckets.set(key, { subjectId: l.subjectId, trimester: l.trimester, unit: l.unit, lessons: [l] });
    }
  }

  const list: UnitProgress[] = [];
  for (const [key, b] of buckets.entries()) {
    const subject = SUBJECT_BY_ID.get(b.subjectId);
    if (!subject) continue;
    const totalLessons = b.lessons.length;
    const masteredLessons = b.lessons.filter((l) => getLessonStatus(l) === 'mastered').length;
    const unfinishedLessons = b.lessons.filter((l) => getLessonStatus(l) !== 'mastered');
    const lessonDoneCount = b.lessons.filter((l) => l.stages.lessonDone).length;
    const rulesWrittenCount = b.lessons.filter((l) => l.stages.rulesWritten).length;
    const exercisesDoneCount = b.lessons.filter((l) => l.stages.exercisesDone).length;
    const checkmarksDone = lessonDoneCount + rulesWrittenCount + exercisesDoneCount;
    const checkmarksTotal = totalLessons * 3;
    const hasAnyActivity = b.lessons.some(
      (l) => getLessonStageCount(l) > 0 || l.notes.trim().length > 0
    );

    let status: UnitStatus = 'not-started';
    if (totalLessons > 0 && masteredLessons === totalLessons) {
      status = 'completed';
    } else if (hasAnyActivity) {
      status = 'incomplete';
    }

    const percent = checkmarksTotal === 0 ? 0 : Math.round((checkmarksDone / checkmarksTotal) * 100);

    list.push({
      key,
      subject,
      trimester: b.trimester,
      unit: b.unit,
      lessons: b.lessons,
      totalLessons,
      masteredLessons,
      unfinishedLessons,
      checkmarksDone,
      checkmarksTotal,
      lessonDoneCount,
      rulesWrittenCount,
      exercisesDoneCount,
      hasAnyActivity,
      status,
      percent,
    });
  }

  return list.sort((a, b) => {
    if (a.subject.order !== b.subject.order) return a.subject.order - b.subject.order;
    if (a.trimester !== b.trimester) return a.trimester - b.trimester;
    return a.unit.localeCompare(b.unit, 'ar');
  });
}

export function computeUnfinishedUnitAlerts(lessons: Lesson[]): UnitProgress[] {
  return computeUnitProgressList(lessons).filter((u) => u.status === 'incomplete');
}

export interface SubjectStats {
  subject: Subject;
  totalLessons: number;
  masteredLessons: number;
  inProgressLessons: number;
  weakSpotLessons: number;
  percent: number;
}

export function computeSubjectStats(subject: Subject, lessons: Lesson[]): SubjectStats {
  const list = lessons.filter((l) => l.subjectId === subject.id);
  const totalLessons = list.length;
  const masteredLessons = list.filter((l) => getLessonStatus(l) === 'mastered').length;
  const inProgressLessons = list.filter((l) => getLessonStatus(l) === 'reviewing').length;
  const weakSpotLessons = list.filter((l) => l.weakSpot).length;
  const percent =
    totalLessons === 0
      ? 0
      : Math.round((list.reduce((s, l) => s + getLessonMasteryFraction(l), 0) / totalLessons) * 100);
  return { subject, totalLessons, masteredLessons, inProgressLessons, weakSpotLessons, percent };
}

export function computeWeightedMastery(subjects: Subject[], lessons: Lesson[]): number {
  let weighted = 0;
  let totalCoeff = 0;
  for (const subject of subjects) {
    const st = computeSubjectStats(subject, lessons);
    if (st.totalLessons === 0) continue;
    weighted += st.percent * subject.coefficient;
    totalCoeff += subject.coefficient;
  }
  return totalCoeff === 0 ? 0 : Math.round(weighted / totalCoeff);
}

export function computePillarBreakdown(lessons: Lesson[]) {
  const groups = [
    { key: 'snv', label: 'العلوم الطبيعية (×6)', color: '#7c3aed', subjects: SUBJECTS.filter((s) => s.pillar === 'snv') },
    { key: 'physics', label: 'الفيزياء (×5)', color: '#14b8a6', subjects: SUBJECTS.filter((s) => s.pillar === 'physics') },
    { key: 'math', label: 'الرياضيات (×5)', color: '#f97316', subjects: SUBJECTS.filter((s) => s.pillar === 'math') },
    { key: 'humanities', label: 'المواد الأدبية واللغات', color: '#f59e0b', subjects: SUBJECTS.filter((s) => s.pillar === 'humanities') },
  ];

  return groups.map((g) => {
    const weight = g.subjects.reduce((s, x) => s + x.coefficient, 0);
    const mastery = computeWeightedMastery(g.subjects, lessons);
    return {
      key: g.key,
      name: g.label,
      color: g.color,
      weight,
      mastery,
      // Slice size reflects official coefficient share so Donut matches BAC reality
      value: Math.max(1, weight),
    };
  });
}

export function getDaysUntilBac(examDateIso: string, now: Date = new Date()): number {
  const parts = examDateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((target.getTime() - today.getTime()) / 86_400_000));
}

export function getStudyRank(xp: number): { label: string; nextXp: number; levelPercent: number } {
  if (xp < 800) return { label: 'باحث صاعد', nextXp: 800, levelPercent: Math.round((xp / 800) * 100) };
  if (xp < 1800) {
    return {
      label: 'متفوق مثابر',
      nextXp: 1800,
      levelPercent: Math.round(((xp - 800) / 1000) * 100),
    };
  }
  return {
    label: 'نخبة البكالوريا',
    nextXp: 3000,
    levelPercent: Math.min(100, Math.round(((xp - 1800) / 1200) * 100)),
  };
}

export const getMedicalRank = getStudyRank;

export function estimateGradeFromMastery(percent: number): number {
  // Maps 0%..100% mastery realistically into 10.0..19.5 exam readiness scale
  return Number(Math.min(19.5, Math.max(9.0, 10 + (percent / 100) * 9.5)).toFixed(2));
}

export function getEffectiveGrades(gradeSim: GradeSimState, lessons: Lesson[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const subject of SUBJECTS) {
    if (gradeSim.autoSync) {
      const st = computeSubjectStats(subject, lessons);
      out[subject.id] = estimateGradeFromMastery(st.percent);
    } else {
      const val = gradeSim.manualGrades[subject.id] ?? 14;
      out[subject.id] = Math.min(20, Math.max(0, Number(val)));
    }
  }
  return out;
}

export interface SimulatorSummary {
  average: number;
  weightedSum: number;
  totalCoeff: number;
  gapToTarget: number;
  bestSubject: Subject;
  bestGainPerPoint: number;
}

export function computeSimulatorSummary(
  gradeSim: GradeSimState,
  lessons: Lesson[],
  targetAverage: number
): SimulatorSummary {
  const grades = getEffectiveGrades(gradeSim, lessons);
  let weightedSum = 0;
  for (const s of SUBJECTS) {
    weightedSum += (grades[s.id] ?? 0) * s.coefficient;
  }
  let totalCoeff = BASE_COEFFICIENT_SUM;
  if (gradeSim.includeSports) {
    weightedSum += Math.min(20, Math.max(0, gradeSim.sportsGrade)) * 1;
    totalCoeff += 1;
  }
  const average = Number((weightedSum / totalCoeff).toFixed(2));

  // Highest gain per +1pt among subjects still below 20 (prioritizes ×6 and ×5)
  const candidates = SUBJECTS.filter((s) => (grades[s.id] ?? 0) < 20).sort((a, b) => {
    if (b.coefficient !== a.coefficient) return b.coefficient - a.coefficient;
    return (grades[a.id] ?? 0) - (grades[b.id] ?? 0);
  });
  const bestSubject = candidates[0] ?? SUBJECTS[0];
  const bestGainPerPoint = Number((bestSubject.coefficient / totalCoeff).toFixed(3));

  return {
    average,
    weightedSum: Number(weightedSum.toFixed(2)),
    totalCoeff,
    gapToTarget: Number((targetAverage - average).toFixed(2)),
    bestSubject,
    bestGainPerPoint,
  };
}

export function formatShortArabicDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3) return dateKey;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  return days[d.getDay()];
}

export const computeLessonStatus = getLessonStatus;
export const getLessonCompletedCount = getLessonStageCount;
export const computeDaysUntilBac = getDaysUntilBac;

export function isLessonMastered(lesson: Lesson): boolean {
  return getLessonStatus(lesson) === 'mastered';
}

export function formatTimerClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${mins}:${secs}` : `${mins}:${secs}`;
}
