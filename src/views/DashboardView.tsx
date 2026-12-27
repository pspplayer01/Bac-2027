import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { MathText } from '../components/MathText';
import { ACTIVITY_LABELS } from '../components/StudySessionLauncher';
import { STAGE_KEYS, STAGE_SHORT_LABELS, SUBJECTS, SUBJECT_BY_ID } from '../data/subjects';
import type {
  DailyGoal,
  Lesson,
  MedHubState,
  NavModule,
  RecommendationMode,
  SessionActivity,
  StageKey,
  StudySession,
} from '../types';
import { computeWeeklyAnalytics } from '../utils/analytics';
import {
  computeLessonStatus,
  computeSimulatorSummary,
  computeSubjectStats,
  computeUnfinishedUnitAlerts,
  computeUnitProgressList,
  computeWeightedMastery,
  formatTimerClock,
  getLessonCompletedCount,
} from '../utils/metrics';
import { computeStudyRecommendation } from '../utils/recommendations';
import { isCardDue } from '../utils/sm2';

export interface HomeTimerApi {
  mode: '25/5' | '50/10' | 'custom' | 'stopwatch';
  phase: 'focus' | 'break';
  running: boolean;
  secondsLeft: number;
  elapsedSeconds: number;
  totalSeconds: number;
  customMinutes: number;
  subjectId: string;
  onSelectMode: (m: '25/5' | '50/10' | 'custom' | 'stopwatch') => void;
  onChangeCustomMinutes: (mins: number) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSelectSubject: (id: string) => void;
}

interface DashboardViewProps {
  state: MedHubState;
  timer: HomeTimerApi;
  unfinishedUnitsCount: number;
  onToggleStage: (lessonId: string, stage: StageKey) => void;
  onOpenNoteDrawer: (lessonId: string) => void;
  onSaveLessonNote?: (lessonId: string, notes: string) => void;
  onOpenLauncher: () => void;
  onEndSession: () => void;
  onOpenDeskMode: () => void;
  onSwitchLesson?: (lesson: Lesson) => void;
  onSwitchSubject?: (subjectId: string) => void;
  onJumpToLesson?: (lesson: Lesson) => void;
  onPinToToday?: (lesson: Lesson) => void;
  onStartRecommendedPlan?: (payload: {
    subjectId: string;
    lessonId?: string;
    activity: SessionActivity;
    minutes: number;
  }) => void;
  onChangeRecommendationMode?: (mode: RecommendationMode) => void;
  onAddGoal: (title: string, subjectId?: string) => void;
  onToggleGoal: (goalId: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onNavigate: (mod: NavModule) => void;
}

const WEEKDAY_LABELS = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

const SUBJECT_BAR_GRADIENTS: Record<string, string> = {
  snv: 'linear-gradient(90deg, #10b981 0%, #34d399 100%)',
  math: 'linear-gradient(90deg, #8b5cf6 0%, #a78bfa 100%)',
  physics: 'linear-gradient(90deg, #ec4899 0%, #fb7185 100%)',
  arabic: 'linear-gradient(90deg, #d97706 0%, #fbbf24 100%)',
  philosophy: 'linear-gradient(90deg, #f59e0b 0%, #fcd34d 100%)',
};

const STEP_TITLES: Record<StageKey, string> = {
  lessonDone: 'فهم الدرس',
  rulesWritten: 'كتابة القواعد',
  exercisesDone: 'حل 3+ تمارين',
};

export function DashboardView({
  state,
  timer,
  onToggleStage,
  onOpenNoteDrawer,
  onOpenLauncher,
  onOpenDeskMode,
  onSwitchLesson,
  onSwitchSubject,
  onJumpToLesson,
  onPinToToday,
  onStartRecommendedPlan,
  onChangeRecommendationMode,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
  onNavigate,
}: DashboardViewProps) {
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [addingGoal, setAddingGoal] = useState(false);
  const [recMode, setRecMode] = useState<RecommendationMode>(
    state.settings.recommendationMode ?? 'balanced'
  );
  const [altIndex, setAltIndex] = useState(0);

  const activeSession: StudySession | null = state.activeSession ?? state.lastSession;
  const activeSubjectId = activeSession?.subjectId ?? timer.subjectId ?? 'snv';
  const activeSubject = SUBJECT_BY_ID.get(activeSubjectId) ?? SUBJECTS[0];

  const activeLesson: Lesson | undefined = useMemo(() => {
    if (activeSession?.lessonId) {
      const exact = state.lessons.find((l) => l.id === activeSession.lessonId);
      if (exact) return exact;
    }
    const subjectLessons = state.lessons.filter((l) => l.subjectId === activeSubjectId);
    return (
      subjectLessons.find((l) => computeLessonStatus(l) !== 'mastered') ??
      subjectLessons[0]
    );
  }, [activeSession?.lessonId, activeSubjectId, state.lessons]);

  const adjacentUnitLessons = useMemo(() => {
    if (!activeLesson) return [];
    const sameUnit = state.lessons.filter(
      (l) => l.subjectId === activeLesson.subjectId && l.unit === activeLesson.unit
    );
    return sameUnit.filter((l) => l.id !== activeLesson.id).slice(0, 3);
  }, [activeLesson, state.lessons]);

  // Core analytics
  const weightedMastery = useMemo(() => computeWeightedMastery(SUBJECTS, state.lessons), [state.lessons]);
  const unitList = useMemo(() => computeUnitProgressList(state.lessons), [state.lessons]);
  const unfinishedAlerts = useMemo(() => computeUnfinishedUnitAlerts(state.lessons), [state.lessons]);
  const simSummary = useMemo(
    () => computeSimulatorSummary(state.gradeSim, state.lessons, state.profile.targetAverage),
    [state.lessons, state.gradeSim, state.profile.targetAverage]
  );

  // Local offline recommendation engine (ماذا أدرس اليوم؟)
  const recommendation = useMemo(
    () =>
      computeStudyRecommendation({
        lessons: state.lessons,
        flashcards: state.flashcards,
        mistakes: state.mistakes,
        sessionHistory: state.sessionHistory,
        focusSessions: state.focusSessions,
        mode: recMode,
      }),
    [state.lessons, state.flashcards, state.mistakes, state.sessionHistory, state.focusSessions, recMode]
  );

  const displayedPick = useMemo(() => {
    if (recommendation.ranked.length === 0) return null;
    const safeIdx = altIndex % Math.min(4, recommendation.ranked.length);
    return recommendation.ranked[safeIdx] ?? recommendation.topPick;
  }, [recommendation, altIndex]);

  const totalLessons = state.lessons.length;
  const masteredLessons = useMemo(
    () => state.lessons.filter((l) => computeLessonStatus(l) === 'mastered').length,
    [state.lessons]
  );
  const completedUnitsCount = useMemo(
    () => unitList.filter((u) => u.status === 'completed').length,
    [unitList]
  );

  const primarySubjects = useMemo(() => {
    const order = ['snv', 'math', 'physics', 'arabic', 'philosophy'];
    return order
      .map((id) => SUBJECT_BY_ID.get(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((subj) => computeSubjectStats(subj, state.lessons));
  }, [state.lessons]);

  // Flashcards due preview
  const dueCards = useMemo(() => state.flashcards.filter((c) => isCardDue(c)), [state.flashcards]);
  const previewCard = useMemo(() => {
    const subjDue = dueCards.find((c) => c.subjectId === activeSubjectId);
    return subjDue ?? dueCards[0] ?? state.flashcards[0];
  }, [dueCards, activeSubjectId, state.flashcards]);

  // Top actionable alert
  const topAlert = useMemo(() => {
    if (unfinishedAlerts.length === 0) return null;
    const unit = unfinishedAlerts[0];
    const focusLesson =
      unit.lessons.find((l) => computeLessonStatus(l) === 'reviewing') ??
      unit.lessons.find((l) => computeLessonStatus(l) !== 'mastered') ??
      unit.lessons[0];
    return { unit, focusLesson };
  }, [unfinishedAlerts]);

  // Weekly analytics fed by real sessionHistory when available
  const weeklyAnalytics = useMemo(
    () => computeWeeklyAnalytics(state.sessionHistory, state.lessons),
    [state.sessionHistory, state.lessons]
  );

  const weeklyBars = useMemo(() => {
    if (weeklyAnalytics.hasAnyData) {
      const maxMin = Math.max(60, ...weeklyAnalytics.days.map((d) => d.minutes), 1);
      return {
        items: weeklyAnalytics.days.map((d, idx) => ({
          label: d.labelAr,
          minutes: d.minutes,
          pct: d.minutes === 0 ? 6 : Math.max(14, Math.round((d.minutes / maxMin) * 100)),
          isToday: idx === weeklyAnalytics.days.length - 1,
        })),
        totalHours: weeklyAnalytics.totalHours.toFixed(1),
        isRealSessionData: true,
      };
    }

    const recent = state.studyLogs.slice(-7);
    const maxMin = Math.max(60, ...recent.map((r) => r.minutes), 1);
    const totalMinutes = recent.reduce((acc, r) => acc + r.minutes, 0);
    return {
      items: WEEKDAY_LABELS.map((label, idx) => {
        const log = recent[idx];
        const minutes = log?.minutes ?? 0;
        return {
          label,
          minutes,
          pct: minutes === 0 ? 6 : Math.max(12, Math.round((minutes / maxMin) * 100)),
          isToday: idx === recent.length - 1,
        };
      }),
      totalHours: (totalMinutes / 60).toFixed(1),
      isRealSessionData: false,
    };
  }, [weeklyAnalytics, state.studyLogs]);

  // Daily goals + active unit suggestions
  const sortedGoals: DailyGoal[] = useMemo(() => state.dailyGoals.slice(0, 6), [state.dailyGoals]);
  const completedGoalsCount = useMemo(
    () => state.dailyGoals.filter((g) => g.completed).length,
    [state.dailyGoals]
  );
  const goalSuggestions = useMemo(() => {
    const out: string[] = [];
    if (activeLesson) out.push(`إكمال ${activeLesson.title.slice(0, 26)}`);
    out.push(`حل 3 تمارين في ${activeSubject.shortNameAr}`);
    return out;
  }, [activeLesson, activeSubject.shortNameAr]);

  // Timer circular SVG ring
  const timerProgress =
    timer.mode === 'stopwatch'
      ? Math.min(1, (timer.elapsedSeconds % 3600) / 3600)
      : timer.totalSeconds > 0
      ? Math.max(0, Math.min(1, 1 - timer.secondsLeft / timer.totalSeconds))
      : 0;
  const ringRadius = 56;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - timerProgress);
  const timerDisplay =
    timer.mode === 'stopwatch'
      ? formatTimerClock(timer.elapsedSeconds)
      : formatTimerClock(timer.secondsLeft);

  const activeStageCount = activeLesson ? getLessonCompletedCount(activeLesson) : 0;
  const targetAvg = state.profile.targetAverage || 17.5;
  const targetGaugePct = Math.min(100, Math.max(0, Math.round((simSummary.average / 20) * 100)));
  const targetMarkerPct = Math.min(100, Math.max(0, Math.round((targetAvg / 20) * 100)));

  const handleSubmitGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const t = newGoalTitle.trim();
    if (!t) return;
    onAddGoal(t, activeSubjectId);
    setNewGoalTitle('');
    setAddingGoal(false);
  };

  const handleModeSwitch = (mode: RecommendationMode) => {
    setRecMode(mode);
    setAltIndex(0);
    onChangeRecommendationMode?.(mode);
  };

  const handleStartPick = () => {
    if (!displayedPick) return;
    if (onStartRecommendedPlan) {
      onStartRecommendedPlan({
        subjectId: displayedPick.subject.id,
        lessonId: displayedPick.suggestedLesson?.id,
        activity: displayedPick.suggestedActivity,
        minutes: displayedPick.suggestedMinutes,
      });
    } else if (displayedPick.suggestedLesson && onSwitchLesson) {
      onSwitchLesson(displayedPick.suggestedLesson);
      onOpenDeskMode();
    } else {
      onOpenDeskMode();
    }
  };

  return (
    <div className="view-spring w-full space-y-3.5 pb-1">
      {/* HERO SECTION: ماذا سندرس اليوم؟ + 3 Distinctive Actions + Smart Local Recommendation */}
      <section className="glass-panel hud-glow-edge p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
              ماذا سندرس اليوم؟
            </h1>
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              اختر متابعة آخر درس أو ابدأ جلسة مركزة مع توصية محلية شفافة مبنية على معاملات البكالوريا وتقدمك الحقيقي.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
            {/* 1. Resume Last Study */}
            <button
              type="button"
              onClick={onOpenDeskMode}
              className="btn-glow-coral min-h-[52px] px-4 py-2 med-pill text-right inline-flex items-center gap-2.5 cursor-pointer"
            >
              <Play className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold leading-tight">متابعة الدراسة</p>
                <p className="text-[10.5px] opacity-90 truncate max-w-[140px]">
                  {activeSubject.shortNameAr} • {activeStageCount}/3
                </p>
              </div>
            </button>

            {/* 2. New Lesson */}
            <button
              type="button"
              onClick={onOpenLauncher}
              className="min-h-[52px] px-4 py-2 med-pill border border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-right inline-flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[var(--text-primary)] leading-tight">درس جديد</p>
                <p className="text-[10.5px] font-semibold text-[var(--text-muted)] truncate">
                  اختيار مادة ووحدة
                </p>
              </div>
            </button>

            {/* 3. Review Flashcards */}
            <button
              type="button"
              onClick={() => onNavigate('flashcards')}
              className="min-h-[52px] px-4 py-2 med-pill border border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-[var(--teal)] text-right inline-flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <Layers className="w-4 h-4 text-[var(--teal)] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[var(--text-primary)] leading-tight">مراجعة البطاقات</p>
                <p className="text-[10.5px] font-bold text-[var(--teal)] truncate">
                  <span dir="ltr" className="ltr-isolate tabular-nums">{dueCards.length}</span> مستحقة اليوم
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Embedded Transparent Recommendation Strip */}
        {displayedPick && (
          <div
            className="p-3.5 rounded-2xl border border-[var(--border-color)] flex flex-col gap-3"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: `${displayedPick.subject.color}28`, color: displayedPick.subject.color }}
                >
                  <Sparkles className="w-4 h-4" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-[var(--text-primary)]">
                      {altIndex === 0
                        ? recommendation.headlineAr
                        : `بديل مقترح: ${displayedPick.subject.nameAr}`}
                    </span>
                    <span
                      dir="ltr"
                      className="ltr-isolate tabular-nums px-2 py-0.5 med-pill text-[10px] font-extrabold bg-[var(--accent-soft)] text-[var(--accent)]"
                    >
                      ×{displayedPick.subject.coefficient} • {displayedPick.suggestedMinutes}m
                    </span>
                  </div>
                  <p className="text-[11.5px] font-semibold text-[var(--text-secondary)] leading-relaxed">
                    {altIndex === 0 ? recommendation.explanationAr : displayedPick.reasonAr}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleStartPick}
                className="min-h-[40px] px-4 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-95"
              >
                <Play className="w-3.5 h-3.5" />
                <span>ابدأ الخطة المقترحة</span>
              </button>

              <button
                type="button"
                onClick={() => handleModeSwitch('quick-25')}
                className={`min-h-[40px] px-3.5 med-pill border text-xs font-bold cursor-pointer transition-colors ${
                  recMode === 'quick-25'
                    ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]'
                    : 'border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                لدي 25 دقيقة فقط
              </button>

              <button
                type="button"
                onClick={() => handleModeSwitch('review-only')}
                className={`min-h-[40px] px-3.5 med-pill border text-xs font-bold cursor-pointer transition-colors ${
                  recMode === 'review-only'
                    ? 'border-[var(--lavender)] bg-[var(--lavender-soft)] text-[var(--lavender)]'
                    : 'border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                أريد المراجعة فقط
              </button>

              <button
                type="button"
                onClick={() => setAltIndex((i) => (i + 1) % Math.min(4, Math.max(1, recommendation.ranked.length)))}
                className="min-h-[40px] px-3.5 med-pill border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer transition-colors"
              >
                اختر مادة أخرى
              </button>

              <button
                type="button"
                onClick={onOpenLauncher}
                className="min-h-[40px] px-3 med-pill text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                سأختار بنفسي
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Row 1: Focus Timer Ring | Today's Goals (Compact Empty State) | Academic Progress Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3">
        {/* Card 1: Focus Timer Ring */}
        <section className="xl:col-span-4 glass-panel hud-glow-edge p-3.5 sm:p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-soft)' }}
              >
                <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[13px] font-extrabold text-[var(--text-primary)] truncate">
                  وقت التركيز
                </h2>
                <p className="text-[10.5px] font-semibold text-[var(--text-muted)] truncate">
                  {timer.phase === 'focus' ? 'جلسة تركيز' : 'استراحة قصيرة'} • {activeSubject.shortNameAr}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenDeskMode}
              className="text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer shrink-0"
            >
              وضع الطاولة
            </button>
          </div>

          <div className="flex items-center justify-center">
            <div className="relative w-[118px] h-[118px] flex items-center justify-center">
              <svg viewBox="0 0 136 136" className="w-full h-full -rotate-90" aria-hidden="true">
                <defs>
                  <linearGradient id="focus-ring-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--coral)" />
                    <stop offset="55%" stopColor="var(--lavender)" />
                    <stop offset="100%" stopColor="var(--teal)" />
                  </linearGradient>
                </defs>
                <circle cx="68" cy="68" r={ringRadius} fill="none" stroke="var(--bar-muted)" strokeWidth="8.5" />
                <circle
                  cx="68"
                  cy="68"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#focus-ring-grad)"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  dir="ltr"
                  className="ltr-isolate tabular-nums text-[24px] font-extrabold tracking-tight text-[var(--text-primary)] leading-none"
                >
                  {timerDisplay}
                </span>
                <span className="text-[10px] font-bold text-[var(--text-muted)] mt-1">
                  {timer.mode === 'stopwatch' ? 'إيقاف' : timer.mode === 'custom' ? `${timer.customMinutes}د` : timer.mode}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={timer.onToggleRun}
              className="btn-glow-coral flex-1 min-h-[42px] med-pill text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {timer.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timer.running ? 'إيقاف مؤقت' : 'ابدأ'}</span>
            </button>
            <button
              type="button"
              onClick={timer.onReset}
              aria-label="إعادة ضبط المؤقت"
              className="w-[42px] h-[42px] med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Card 2: Today's Goals (Compact Single-Row Empty State when 0/0) */}
        <section className="xl:col-span-4 glass-panel hud-glow-edge p-3.5 sm:p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--teal-soft)' }}
              >
                <Target className="w-4 h-4 text-[var(--teal)]" />
              </span>
              <h2 className="text-sm font-extrabold text-[var(--text-primary)]">أهداف اليوم</h2>
            </div>

            <div className="flex items-center gap-2">
              <span
                dir="ltr"
                className="ltr-isolate tabular-nums text-xs font-extrabold px-2.5 py-1 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] text-[var(--teal)]"
              >
                {completedGoalsCount} / {state.dailyGoals.length}
              </span>
              <button
                type="button"
                onClick={() => setAddingGoal((v) => !v)}
                aria-label="إضافة هدف يومي"
                className="w-9 h-9 med-pill bg-[var(--accent-soft)] text-[var(--accent)] hover:opacity-90 inline-flex items-center justify-center cursor-pointer"
              >
                {addingGoal ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {addingGoal && (
            <form onSubmit={handleSubmitGoal} className="flex gap-2">
              <input
                type="text"
                autoFocus
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="مثال: حل تمرينين في الأنزيمات..."
                className="med-input flex-1 h-10 px-3 text-xs"
              />
              <button
                type="submit"
                className="btn-glow-coral px-3.5 h-10 med-pill text-xs font-extrabold cursor-pointer shrink-0"
              >
                إضافة
              </button>
            </form>
          )}

          {sortedGoals.length === 0 ? (
            <div className="flex-1 flex flex-col justify-center gap-2">
              <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-dashed border-[var(--border-strong)]">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  لا توجد أهداف محددة لليوم بعد
                </span>
                <button
                  type="button"
                  onClick={() => setAddingGoal(true)}
                  className="text-xs font-extrabold text-[var(--accent)] hover:underline cursor-pointer shrink-0"
                >
                  + إضافة هدف
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {goalSuggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onAddGoal(s, activeSubjectId)}
                    className="min-h-[34px] px-2.5 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[var(--accent)] shrink-0" />
                    <span className="truncate max-w-[180px]">{s}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 flex-1 max-h-[168px] overflow-y-auto pl-0.5">
              {sortedGoals.map((goal) => {
                const subj = goal.subjectId ? SUBJECT_BY_ID.get(goal.subjectId) : undefined;
                return (
                  <div
                    key={goal.id}
                    className={`group flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-all ${
                      goal.completed
                        ? 'bg-[var(--emerald-soft)]/50 border-[var(--emerald)]/30'
                        : 'bg-[var(--bg-subtle)] border-[var(--border-color)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleGoal(goal.id)}
                      aria-label={goal.completed ? 'إلغاء إتمام الهدف' : 'إتمام الهدف'}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                        goal.completed
                          ? 'bg-[var(--emerald)] border-[var(--emerald)] text-[#0d1f18]'
                          : 'border-[var(--border-strong)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {goal.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-bold leading-snug truncate ${
                          goal.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {goal.title}
                      </p>
                      {subj && (
                        <span className="text-[10px] font-bold" style={{ color: subj.color }}>
                          {subj.shortNameAr}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label="حذف الهدف"
                      className="opacity-60 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--rose)] cursor-pointer p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Card 3: Academic Progress Summary + Live Projected BAC Grade */}
        <section className="md:col-span-2 xl:col-span-4 glass-panel hud-glow-edge p-3.5 sm:p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--lavender-soft)' }}
              >
                <Trophy className="w-3.5 h-3.5 text-[var(--lavender)]" />
              </span>
              <h2 className="text-[13px] font-extrabold text-[var(--text-primary)]">ملخص التقدم</h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
            >
              محاكي المعدلات
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div
              className="col-span-2 p-2.5 rounded-2xl border border-[var(--border-color)] flex items-center justify-between gap-3"
              style={{ background: 'var(--kpi-1-bg)' }}
            >
              <div className="space-y-1 min-w-0 flex-1">
                <span className="text-[10.5px] font-bold text-white/85 block">التقدم الموزون</span>
                <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-white/90 transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, weightedMastery))}%` }}
                  />
                </div>
              </div>
              <span dir="ltr" className="ltr-isolate tabular-nums text-[22px] font-extrabold text-white leading-none shrink-0">
                {weightedMastery}%
              </span>
            </div>
            <div className="p-2.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
              <span className="text-[10px] font-bold text-[var(--text-muted)] block">الدروس المتقنة</span>
              <span dir="ltr" className="ltr-isolate tabular-nums text-[17px] font-extrabold text-[var(--text-primary)] leading-tight">
                {masteredLessons} / {totalLessons}
              </span>
            </div>
            <div className="p-2.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
              <span className="text-[10px] font-bold text-[var(--text-muted)] block">الوحدات المكتملة</span>
              <span dir="ltr" className="ltr-isolate tabular-nums text-[17px] font-extrabold text-[var(--emerald)] leading-tight">
                {completedUnitsCount} / {unitList.length}
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-color)] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[var(--text-secondary)]">
                المعدل المتوقع
              </span>
              <span dir="ltr" className="ltr-isolate tabular-nums text-[17px] font-extrabold text-[var(--text-primary)] leading-none">
                {simSummary.average.toFixed(2)} <span className="text-[10.5px] font-bold text-[var(--text-muted)]">/ 20</span>
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-[var(--bar-muted)] overflow-visible">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${targetGaugePct}%`,
                  background: 'linear-gradient(90deg, var(--teal) 0%, var(--lavender) 55%, var(--coral) 100%)',
                }}
              />
              <span
                title={`الهدف +${targetAvg.toFixed(2)}`}
                className="absolute -top-1 -bottom-1 w-0.5 bg-white rounded-full"
                style={{ right: `${targetMarkerPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10.5px] font-bold">
              <span className="text-[var(--text-muted)]">
                الهدف: <span dir="ltr" className="ltr-isolate tabular-nums text-[var(--accent)]">+{targetAvg.toFixed(2)}</span>
              </span>
              <span style={{ color: simSummary.average >= targetAvg ? 'var(--emerald)' : 'var(--text-muted)' }}>
                {simSummary.average >= targetAvg
                  ? 'بلغت الهدف ✓'
                  : `متبقي ${(targetAvg - simSummary.average).toFixed(2)} نقطة`}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: Active Lesson 3-Step Horizontal Mastery Stepper | Unfinished Unit Alert Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <section className="xl:col-span-7 glass-panel hud-glow-edge p-3.5 sm:p-4 flex flex-col justify-between gap-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 med-pill"
                  style={{ backgroundColor: `${activeSubject.color}24`, color: activeSubject.color }}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>{activeSubject.nameAr}</span>
                </span>
                {activeSession && (
                  <span className="text-[var(--text-muted)]">• {ACTIVITY_LABELS[activeSession.activity]}</span>
                )}
              </div>

              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] leading-snug">
                {activeLesson ? activeLesson.title : 'اختر درساً للبدء'}
              </h2>
              {activeLesson && (
                <p className="text-xs font-semibold text-[var(--text-muted)]">{activeLesson.unit}</p>
              )}
            </div>

            {activeLesson && (
              <div className="flex items-center gap-2 shrink-0">
                <span
                  dir="ltr"
                  className="ltr-isolate tabular-nums px-2.5 py-1 med-pill text-xs font-extrabold border"
                  style={{
                    borderColor: activeStageCount === 3 ? 'var(--emerald)' : 'var(--border-strong)',
                    backgroundColor: activeStageCount === 3 ? 'var(--emerald-soft)' : 'var(--bg-subtle)',
                    color: activeStageCount === 3 ? 'var(--emerald)' : 'var(--text-primary)',
                  }}
                >
                  {activeStageCount} / 3
                </span>
                <button
                  type="button"
                  onClick={() => onOpenNoteDrawer(activeLesson.id)}
                  className="min-h-[38px] px-3 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>الملاحظات</span>
                </button>
              </div>
            )}
          </div>

          {activeLesson ? (
            <div className="relative py-1">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute top-[26px] inset-x-12 h-[3px] rounded-full bg-[var(--bar-muted)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
                {STAGE_KEYS.map((key, idx) => {
                  const done = activeLesson.stages[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onToggleStage(activeLesson.id, key)}
                      className={`p-3 rounded-2xl border flex sm:flex-col items-center gap-2.5 sm:text-center cursor-pointer transition-all ${
                        done
                          ? 'bg-[var(--emerald-soft)]/70 border-[var(--emerald)]/60'
                          : 'bg-[var(--bg-subtle)] border-[var(--border-color)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 font-extrabold text-sm ${
                          done ? 'checkmark-pop' : ''
                        }`}
                        style={{
                          background: done
                            ? 'linear-gradient(135deg, #34d399 0%, #10b981 100%)'
                            : 'var(--bg-surface-strong)',
                          color: done ? '#072219' : 'var(--text-secondary)',
                          border: done ? 'none' : '1.5px solid var(--border-strong)',
                        }}
                      >
                        {done ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[var(--text-primary)]">{STEP_TITLES[key]}</p>
                        <p
                          className="text-[10.5px] font-bold mt-0.5"
                          style={{ color: done ? 'var(--emerald)' : 'var(--text-muted)' }}
                        >
                          {done ? 'مكتمل ✓' : 'قيد الانتظار'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-5">
              <button
                type="button"
                onClick={onOpenLauncher}
                className="btn-glow-coral min-h-[44px] px-5 med-pill text-sm font-extrabold cursor-pointer"
              >
                اختر درس الحصة الآن
              </button>
            </div>
          )}

          {adjacentUnitLessons.length > 0 && onSwitchLesson && (
            <div className="pt-2.5 border-t border-[var(--border-color)] flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[var(--text-muted)] shrink-0">دروس أخرى في الوحدة:</span>
              {adjacentUnitLessons.map((lesson) => {
                const count = getLessonCompletedCount(lesson);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onSwitchLesson(lesson)}
                    className="min-h-[32px] px-2.5 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] hover:border-[var(--border-strong)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer max-w-[230px]"
                  >
                    <span className="truncate">{lesson.title}</span>
                    <span dir="ltr" className="ltr-isolate tabular-nums text-[10px] text-[var(--accent)] shrink-0">
                      {count}/3
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="xl:col-span-5 glass-panel hud-glow-edge p-3.5 sm:p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--rose-soft)' }}
              >
                <Bell className="w-4 h-4 text-[var(--rose)]" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[var(--text-primary)]">وحدات قيد الإكمال</h2>
                <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {unfinishedAlerts.length > 0
                    ? `${unfinishedAlerts.length} وحدات تحتاج إتمام`
                    : 'جميع الوحدات المبدوءة مكتملة'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-bold text-[var(--accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {topAlert ? (
            <div className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full shrink-0 bg-[var(--rose)]" />
                  <span className="text-[var(--accent)] font-extrabold">{topAlert.unit.subject.shortNameAr}</span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-secondary)] truncate">{topAlert.unit.unit}</span>
                </div>
                <p className="text-sm font-extrabold text-[var(--text-primary)] leading-snug line-clamp-2">
                  {topAlert.focusLesson.title}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {STAGE_KEYS.map((key) => {
                    const done = topAlert.focusLesson.stages[key];
                    return (
                      <span
                        key={key}
                        className="inline-flex items-center gap-1 text-[11px] font-bold"
                        style={{ color: done ? 'var(--emerald)' : 'var(--rose)' }}
                      >
                        {done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <X className="w-3.5 h-3.5 stroke-[2.5]" />}
                        <span>{STAGE_SHORT_LABELS[key]}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => onJumpToLesson?.(topAlert.focusLesson)}
                  className="btn-glow-coral min-h-[40px] px-4 med-pill text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>إكمال الدرس</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onPinToToday?.(topAlert.focusLesson)}
                  className="min-h-[40px] px-3 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pin className="w-3.5 h-3.5" />
                  <span>تثبيت لليوم</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-5 gap-2">
              <CheckCircle2 className="w-8 h-8 text-[var(--emerald)]" />
              <p className="text-sm font-extrabold text-[var(--text-primary)]">عمل ممتاز!</p>
              <p className="text-xs text-[var(--text-muted)]">لا توجد وحدات غير مكتملة حالياً.</p>
            </div>
          )}
        </section>
      </div>

      {/* Row 3: Subjects Bars | Flashcards Preview | Real Weekly Focus Bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3">
        <section className="xl:col-span-4 glass-panel hud-glow-edge p-3.5 sm:p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-extrabold text-[var(--text-primary)]">المواد الرئيسية</h2>
            <button
              type="button"
              onClick={() => onNavigate('curriculum')}
              className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
            >
              كل المواد
            </button>
          </div>

          <div className="space-y-1.5">
            {primarySubjects.map((stat) => {
              const grad = SUBJECT_BAR_GRADIENTS[stat.subject.id] ?? stat.subject.color;
              const isSelected = stat.subject.id === activeSubjectId;
              return (
                <button
                  key={stat.subject.id}
                  type="button"
                  onClick={() => onSwitchSubject?.(stat.subject.id)}
                  className={`w-full text-right space-y-1 py-1 px-2 -mx-2 rounded-xl cursor-pointer transition-colors ${
                    isSelected ? 'bg-[var(--bg-subtle)]' : 'hover:bg-[var(--bg-subtle)]/70'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[var(--text-primary)] flex items-center gap-1.5">
                      <span>{stat.subject.shortNameAr}</span>
                      <span dir="ltr" className="text-[10px] font-bold text-[var(--text-muted)]">
                        ×{stat.subject.coefficient}
                      </span>
                    </span>
                    <span dir="ltr" className="ltr-isolate tabular-nums text-[var(--text-secondary)]">
                      {stat.percent}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bar-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(3, stat.percent)}%`, background: grad }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="xl:col-span-4 glass-panel hud-glow-edge p-3.5 sm:p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--amber-soft)' }}
              >
                <Layers className="w-4 h-4 text-[var(--amber)]" />
              </span>
              <h2 className="text-sm font-extrabold text-[var(--text-primary)]">بطاقات المراجعة SM-2</h2>
            </div>
            <span
              dir="ltr"
              className="ltr-isolate tabular-nums px-2.5 py-0.5 med-pill text-[11px] font-extrabold"
              style={{
                backgroundColor: dueCards.length > 0 ? 'var(--accent-soft)' : 'var(--emerald-soft)',
                color: dueCards.length > 0 ? 'var(--accent)' : 'var(--emerald)',
              }}
            >
              {dueCards.length} مستحقة
            </span>
          </div>

          {previewCard ? (
            <div className="p-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-color)] flex-1 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-[var(--accent)]">
                  {SUBJECT_BY_ID.get(previewCard.subjectId)?.shortNameAr}
                </span>
                <span className="text-[var(--text-muted)] truncate max-w-[60%]">{previewCard.unit}</span>
              </div>
              <div className="text-[13px] font-bold text-[var(--text-primary)] leading-relaxed line-clamp-2">
                <MathText text={previewCard.front} />
              </div>
            </div>
          ) : (
            <div className="text-center text-xs text-[var(--text-muted)] py-6">
              لا توجد بطاقات مراجعة بعد.
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('flashcards')}
            className="btn-glow-coral w-full min-h-[42px] med-pill text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>ابدأ المراجعة الآن</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </section>

        <section className="md:col-span-2 xl:col-span-4 glass-panel hud-glow-edge p-3.5 sm:p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--coral-soft)' }}
              >
                <Star className="w-3.5 h-3.5 text-[var(--accent)]" />
              </span>
              <h2 className="text-[13px] font-extrabold text-[var(--text-primary)]">أداؤك هذا الأسبوع</h2>
            </div>

            <span dir="ltr" className="ltr-isolate tabular-nums text-xs font-extrabold text-[var(--accent)]">
              {weeklyBars.totalHours}h
            </span>
          </div>

          <div className="flex items-end justify-between gap-2 h-[104px] pt-2 pb-1 px-1">
            {weeklyBars.items.map((item) => (
              <div key={item.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="w-full max-w-[24px] h-[74px] rounded-full bg-[var(--bar-muted)] flex items-end overflow-hidden p-[2px]">
                  <div
                    title={`${item.label}: ${item.minutes} دقيقة`}
                    className="w-full rounded-full transition-all duration-500"
                    style={{
                      height: `${item.pct}%`,
                      background: item.isToday
                        ? 'linear-gradient(180deg, #ffb49a 0%, #f47285 100%)'
                        : 'linear-gradient(180deg, rgba(167,139,250,0.85) 0%, rgba(98,196,190,0.75) 100%)',
                    }}
                  />
                </div>
                <span
                  className={`text-[10px] font-bold whitespace-nowrap ${
                    item.isToday ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
            <span>
              السلسلة:{' '}
              <span dir="ltr" className="ltr-isolate tabular-nums font-extrabold text-[var(--text-primary)]">
                {state.profile.streakDays}
              </span>{' '}
              أيام
            </span>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-[var(--accent)] font-bold hover:underline cursor-pointer"
            >
              {weeklyBars.isRealSessionData ? 'تحليلات الأسبوع' : 'سجل الجلسات'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
