import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Clock,
  FileText,
  Layers,
  Monitor,
  PenTool,
  Play,
  RefreshCw,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SUBJECTS, SUBJECT_BY_ID } from '../data/subjects';
import type { Lesson, SessionActivity, SessionTimerMode, StudySession, Trimester } from '../types';
import { getLessonCompletedCount, isLessonMastered } from '../utils/metrics';

export const ACTIVITY_LABELS: Record<SessionActivity, string> = {
  'new-lesson': 'فهم درس جديد',
  resume: 'متابعة الدراسة',
  review: 'مراجعة درس سابق',
  exercises: 'حل التمارين والمواضيع',
  flashcards: 'مراجعة البطاقات',
  'free-focus': 'حصة تركيز حرّة',
};

const ACTIVITY_ITEMS: { id: SessionActivity; label: string; icon: typeof BookOpen }[] = [
  { id: 'new-lesson', label: 'فهم درس جديد', icon: BookOpen },
  { id: 'resume', label: 'متابعة الدراسة', icon: Play },
  { id: 'review', label: 'مراجعة درس سابق', icon: RefreshCw },
  { id: 'exercises', label: 'حل التمارين والمواضيع', icon: PenTool },
  { id: 'flashcards', label: 'مراجعة البطاقات', icon: Layers },
  { id: 'free-focus', label: 'حصة تركيز حرّة', icon: Sparkles },
];

const TIMER_MODES: { id: SessionTimerMode; label: string }[] = [
  { id: '25/5', label: '25 / 5' },
  { id: '50/10', label: '50 / 10' },
  { id: 'custom', label: 'مخصص' },
  { id: 'stopwatch', label: 'ساعة إيقاف' },
  { id: 'none', label: 'بدون مؤقت' },
];

const TRIMESTER_BADGE: Record<Trimester, string> = {
  1: 'ف1',
  2: 'ف2',
  3: 'ف3',
};

function getTimeGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'ليلة هادئة للدراسة';
  if (h < 12) return 'صباح الخير والهمّة';
  if (h < 18) return 'طاب يومك بالتركيز';
  return 'مساء الخير والسكينة';
}

interface UnitSummary {
  unit: string;
  trimester: Trimester;
  total: number;
  mastered: number;
  hasInProgress: boolean;
  firstOrder: number;
}

interface StudySessionLauncherProps {
  lessons: Lesson[];
  lastSession: StudySession | null;
  activeSession: StudySession | null;
  defaultCustomMinutes: number;
  isModal?: boolean;
  onStartSession: (session: StudySession, openInDesk: boolean) => void;
  onResumeLast: (session: StudySession) => void;
  onDismiss: () => void;
}

export function StudySessionLauncher({
  lessons,
  lastSession,
  activeSession,
  defaultCustomMinutes,
  isModal = false,
  onStartSession,
  onResumeLast,
  onDismiss,
}: StudySessionLauncherProps) {
  const [activity, setActivity] = useState<SessionActivity>(
    activeSession?.activity ?? lastSession?.activity ?? 'new-lesson'
  );
  // Strict cascade: starts empty unless modal was opened with an explicit valid active session
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedUnit, setSelectedUnit] = useState<string>('');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');

  const [timerMode, setTimerMode] = useState<SessionTimerMode>(
    activeSession?.timerMode ?? lastSession?.timerMode ?? '50/10'
  );
  const [customMinutes, setCustomMinutes] = useState<number>(
    activeSession?.customMinutes ?? defaultCustomMinutes
  );

  // Free focus & flashcards make Unit and Lesson optional
  const isFreeOrCards = activity === 'free-focus' || activity === 'flashcards';

  // Prioritize high-coefficient subjects first (×6, ×5, then rest)
  const orderedSubjects = useMemo(
    () =>
      [...SUBJECTS].sort((a, b) => {
        if (b.coefficient !== a.coefficient) return b.coefficient - a.coefficient;
        return a.order - b.order;
      }),
    []
  );

  const subjectProgressMap = useMemo(() => {
    const map = new Map<string, { pct: number; mastered: number; total: number }>();
    for (const s of SUBJECTS) {
      const sLessons = lessons.filter((l) => l.subjectId === s.id);
      const total = sLessons.length;
      if (total === 0) {
        map.set(s.id, { pct: 0, mastered: 0, total: 0 });
        continue;
      }
      const totalChecks = sLessons.reduce((sum, l) => sum + getLessonCompletedCount(l), 0);
      const mastered = sLessons.filter((l) => isLessonMastered(l)).length;
      map.set(s.id, { pct: Math.round((totalChecks / (total * 3)) * 100), mastered, total });
    }
    return map;
  }, [lessons]);

  // Step 2: Units strictly filtered by selected subject
  const subjectUnits = useMemo<UnitSummary[]>(() => {
    if (!selectedSubjectId) return [];
    const map = new Map<string, UnitSummary>();
    const sLessons = lessons
      .filter((l) => l.subjectId === selectedSubjectId)
      .sort((a, b) => a.trimester - b.trimester || a.order - b.order);

    for (const l of sLessons) {
      const existing = map.get(l.unit);
      const mastered = isLessonMastered(l);
      const started = getLessonCompletedCount(l) > 0;
      if (!existing) {
        map.set(l.unit, {
          unit: l.unit,
          trimester: l.trimester,
          total: 1,
          mastered: mastered ? 1 : 0,
          hasInProgress: started && !mastered,
          firstOrder: l.order,
        });
      } else {
        existing.total += 1;
        if (mastered) existing.mastered += 1;
        if (started && !mastered) existing.hasInProgress = true;
        if (l.trimester < existing.trimester) existing.trimester = l.trimester;
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => a.trimester - b.trimester || a.firstOrder - b.firstOrder
    );
  }, [lessons, selectedSubjectId]);

  // Step 3: Lessons strictly filtered by selected subject + selected unit
  const unitLessons = useMemo(() => {
    if (!selectedSubjectId || !selectedUnit) return [];
    return lessons
      .filter((l) => l.subjectId === selectedSubjectId && l.unit === selectedUnit)
      .sort((a, b) => a.order - b.order);
  }, [lessons, selectedSubjectId, selectedUnit]);

  const recommendedLessonId = useMemo(() => {
    const firstIncomplete = unitLessons.find((l) => !isLessonMastered(l));
    return firstIncomplete?.id ?? null;
  }, [unitLessons]);

  const lastSubject = lastSession ? SUBJECT_BY_ID.get(lastSession.subjectId) : undefined;
  const lastLesson = lastSession?.lessonId
    ? lessons.find((l) => l.id === lastSession.lessonId)
    : undefined;

  const greeting = getTimeGreeting();

  const handleSelectSubject = (nextId: string) => {
    setSelectedSubjectId(nextId);
    // Strict cascade reset: never carry stale unit or lesson across subjects
    setSelectedUnit('');
    setSelectedLessonId('');
  };

  const handleSelectUnit = (nextUnit: string) => {
    setSelectedUnit(nextUnit);
    // Strict cascade reset: never carry stale lesson across units
    setSelectedLessonId('');
  };

  const canStart = isFreeOrCards
    ? Boolean(selectedSubjectId)
    : Boolean(selectedSubjectId && selectedUnit && selectedLessonId);

  const missingHint = useMemo(() => {
    if (canStart) return '';
    if (isFreeOrCards) return 'اختر المادة للبدء';
    if (!selectedSubjectId) return 'اختر المادة ثم الوحدة ثم الدرس للبدء';
    if (!selectedUnit) return 'اختر الوحدة ثم الدرس للبدء';
    return 'اختر الدرس للبدء';
  }, [canStart, isFreeOrCards, selectedSubjectId, selectedUnit]);

  const launch = (openInDesk: boolean) => {
    if (!canStart) return;
    const chosenLesson = selectedLessonId
      ? unitLessons.find((l) => l.id === selectedLessonId)
      : undefined;
    const session: StudySession = {
      id: `sess-${Date.now()}`,
      subjectId: selectedSubjectId,
      unitId: isFreeOrCards ? (selectedUnit || undefined) : chosenLesson?.unit ?? selectedUnit,
      lessonId: isFreeOrCards ? (chosenLesson?.id || undefined) : chosenLesson?.id,
      activity,
      timerMode,
      customMinutes: timerMode === 'custom' ? Math.min(180, Math.max(5, customMinutes)) : undefined,
      startedAt: new Date().toISOString(),
      status: 'active',
    };
    onStartSession(session, openInDesk);
  };

  const selectedSubject = selectedSubjectId ? SUBJECT_BY_ID.get(selectedSubjectId) : undefined;
  const selectedLessonObj = selectedLessonId
    ? unitLessons.find((l) => l.id === selectedLessonId)
    : undefined;

  return (
    <div
      className={
        isModal
          ? 'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/42 backdrop-blur-[8px] overflow-y-auto'
          : 'relative z-20 min-h-[calc(100vh-68px)] flex items-center justify-center px-3 sm:px-4 py-5 sm:py-8'
      }
      role="dialog"
      aria-modal={isModal ? 'true' : undefined}
      aria-label="بدء حصة دراسة"
    >
      <div
        className="w-full max-w-[920px] max-h-[92vh] overflow-y-auto p-5 sm:p-7 space-y-5 view-spring border border-[var(--border-strong)]"
        style={{
          borderRadius: 'var(--radius-frame)',
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 84%, transparent)',
          backdropFilter: 'blur(22px) saturate(135%)',
          WebkitBackdropFilter: 'blur(22px) saturate(135%)',
          boxShadow: '0 24px 64px -24px rgba(8, 3, 20, 0.56), inset 0 1px 0 rgba(255, 232, 248, 0.18)',
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[var(--accent)] tracking-wide">{greeting}</p>
            <h1 className="text-xl sm:text-[26px] font-extrabold text-[var(--text-primary)] leading-tight">
              بدء حصة دراسة جديدة
            </h1>
            {/* Subtle Breadcrumb Cascade Indicator */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[var(--text-muted)] pt-0.5">
              <span className={selectedSubjectId ? 'text-[var(--teal)]' : 'text-[var(--accent)]'}>
                {selectedSubject ? selectedSubject.shortNameAr : '1. المادة'}
              </span>
              <ChevronLeft className="w-3 h-3 opacity-60" />
              <span className={selectedUnit ? 'text-[var(--teal)]' : selectedSubjectId ? 'text-[var(--accent)]' : ''}>
                {selectedUnit ? selectedUnit.slice(0, 26) : '2. الوحدة'}
              </span>
              <ChevronLeft className="w-3 h-3 opacity-60" />
              <span className={selectedLessonId ? 'text-[var(--teal)]' : selectedUnit ? 'text-[var(--accent)]' : ''}>
                {selectedLessonObj ? selectedLessonObj.title.slice(0, 28) : '3. الدرس'}
              </span>
            </div>
          </div>
          {isModal && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="إغلاق"
              className="w-11 h-11 min-w-[44px] min-h-[44px] med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Resume Last Session Banner */}
        {lastSession && lastSubject && (
          <div
            className="p-3 sm:px-4 border border-[var(--border-color)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-3"
            style={{ borderRadius: 'var(--radius-inner)' }}
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--teal)]">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>متابعة آخر حصة • {lastSubject.shortNameAr}</span>
              </div>
              <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                {lastLesson ? lastLesson.title : ACTIVITY_LABELS[lastSession.activity]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onResumeLast(lastSession)}
              className="min-h-[44px] px-4 med-pill bg-[var(--teal-soft)] border border-[var(--teal)]/35 text-[var(--teal)] hover:bg-[var(--teal)] hover:text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer transition-colors shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>متابعة الآن</span>
            </button>
          </div>
        )}

        {/* Activity Type Strip (shows clearly when free-focus / flashcards make steps 2-3 optional) */}
        <section className="space-y-2">
          <p className="text-xs font-extrabold text-[var(--text-secondary)]">نوع الحصة</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {ACTIVITY_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected = activity === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivity(item.id)}
                  className={`min-h-[44px] px-2.5 py-2 border flex items-center justify-center sm:justify-start gap-1.5 text-right transition-all cursor-pointer ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-inner)' }}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      selected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span className="text-[11px] sm:text-xs font-bold leading-tight truncate">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* STEP 1: Choose Subject */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
              1. اختر المادة
            </h2>
            {!selectedSubjectId && (
              <span className="text-[11px] font-bold text-[var(--accent)]">
                مطلوب للمتابعة إلى الوحدات
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {orderedSubjects.map((subj) => {
              const selected = selectedSubjectId === subj.id;
              const prog = subjectProgressMap.get(subj.id) ?? { pct: 0, mastered: 0, total: 0 };
              return (
                <button
                  key={subj.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectSubject(subj.id)}
                  className={`min-h-[68px] p-3 border text-right flex flex-col justify-between gap-2 transition-all cursor-pointer ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                  style={{
                    borderRadius: 'var(--radius-inner)',
                    boxShadow: selected ? `0 0 18px -6px ${subj.color}66` : undefined,
                  }}
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: subj.color }}
                        aria-hidden="true"
                      />
                      <span className="text-xs sm:text-[13px] font-extrabold leading-tight truncate text-[var(--text-primary)]">
                        {subj.nameAr}
                      </span>
                    </span>
                    <span
                      dir="ltr"
                      className="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-secondary)] tabular-nums shrink-0"
                    >
                      ×{subj.coefficient}
                    </span>
                  </div>
                  <div className="w-full space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] font-bold text-[var(--text-muted)]">
                      <span>{prog.mastered}/{prog.total} دروس</span>
                      <span dir="ltr" className="tabular-nums text-[var(--text-secondary)]">
                        {prog.pct}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-black/20 overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${prog.pct}%`,
                          backgroundColor: selected ? 'var(--accent)' : subj.color,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* STEP 2: Choose Unit (Unlocked strictly after selecting Subject) */}
        <section
          className={`space-y-2.5 pt-3 border-t border-[var(--border-color)] transition-opacity ${
            selectedSubjectId ? 'opacity-100' : 'opacity-45'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
              2. اختر الوحدة{isFreeOrCards ? ' (اختياري)' : ''}
            </h2>
            {selectedSubject && (
              <span className="text-[11px] font-bold text-[var(--teal)]">
                {subjectUnits.length} وحدات رسمية في {selectedSubject.shortNameAr}
              </span>
            )}
          </div>

          {!selectedSubjectId ? (
            <div
              className="p-4 border border-dashed border-[var(--border-color)] bg-[var(--bg-subtle)] text-center text-xs font-bold text-[var(--text-muted)]"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              اختر المادة في الخطوة 1 لعرض وحداتها الرسمية
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pl-1">
              {subjectUnits.map((u) => {
                const selected = selectedUnit === u.unit;
                const done = u.mastered === u.total && u.total > 0;
                return (
                  <button
                    key={u.unit}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSelectUnit(u.unit)}
                    className={`min-h-[58px] px-3.5 py-2.5 border text-right flex flex-col justify-between gap-1.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                    style={{ borderRadius: 'var(--radius-inner)' }}
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <span
                          className="px-1.5 py-0.5 text-[10px] font-extrabold rounded bg-[var(--bg-surface)] text-[var(--accent)] shrink-0"
                        >
                          {TRIMESTER_BADGE[u.trimester]}
                        </span>
                        <span className="text-xs font-extrabold leading-snug text-[var(--text-primary)] text-right">
                          {u.unit}
                        </span>
                      </span>
                      {!done && (
                        <span
                          title="وحدة غير مكتملة"
                          className="w-2 h-2 rounded-full bg-[var(--amber)] shrink-0 mt-1"
                        />
                      )}
                      {done && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--emerald)] shrink-0 mt-0.5" />
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-[var(--text-muted)] tabular-nums">
                      {u.mastered} / {u.total} دروس مكتملة
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* STEP 3: Choose Lesson (Unlocked strictly after selecting Unit) */}
        <section
          className={`space-y-2.5 pt-3 border-t border-[var(--border-color)] transition-opacity ${
            selectedUnit ? 'opacity-100' : 'opacity-45'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
              3. اختر الدرس للبدء{isFreeOrCards ? ' (اختياري)' : ''}
            </h2>
            {selectedUnit && (
              <span className="text-[11px] font-bold text-[var(--teal)]">
                {unitLessons.length} دروس داخل الوحدة
              </span>
            )}
          </div>

          {!selectedUnit ? (
            <div
              className="p-4 border border-dashed border-[var(--border-color)] bg-[var(--bg-subtle)] text-center text-xs font-bold text-[var(--text-muted)]"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              {isFreeOrCards
                ? 'يمكنك البدء مباشرة دون تحديد درس، أو اختيار وحدة ثم درس لتوجيه التذكير الذكي.'
                : 'اختر الوحدة في الخطوة 2 لعرض دروسها'}
            </div>
          ) : (
            <div className="space-y-2 max-h-[240px] overflow-y-auto pl-1">
              {unitLessons.map((l) => {
                const selected = selectedLessonId === l.id;
                const count = getLessonCompletedCount(l);
                const mastered = isLessonMastered(l);
                const hasNotes = Boolean(l.notes && l.notes.trim().length > 0);
                const isRecommended = recommendedLessonId === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedLessonId(l.id)}
                    className={`w-full min-h-[54px] px-3.5 py-2.5 border text-right flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                    style={{ borderRadius: 'var(--radius-inner)' }}
                  >
                    <div className="min-w-0 flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-[13px] font-bold text-[var(--text-primary)] leading-snug">
                        {l.title}
                      </span>
                      {isRecommended && !mastered && (
                        <span className="px-2 py-0.5 text-[10px] font-extrabold med-pill bg-[var(--teal-soft)] text-[var(--teal)] border border-[var(--teal)]/30 shrink-0">
                          موصى به
                        </span>
                      )}
                      {hasNotes && (
                        <span
                          title="يحتوي على ملاحظات محفوظة"
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--amber)] shrink-0"
                        >
                          <FileText className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    {/* Strict 3-checkmark mastery dots */}
                    <div className="flex items-center gap-1.5 shrink-0" aria-label={`الإتقان ${count} من 3`}>
                      <div className="flex items-center gap-1">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="w-2.5 h-2.5 rounded-full border transition-colors"
                            style={{
                              backgroundColor: i < count ? 'var(--emerald)' : 'transparent',
                              borderColor: i < count ? 'var(--emerald)' : 'var(--border-strong)',
                            }}
                          />
                        ))}
                      </div>
                      <span dir="ltr" className="text-[11px] font-extrabold tabular-nums text-[var(--text-muted)]">
                        {count}/3
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Timer Strip */}
        <section className="pt-3 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-xs font-extrabold text-[var(--text-secondary)] flex items-center gap-1.5 shrink-0">
            <Timer className="w-3.5 h-3.5" />
            <span>المؤقت</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {TIMER_MODES.map((tm) => {
              const selected = timerMode === tm.id;
              const isNumericRatio = tm.id === '25/5' || tm.id === '50/10';
              return (
                <button
                  key={tm.id}
                  type="button"
                  dir={isNumericRatio ? 'ltr' : undefined}
                  onClick={() => setTimerMode(tm.id)}
                  className={`min-h-[40px] px-3.5 med-pill text-xs font-bold border cursor-pointer transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {tm.label}
                </button>
              );
            })}
            {timerMode === 'custom' && (
              <input
                type="number"
                dir="ltr"
                min={5}
                max={180}
                step={5}
                aria-label="مدة المؤقت المخصص"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value) || 40)}
                className="med-input w-20 h-10 px-2 text-sm font-bold text-center tabular-nums"
              />
            )}
          </div>
        </section>

        {/* Actions + Validation Hint */}
        <div className="pt-4 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              disabled={!canStart}
              onClick={() => launch(false)}
              className={`min-h-[50px] px-7 med-pill text-[15px] font-extrabold inline-flex items-center justify-center gap-2 transition-all ${
                canStart
                  ? 'btn-glow-coral cursor-pointer'
                  : 'bg-[var(--bg-subtle)] border border-[var(--border-color)] text-[var(--text-muted)] opacity-60 cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>ابدأ الدراسة</span>
            </button>

            <button
              type="button"
              disabled={!canStart}
              onClick={() => launch(true)}
              className={`min-h-[48px] px-4 med-pill border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                canStart
                  ? 'border-[var(--teal)]/50 bg-[var(--teal-soft)] text-[var(--teal)] hover:bg-[var(--teal)] hover:text-white cursor-pointer'
                  : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-muted)] opacity-55 cursor-not-allowed'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>فتح في وضع الطاولة</span>
            </button>

            {missingHint && (
              <span role="status" className="text-xs font-bold text-[var(--amber)]">
                {missingHint}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] px-3 text-xs sm:text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>العودة إلى لوحة التحكم</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
