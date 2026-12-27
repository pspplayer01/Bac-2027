import {
  ArrowLeft,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  CloudRain,
  Coffee,
  Eye,
  FileText,
  Layers,
  ListChecks,
  Minimize2,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
  Volume2,
  VolumeX,
  Waves,
  Wind,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientParticlesOverlay, WeatherTogglePill } from '../components/AmbientParticlesOverlay';
import { BarryTrail } from '../components/BarryTrail';
import { LivingLandscape } from '../components/LivingLandscape';
import { SmartReminderBar } from '../components/SmartReminderBar';
import {
  NOTE_TAG_LABELS,
  STAGE_KEYS,
  STAGE_SHORT_LABELS,
  SUBJECT_BY_ID,
  SUBJECTS,
} from '../data/subjects';
import type {
  AmbientWeather,
  ColorMode,
  CompanionState,
  DailyGoal,
  DeskLayoutMode,
  Lesson,
  MistakeEntry,
  NoteTag,
  ReminderSettings,
  StageKey,
  StudyReminder,
  StudySession,
  ThemeId,
} from '../types';
import { AMBIENT_SOUNDS, ambientAudio, type AmbientSoundId } from '../utils/ambientAudio';
import {
  formatTimerClock,
  getDaysUntilBac,
  getLessonCompletedCount,
  getLessonStatus,
} from '../utils/metrics';

export type TimerMode = '25/5' | '50/10' | 'custom' | 'stopwatch';

export interface SharedTimerState {
  mode: TimerMode;
  phase: 'focus' | 'break';
  subjectId: string;
  goalId: string;
  running: boolean;
  secondsLeft: number;
  elapsedSeconds: number;
  totalSeconds: number;
}

export interface DeskModeWorkspaceProps {
  theme: ThemeId;
  colorMode: ColorMode;
  oledBlack: boolean;
  oledDim?: number;
  disableParticles?: boolean;
  ambientWeather?: AmbientWeather;
  deskLayout?: DeskLayoutMode;
  bacExamDate?: string;
  companion: CompanionState;
  lessons: Lesson[];
  mistakes?: MistakeEntry[];
  activeSession: StudySession | null;
  reminderSettings: ReminderSettings;
  bookmarkedReminders: StudyReminder[];
  dailyGoals: DailyGoal[];
  timer: SharedTimerState;
  customMinutes: number;
  todayMinutes: number;
  celebrating: boolean;
  celebrationText: string | null;
  onExit: () => void;
  onToggleOledBlack: () => void;
  onChangeOledDim?: (dim: number) => void;
  onChangeAmbientWeather?: (weather: AmbientWeather) => void;
  onChangeDeskLayout?: (layout: DeskLayoutMode) => void;
  onToggleTimerRun: () => void;
  onResetTimer: () => void;
  onAddTimerMinutes: (minutes: number) => void;
  onChangeMode: (mode: TimerMode) => void;
  onChangeSubject: (subjectId: string) => void;
  onSwitchLesson: (lesson: Lesson) => void;
  onCompleteNow: () => void;
  onToggleStage: (lessonId: string, stage: StageKey) => void;
  onUpdateLesson: (lessonId: string, patch: Partial<Lesson>) => void;
  onToggleGoal: (goalId: string) => void;
  onAddGoal: (title: string, subjectId?: string, lessonId?: string) => void;
  onToggleBookmarkReminder: (reminder: StudyReminder) => void;
  onAddCustomReminder?: (reminder: StudyReminder) => void;
  onUpdateCompanion: (patch: Partial<CompanionState>) => void;
  onToggleFavoriteIslamic: (quoteId: string) => void;
}

const SCRATCHPAD_STORAGE_KEY = 'bac2027_desk_scratchpad';

const SOUND_ICONS: Record<AmbientSoundId, typeof CloudRain> = {
  rain: CloudRain,
  brown: Waves,
  night: Wind,
};

const QUICK_NOTE_TAGS: NoteTag[] = ['key-rule', 'bac-trap'];

const LAYOUT_OPTIONS: Array<{ id: DeskLayoutMode; label: string; icon: typeof Layers }> = [
  { id: 'focus', label: 'تركيز', icon: Target },
  { id: 'tracking', label: 'متابعة', icon: ListChecks },
  { id: 'ambient', label: 'هدوء', icon: Eye },
];

type WakeLockSentinelLike = {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: string, listener: () => void) => void;
};

export function DeskModeWorkspace({
  theme,
  colorMode,
  oledBlack,
  oledDim = 0,
  disableParticles = false,
  ambientWeather = 'off',
  deskLayout: controlledLayout,
  bacExamDate = '2027-06-13',
  companion,
  lessons,
  mistakes = [],
  activeSession,
  reminderSettings,
  bookmarkedReminders,
  dailyGoals,
  timer,
  customMinutes,
  todayMinutes,
  celebrating,
  celebrationText,
  onExit,
  onToggleOledBlack,
  onChangeOledDim,
  onChangeAmbientWeather,
  onChangeDeskLayout,
  onToggleTimerRun,
  onResetTimer,
  onAddTimerMinutes,
  onChangeMode,
  onChangeSubject,
  onSwitchLesson,
  onCompleteNow,
  onToggleStage,
  onUpdateLesson,
  onToggleGoal,
  onAddGoal,
  onToggleBookmarkReminder,
  onAddCustomReminder,
  onUpdateCompanion,
  onToggleFavoriteIslamic,
}: DeskModeWorkspaceProps) {
  const [now, setNow] = useState(() => new Date());
  const [localLayout, setLocalLayout] = useState<DeskLayoutMode>(controlledLayout ?? 'focus');
  const [dockTab, setDockTab] = useState<'goals' | 'notes'>('goals');
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [noteDrawerOpen, setNoteDrawerOpen] = useState(false);

  // Ambient chrome auto-hide state
  const [ambientChromeVisible, setAmbientChromeVisible] = useState(true);
  const ambientHideTimerRef = useRef<number | null>(null);

  // Screen Wake Lock API state (optional with graceful fallback)
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockNotice, setWakeLockNotice] = useState<string | null>(null);
  const wakeLockSentinelRef = useRef<WakeLockSentinelLike | null>(null);

  // Ambient Web Audio API state
  const [activeSound, setActiveSound] = useState<AmbientSoundId | null>(null);
  const [soundVolume, setSoundVolume] = useState(0.35);
  const [soundMuted, setSoundMuted] = useState(false);

  // Live notes & scratchpad state
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSavedTick, setNoteSavedTick] = useState(false);
  const saveTimerRef = useRef<number | null>(null);
  const [scratchpad, setScratchpad] = useState<string>(() => {
    try {
      return window.localStorage.getItem(SCRATCHPAD_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });

  const layout = controlledLayout ?? localLayout;

  const handleSetLayout = useCallback(
    (next: DeskLayoutMode) => {
      setLocalLayout(next);
      onChangeDeskLayout?.(next);
      if (next === 'ambient') {
        setAmbientChromeVisible(true);
      }
    },
    [onChangeDeskLayout]
  );

  // Sync local layout if controlled prop updates
  useEffect(() => {
    if (controlledLayout) setLocalLayout(controlledLayout);
  }, [controlledLayout]);

  // Ambient auto-hide chrome after 3.2s idle; reveal smoothly on tap/mousemove/keypress
  const wakeAmbientChrome = useCallback(() => {
    if (layout !== 'ambient') return;
    setAmbientChromeVisible(true);
    if (ambientHideTimerRef.current) window.clearTimeout(ambientHideTimerRef.current);
    ambientHideTimerRef.current = window.setTimeout(() => {
      setAmbientChromeVisible(false);
    }, 3200);
  }, [layout]);

  useEffect(() => {
    if (layout !== 'ambient') {
      setAmbientChromeVisible(true);
      if (ambientHideTimerRef.current) window.clearTimeout(ambientHideTimerRef.current);
      return;
    }
    wakeAmbientChrome();
    const events: Array<keyof WindowEventMap> = ['mousemove', 'pointerdown', 'touchstart', 'keydown'];
    events.forEach((ev) => window.addEventListener(ev, wakeAmbientChrome, { passive: true }));
    return () => {
      if (ambientHideTimerRef.current) window.clearTimeout(ambientHideTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, wakeAmbientChrome));
    };
  }, [layout, wakeAmbientChrome]);

  // Keyboard shortcuts: Space (play/pause when not typing), Escape (exit Desk Mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (noteDrawerOpen) {
          setNoteDrawerOpen(false);
          return;
        }
        onExit();
        return;
      }

      if (e.code === 'Space' && !isTyping) {
        e.preventDefault();
        onToggleTimerRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [noteDrawerOpen, onExit, onToggleTimerRun]);

  // Toggle optional Screen Wake Lock API cleanly
  const handleToggleWakeLock = async () => {
    setWakeLockNotice(null);
    if (wakeLockActive && wakeLockSentinelRef.current) {
      try {
        await wakeLockSentinelRef.current.release();
      } catch {
        // ignore
      }
      wakeLockSentinelRef.current = null;
      setWakeLockActive(false);
      return;
    }

    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') {
      setWakeLockNotice('ميزة إبقاء الشاشة غير مدعومة في هذا المتصفح.');
      window.setTimeout(() => setWakeLockNotice(null), 3200);
      return;
    }

    try {
      const sentinel = await nav.wakeLock.request('screen');
      wakeLockSentinelRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener('release', () => {
        setWakeLockActive(false);
      });
    } catch {
      setWakeLockNotice('تعذّر تفعيل إبقاء الشاشة مضاءة.');
      window.setTimeout(() => setWakeLockNotice(null), 3200);
    }
  };

  // Cleanup Wake Lock on unmount
  useEffect(() => {
    return () => {
      if (wakeLockSentinelRef.current && !wakeLockSentinelRef.current.released) {
        wakeLockSentinelRef.current.release().catch(() => undefined);
      }
    };
  }, []);

  // Strict Subject Sync: activeSession.subjectId ALWAYS takes precedence over timer.subjectId
  const activeSubjectId = activeSession?.subjectId ?? timer.subjectId ?? SUBJECTS[0].id;
  const activeSubject = SUBJECT_BY_ID.get(activeSubjectId) ?? SUBJECTS[0];

  useEffect(() => {
    if (activeSession?.subjectId && timer.subjectId !== activeSession.subjectId) {
      onChangeSubject(activeSession.subjectId);
    }
  }, [activeSession?.subjectId, timer.subjectId, onChangeSubject]);

  // Active lesson & unit navigation
  const subjectLessons = useMemo(
    () => lessons.filter((l) => l.subjectId === activeSubjectId).sort((a, b) => a.order - b.order),
    [lessons, activeSubjectId]
  );

  const currentLesson = useMemo(() => {
    if (activeSession?.lessonId) {
      const exact = lessons.find((l) => l.id === activeSession.lessonId);
      if (exact) return exact;
    }
    return subjectLessons.find((l) => getLessonCompletedCount(l) < 3) ?? subjectLessons[0];
  }, [activeSession?.lessonId, lessons, subjectLessons]);

  const unitLessons = useMemo(() => {
    if (!currentLesson) return subjectLessons;
    return subjectLessons.filter((l) => l.unit === currentLesson.unit);
  }, [currentLesson, subjectLessons]);

  const unitProgress = useMemo(() => {
    const totalChecks = unitLessons.length * 3;
    const doneChecks = unitLessons.reduce((sum, l) => sum + getLessonCompletedCount(l), 0);
    const masteredCount = unitLessons.filter((l) => getLessonStatus(l) === 'mastered').length;
    return {
      totalChecks,
      doneChecks,
      masteredCount,
      percent: totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0,
    };
  }, [unitLessons]);

  const nextUnfinishedLesson = useMemo(() => {
    const inUnit = unitLessons.find(
      (l) => l.id !== currentLesson?.id && getLessonCompletedCount(l) < 3
    );
    if (inUnit) return inUnit;
    return subjectLessons.find(
      (l) => l.id !== currentLesson?.id && getLessonCompletedCount(l) < 3
    );
  }, [unitLessons, subjectLessons, currentLesson?.id]);

  const handleCycleNextLesson = () => {
    const pool = unitLessons.length > 1 ? unitLessons : subjectLessons;
    if (pool.length <= 1) return;
    const idx = currentLesson ? pool.findIndex((l) => l.id === currentLesson.id) : -1;
    const next = pool[(idx + 1) % pool.length];
    if (next) onSwitchLesson(next);
  };

  // Sync live lesson note editor when active lesson changes
  useEffect(() => {
    setNoteDraft(currentLesson?.notes ?? '');
    setNoteSavedTick(false);
  }, [currentLesson?.id]);

  const handleNoteChange = (nextText: string) => {
    setNoteDraft(nextText);
    setNoteSavedTick(false);
    if (!currentLesson) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    const lessonId = currentLesson.id;
    saveTimerRef.current = window.setTimeout(() => {
      onUpdateLesson(lessonId, {
        notes: nextText,
        noteUpdatedAt: new Date().toISOString(),
      });
      setNoteSavedTick(true);
    }, 450);
  };

  const handleToggleNoteTag = (tag: NoteTag) => {
    if (!currentLesson) return;
    const existing = currentLesson.noteTags ?? [];
    const next = existing.includes(tag)
      ? existing.filter((t) => t !== tag)
      : [...existing, tag];
    onUpdateLesson(currentLesson.id, { noteTags: next });
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(SCRATCHPAD_STORAGE_KEY, scratchpad);
    } catch {
      // ignore storage errors
    }
  }, [scratchpad]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      ambientAudio.stop();
    };
  }, []);

  // Live clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const dateLabel = now.toLocaleDateString('ar-DZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const daysUntilBac = getDaysUntilBac(bacExamDate, now);

  // Ambient Web Audio soundscape controls
  const handleToggleSound = (id: AmbientSoundId) => {
    if (activeSound === id) {
      ambientAudio.stop();
      setActiveSound(null);
      return;
    }
    setSoundMuted(false);
    ambientAudio.setMuted(false);
    ambientAudio.play(id, soundVolume);
    setActiveSound(id);
  };

  const handleVolumeChange = (nextVol: number) => {
    setSoundVolume(nextVol);
    setSoundMuted(nextVol === 0);
    ambientAudio.setVolume(nextVol);
  };

  const handleToggleMute = () => {
    const next = !soundMuted;
    setSoundMuted(next);
    ambientAudio.setMuted(next);
  };

  // 120Hz smooth circular progress arc driven directly via ref
  const radius = 116;
  const circumference = 2 * Math.PI * radius;
  const arcRef = useRef<SVGCircleElement | null>(null);
  const timerSnapshotRef = useRef({
    mode: timer.mode,
    running: timer.running,
    secondsLeft: timer.secondsLeft,
    elapsedSeconds: timer.elapsedSeconds,
    totalSeconds: timer.totalSeconds,
    syncedAt: performance.now(),
  });

  useEffect(() => {
    timerSnapshotRef.current = {
      mode: timer.mode,
      running: timer.running,
      secondsLeft: timer.secondsLeft,
      elapsedSeconds: timer.elapsedSeconds,
      totalSeconds: timer.totalSeconds,
      syncedAt: performance.now(),
    };
  }, [timer.mode, timer.running, timer.secondsLeft, timer.elapsedSeconds, timer.totalSeconds]);

  useEffect(() => {
    let rafId = 0;

    const computeOffset = (ts: number) => {
      const snap = timerSnapshotRef.current;
      const dt = snap.running ? Math.max(0, (ts - snap.syncedAt) / 1000) : 0;

      if (snap.mode === 'stopwatch') {
        const smoothElapsed = snap.elapsedSeconds + dt;
        const pct = Math.min(1, (smoothElapsed % 3600) / 3600);
        return circumference * (1 - pct);
      }

      if (snap.totalSeconds <= 0) return circumference;
      const smoothLeft = Math.max(0, snap.secondsLeft - dt);
      const fracRemaining = Math.max(0, Math.min(1, smoothLeft / snap.totalSeconds));
      return circumference * (1 - fracRemaining);
    };

    const paint = (ts: number) => {
      if (arcRef.current) {
        arcRef.current.style.strokeDashoffset = `${computeOffset(ts)}`;
      }
      if (timerSnapshotRef.current.running) {
        rafId = window.requestAnimationFrame(paint);
      }
    };

    paint(performance.now());
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [
    layout,
    timer.running,
    timer.mode,
    timer.secondsLeft,
    timer.elapsedSeconds,
    timer.totalSeconds,
    circumference,
  ]);

  const displaySeconds = timer.mode === 'stopwatch' ? timer.elapsedSeconds : timer.secondsLeft;
  const stageCount = currentLesson ? getLessonCompletedCount(currentLesson) : 0;
  const completedGoals = dailyGoals.filter((g) => g.completed).length;

  const unitShortLabel = currentLesson?.unit
    ? currentLesson.unit.replace(/^الوحدة\s*\d+\s*:\s*/, '').slice(0, 26)
    : activeSubject.shortNameAr;

  const goalSuggestions = useMemo(() => {
    const suggestions: string[] = [];
    if (currentLesson) {
      suggestions.push(`إكمال الدرس: ${currentLesson.title.slice(0, 32)}`);
    }
    suggestions.push(`مراجعة 10 بطاقات ${activeSubject.shortNameAr}`);
    suggestions.push(`حل 3 تمارين في ${unitShortLabel}`);
    return suggestions;
  }, [currentLesson, activeSubject.shortNameAr, unitShortLabel]);

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newGoalTitle.trim();
    if (!cleaned) return;
    onAddGoal(cleaned, activeSubjectId, currentLesson?.id);
    setNewGoalTitle('');
  };

  // Combine OLED toggle + manual brightness dimmer slider (0..70%)
  const effectiveDimOpacity = Math.min(0.84, (oledBlack ? 0.52 : 0) + (oledDim / 100) * 0.85);

  const showChrome = layout !== 'ambient' || ambientChromeVisible;

  return (
    <div
      onClick={() => {
        if (layout === 'ambient' && !ambientChromeVisible) setAmbientChromeVisible(true);
      }}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden select-none sm:select-auto"
      style={{
        backgroundColor: oledBlack ? '#000000' : 'var(--bg-outer)',
        color: 'var(--text-primary)',
      }}
    >
      <LivingLandscape
        theme={theme}
        colorMode={colorMode}
        oledBlack={oledBlack}
        disableParticles={disableParticles}
      />

      <AmbientParticlesOverlay weather={ambientWeather} disabled={disableParticles} />

      {/* Smooth OLED True-Black + Manual Dimmer Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] transition-opacity duration-500"
        style={{
          backgroundColor: '#000000',
          opacity: effectiveDimOpacity,
        }}
      />

      {/* A. Slim Top Bar (auto-hides gracefully in Ambient mode) */}
      <header
        className={`relative z-20 min-h-[58px] shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-1.5 border-b border-[var(--border-color)]/60 backdrop-blur-md bg-[var(--bg-surface)]/55 transition-all duration-300 ${
          showChrome ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span
            dir="ltr"
            className="text-2xl font-bold tracking-wider tabular-nums text-[var(--text-primary)] ltr-isolate leading-none"
          >
            {hh}:{mm}
          </span>
          <span className="hidden md:inline text-xs font-bold text-[var(--text-muted)] truncate">
            {dateLabel}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[11px] font-bold text-[var(--accent)] whitespace-nowrap">
            <span>الباك:</span>
            <span dir="ltr" className="ltr-isolate tabular-nums">{daysUntilBac} يوم</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[11px] font-extrabold text-[var(--teal)] whitespace-nowrap">
            <span>اليوم:</span>
            <span dir="ltr" className="ltr-isolate tabular-nums">{todayMinutes} د</span>
          </span>
        </div>

        {/* Center 3-Layout Switcher (تركيز | متابعة | هدوء) */}
        <div
          role="tablist"
          aria-label="تخطيط وضع الطاولة"
          className="flex items-center gap-1 p-1 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)]"
        >
          {LAYOUT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = layout === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSetLayout(opt.id)}
                className={`min-h-[38px] px-3 sm:px-3.5 med-pill text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Left Controls: Weather, Dimmer, Wake Lock, OLED, Exit */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onChangeAmbientWeather && (
            <div className="hidden md:inline-flex">
              <WeatherTogglePill
                value={ambientWeather}
                onChange={onChangeAmbientWeather}
                compact
              />
            </div>
          )}

          {onChangeOledDim && (
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 min-h-[40px] med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)]">
              <Sun className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <input
                type="range"
                dir="ltr"
                min={0}
                max={70}
                step={5}
                value={oledDim}
                onChange={(e) => onChangeOledDim(Number(e.target.value))}
                aria-label="تعتيم الشاشة"
                title={`تعتيم الشاشة: ${oledDim}%`}
                className="w-16 accent-[var(--accent)] cursor-pointer"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleWakeLock}
            aria-pressed={wakeLockActive}
            title="إبقاء الشاشة مضاءة أثناء الدراسة"
            className={`min-h-[44px] px-3 med-pill border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              wakeLockActive
                ? 'border-[var(--emerald)]/60 bg-[var(--emerald-soft)] text-[var(--emerald)]'
                : 'border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span className="hidden xl:inline">{wakeLockActive ? 'الشاشة مستيقظة' : 'إبقاء الشاشة'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleOledBlack}
            aria-pressed={oledBlack}
            aria-label={oledBlack ? 'إلغاء OLED الأسود' : 'وضع OLED الأسود'}
            className={`min-h-[44px] px-3 med-pill border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              oledBlack
                ? 'border-[var(--amber)]/50 bg-[var(--amber-soft)] text-[var(--amber)]'
                : 'border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
            }`}
          >
            {oledBlack ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline">OLED</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="min-h-[44px] px-3.5 med-pill border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-extrabold text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Minimize2 className="w-4 h-4" />
            <span className="hidden sm:inline">العودة للوحة</span>
          </button>
        </div>
      </header>

      {/* Optional Wake Lock fallback notice */}
      {wakeLockNotice && (
        <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-40 px-4 py-2 med-pill border border-[var(--border-strong)] bg-[var(--bg-surface-strong)] text-xs font-bold text-[var(--text-primary)] backdrop-blur-md">
          {wakeLockNotice}
        </div>
      )}

      {/* B. Layout 3: AMBIENT SANCTUARY (هدوء) — Borderless Calm Tablet Stand */}
      {layout === 'ambient' && (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center gap-4">
          <p className="text-xs font-bold text-[var(--text-secondary)] opacity-85">
            {dateLabel} • متبقي للبكالوريا{' '}
            <span dir="ltr" className="ltr-isolate tabular-nums text-[var(--accent)]">
              {daysUntilBac}
            </span>{' '}
            يوم
          </p>

          <div
            dir="ltr"
            className="ltr-isolate tabular-nums text-7xl sm:text-8xl lg:text-[118px] font-extrabold tracking-wider text-[var(--text-primary)] leading-none"
            style={{ textShadow: '0 8px 40px rgba(0,0,0,0.45)' }}
          >
            {hh}:{mm}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-bold">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 med-pill border border-white/10"
              style={{ backgroundColor: `${activeSubject.color}24`, color: activeSubject.color }}
            >
              {activeSubject.shortNameAr}
            </span>
            {currentLesson && (
              <span className="text-[var(--text-secondary)] max-w-[420px] truncate">
                {currentLesson.title}
              </span>
            )}
          </div>

          {(timer.running || timer.elapsedSeconds > 0 || timer.secondsLeft < timer.totalSeconds) && (
            <button
              type="button"
              onClick={onToggleTimerRun}
              className="min-h-[48px] px-5 med-pill border border-[var(--border-strong)] bg-[var(--bg-surface)]/55 backdrop-blur-md inline-flex items-center gap-3 cursor-pointer hover:border-[var(--accent)] transition-colors"
            >
              {timer.running ? (
                <Pause className="w-4 h-4 text-[var(--accent)]" />
              ) : (
                <Play className="w-4 h-4 text-[var(--accent)]" />
              )}
              <span dir="ltr" className="ltr-isolate tabular-nums text-xl font-extrabold text-[var(--text-primary)]">
                {formatTimerClock(displaySeconds)}
              </span>
              <span className="text-xs font-bold text-[var(--text-muted)]">
                {timer.phase === 'break' ? 'استراحة' : 'تركيز'}
              </span>
            </button>
          )}

          {!ambientChromeVisible && (
            <p className="text-[11px] font-semibold text-[var(--text-muted)]/70 pt-2">
              المس الشاشة لإظهار أدوات التحكم
            </p>
          )}
        </main>
      )}

      {/* C. Layout 2: TRACKING (متابعة) — Unit Progress, Next Lesson, Goals & Quick Notes */}
      {layout === 'tracking' && (
        <main className="relative z-10 flex-1 min-h-0 overflow-y-auto w-full max-w-[1440px] mx-auto px-4 sm:px-7 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Right Column: Unit Progress + Current Lesson 3/3 + Next Lesson */}
          <section className="lg:col-span-7 glass-panel hud-glow-edge p-5 flex flex-col gap-4 justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 med-pill text-xs font-extrabold border border-white/10"
                    style={{
                      backgroundColor: `${activeSubject.color}28`,
                      color: activeSubject.color,
                    }}
                  >
                    {activeSubject.nameAr}
                  </span>
                  <span className="text-xs font-bold text-[var(--text-muted)]">
                    {currentLesson?.unit ?? 'المنهاج الرسمي'}
                  </span>
                </div>

                {/* Compact Persistent Timer Pill */}
                <div className="inline-flex items-center gap-2 px-3 min-h-[40px] med-pill border border-[var(--border-strong)] bg-[var(--bg-subtle)]">
                  <button
                    type="button"
                    onClick={onToggleTimerRun}
                    aria-label={timer.running ? 'إيقاف المؤقت' : 'تشغيل المؤقت'}
                    className="w-7 h-7 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] inline-flex items-center justify-center cursor-pointer"
                  >
                    {timer.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <span dir="ltr" className="ltr-isolate tabular-nums text-sm font-extrabold text-[var(--text-primary)]">
                    {formatTimerClock(displaySeconds)}
                  </span>
                </div>
              </div>

              {/* Unit Progress Bar */}
              <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-color)] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[var(--text-secondary)]">تقدم الوحدة الحالية</span>
                  <span dir="ltr" className="ltr-isolate tabular-nums text-[var(--emerald)]">
                    {unitProgress.masteredCount}/{unitLessons.length} دروس • {unitProgress.percent}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--bar-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(2, unitProgress.percent)}%`,
                      background: 'linear-gradient(90deg, var(--teal) 0%, var(--emerald) 100%)',
                    }}
                  />
                </div>
              </div>

              {/* Current Lesson Title & Strict 3/3 Controls */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <h1 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] leading-snug">
                    {currentLesson ? currentLesson.title : 'اختر درساً للبدء'}
                  </h1>
                  <span
                    dir="ltr"
                    className="ltr-isolate tabular-nums px-3 py-1 med-pill text-xs font-extrabold border shrink-0"
                    style={{
                      borderColor: stageCount === 3 ? 'var(--emerald)' : 'var(--border-strong)',
                      backgroundColor: stageCount === 3 ? 'var(--emerald-soft)' : 'var(--bg-subtle)',
                      color: stageCount === 3 ? 'var(--emerald)' : 'var(--text-primary)',
                    }}
                  >
                    {stageCount}/3
                  </span>
                </div>

                {currentLesson && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {STAGE_KEYS.map((key) => {
                      const checked = currentLesson.stages[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onToggleStage(currentLesson.id, key)}
                          className={`min-h-[54px] px-3 py-2.5 border flex items-center justify-center gap-2 text-xs font-extrabold cursor-pointer transition-all ${
                            checked
                              ? 'border-[var(--emerald)]/60 bg-[var(--emerald-soft)] text-[var(--emerald)]'
                              : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                          style={{ borderRadius: 'var(--radius-inner)' }}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-[var(--emerald)] text-[#072219]'
                                : 'border border-[var(--border-strong)]'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span>{STAGE_SHORT_LABELS[key]}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Next Unfinished Lesson Shortcut */}
            <div className="pt-3 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2">
              {nextUnfinishedLesson ? (
                <button
                  type="button"
                  onClick={() => onSwitchLesson(nextUnfinishedLesson)}
                  className="btn-glow-coral min-h-[46px] px-5 med-pill text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>الدرس التالي غير المكتمل: {nextUnfinishedLesson.title.slice(0, 32)}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <span className="text-xs font-bold text-[var(--emerald)] inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>جميع دروس هذه المادة متقنة!</span>
                </span>
              )}

              <button
                type="button"
                onClick={onCompleteNow}
                className="min-h-[44px] px-4 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:border-[var(--emerald)] hover:text-[var(--emerald)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تسجيل الجلسة</span>
              </button>
            </div>
          </section>

          {/* Left Column: Goals + Live Quick Notes */}
          <aside className="lg:col-span-5 glass-panel hud-glow-edge p-5 flex flex-col gap-4 min-h-0">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[var(--text-primary)] inline-flex items-center gap-2">
                  <Target className="w-4 h-4 text-[var(--teal)]" />
                  <span>أهداف اليوم ({completedGoals}/{dailyGoals.length})</span>
                </h2>
              </div>

              {dailyGoals.length === 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {goalSuggestions.slice(0, 2).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onAddGoal(s, activeSubjectId, currentLesson?.id)}
                      className="min-h-[36px] px-3 med-pill border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[11px] font-bold text-[var(--text-secondary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-[var(--accent)]" />
                      <span className="truncate max-w-[200px]">{s}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-[155px] overflow-y-auto pl-0.5">
                  {dailyGoals.map((goal) => (
                    <li key={goal.id}>
                      <button
                        type="button"
                        onClick={() => onToggleGoal(goal.id)}
                        className="w-full min-h-[42px] px-3 py-1.5 flex items-center gap-2.5 text-right border cursor-pointer"
                        style={{
                          backgroundColor: goal.completed ? 'var(--emerald-soft)' : 'var(--bg-subtle)',
                          borderColor: goal.completed ? 'var(--emerald)' : 'var(--border-color)',
                          borderRadius: 'var(--radius-inner)',
                        }}
                      >
                        <span
                          className="w-4 h-4 shrink-0 rounded-full border flex items-center justify-center"
                          style={{
                            borderColor: goal.completed ? 'var(--emerald)' : 'var(--border-strong)',
                            backgroundColor: goal.completed ? 'var(--emerald)' : 'transparent',
                            color: '#072219',
                          }}
                        >
                          {goal.completed && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span
                          className={`text-xs font-bold flex-1 truncate ${
                            goal.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {goal.title}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAddGoal} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newGoalTitle}
                  onChange={(e) => setNewGoalTitle(e.target.value)}
                  placeholder="إضافة هدف سريع..."
                  className="med-input flex-1 h-10 px-3 text-xs"
                />
                <button
                  type="submit"
                  aria-label="إضافة هدف"
                  className="h-10 w-10 med-pill bg-[var(--accent)] text-[var(--accent-ink)] inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="pt-3 border-t border-[var(--border-color)] flex-1 flex flex-col gap-2 min-h-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>ملاحظات الدرس السريعة</span>
                </span>
                <span className="text-[10.5px] font-bold text-[var(--emerald)]">
                  {noteSavedTick ? 'تم الحفظ ✓' : 'حفظ تلقائي'}
                </span>
              </div>

              {currentLesson && (
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_NOTE_TAGS.map((tag) => {
                    const active = (currentLesson.noteTags ?? []).includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleNoteTag(tag)}
                        className={`px-2.5 py-1 med-pill border text-[10.5px] font-bold cursor-pointer ${
                          active
                            ? tag === 'bac-trap'
                              ? 'border-[var(--rose)] bg-[var(--rose-soft)] text-[var(--rose)]'
                              : 'border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {NOTE_TAG_LABELS[tag]}
                      </button>
                    );
                  })}
                </div>
              )}

              <textarea
                value={noteDraft}
                onChange={(e) => handleNoteChange(e.target.value)}
                placeholder="دوّن القوانين أو الأفكار المهمة أثناء المتابعة..."
                className="med-input flex-1 min-h-[110px] w-full p-3 text-xs leading-relaxed resize-none"
              />
            </div>
          </aside>
        </main>
      )}

      {/* D. Layout 1: FOCUS (تركيز — Default) — Glowing Ring + Side Stage + Sound Mixer */}
      {layout === 'focus' && (
        <main className="relative z-10 flex-1 min-h-0 overflow-y-auto w-full max-w-[1480px] mx-auto px-4 sm:px-7 py-3 sm:py-4 grid grid-cols-1 lg:grid-cols-[1.63fr_1fr] gap-4 items-stretch">
          <section className="glass-panel hud-glow-edge p-4 sm:p-6 flex flex-col items-center justify-between gap-3 sm:gap-4">
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 med-pill text-[11px] font-extrabold border border-white/10"
                    style={{
                      backgroundColor: `${activeSubject.color}28`,
                      color: activeSubject.color,
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: activeSubject.color }}
                    />
                    <span>{activeSubject.shortNameAr}</span>
                  </span>
                  {currentLesson && (
                    <span className="text-[11px] font-bold text-[var(--text-muted)] truncate max-w-[260px]">
                      {currentLesson.unit}
                    </span>
                  )}
                </div>
                <h1 className="text-base sm:text-xl font-extrabold text-[var(--text-primary)] leading-snug truncate">
                  {currentLesson ? currentLesson.title : 'جلسة تركيز هادئة'}
                </h1>
              </div>

              {(unitLessons.length > 1 || subjectLessons.length > 1) && (
                <button
                  type="button"
                  onClick={handleCycleNextLesson}
                  className="min-h-[44px] px-3.5 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>تبديل الدرس</span>
                </button>
              )}
            </div>

            {/* Preset Mode Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 p-1 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)]">
              {([
                { id: '25/5', label: '25/5' },
                { id: '50/10', label: '50/10' },
                { id: 'custom', label: `مخصص (${customMinutes}د)` },
                { id: 'stopwatch', label: 'ساعة إيقاف' },
              ] as { id: TimerMode; label: string }[]).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  dir={m.id === '25/5' || m.id === '50/10' ? 'ltr' : undefined}
                  onClick={() => onChangeMode(m.id)}
                  className={`min-h-[38px] px-3.5 text-xs font-bold med-pill cursor-pointer transition-colors ${
                    timer.mode === m.id
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Luminous 260px Circular Timer Ring */}
            <div dir="ltr" className="relative flex items-center justify-center w-[256px] h-[256px] sm:w-[264px] sm:h-[264px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-7 rounded-full blur-2xl transition-opacity duration-700"
                style={{
                  background:
                    timer.phase === 'break'
                      ? 'radial-gradient(circle, rgba(87,214,203,0.28) 0%, transparent 72%)'
                      : 'radial-gradient(circle, rgba(244,135,119,0.28) 0%, rgba(190,167,255,0.18) 48%, transparent 74%)',
                  opacity: timer.running ? 0.95 : 0.45,
                }}
              />

              <svg viewBox="0 0 260 260" className="relative z-10 w-full h-full -rotate-90 overflow-visible">
                <defs>
                  <linearGradient id="desk-arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={timer.phase === 'break' ? 'var(--teal)' : 'var(--coral)'} />
                    <stop offset="55%" stopColor="var(--lavender)" />
                    <stop offset="100%" stopColor={timer.mode === 'stopwatch' ? 'var(--amber)' : 'var(--teal)'} />
                  </linearGradient>
                  <filter id="desk-arc-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <circle cx="130" cy="130" r={radius} fill="none" stroke="var(--bar-muted)" strokeWidth="10" />
                <circle
                  ref={arcRef}
                  cx="130"
                  cy="130"
                  r={radius}
                  fill="none"
                  stroke="url(#desk-arc-grad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={0}
                  filter="url(#desk-arc-glow)"
                />
              </svg>

              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center">
                <span
                  className="text-xs font-extrabold mb-1.5"
                  style={{ color: timer.phase === 'break' ? 'var(--teal)' : 'var(--accent)' }}
                >
                  {timer.mode === 'stopwatch'
                    ? 'وقت متواصل'
                    : timer.phase === 'focus'
                    ? 'جلسة تركيز'
                    : 'استراحة قصيرة'}
                </span>
                <span
                  dir="ltr"
                  className="font-extrabold text-[var(--text-primary)] tabular-nums desk-timer-num ltr-isolate leading-none text-5xl sm:text-[58px]"
                >
                  {formatTimerClock(displaySeconds)}
                </span>
              </div>
            </div>

            {/* Primary Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onToggleTimerRun}
                className="btn-glow-coral min-h-[50px] px-8 med-pill text-sm sm:text-base font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                {timer.running ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{timer.running ? 'إيقاف مؤقت' : 'ابدأ'}</span>
              </button>

              <button
                type="button"
                onClick={onResetTimer}
                aria-label="إعادة ضبط"
                title="إعادة ضبط"
                className="min-h-[50px] min-w-[50px] med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <RotateCcw className="w-5 h-5" />
              </button>

              {timer.mode !== 'stopwatch' && (
                <button
                  type="button"
                  onClick={() => onAddTimerMinutes(5)}
                  className="min-h-[50px] px-4 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>5 دقائق</span>
                </button>
              )}

              <button
                type="button"
                onClick={onCompleteNow}
                className="min-h-[50px] px-4 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:border-[var(--emerald)] hover:text-[var(--emerald)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تسجيل الجلسة</span>
              </button>
            </div>

            {/* Offline Ambient Sound Mixer */}
            <div className="w-full max-w-[620px] pt-2 border-t border-[var(--border-color)]/60 flex flex-wrap items-center justify-center gap-2">
              {AMBIENT_SOUNDS.map((sound) => {
                const Icon = SOUND_ICONS[sound.id];
                const isActive = activeSound === sound.id;
                return (
                  <button
                    key={sound.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleToggleSound(sound.id)}
                    className={`min-h-[38px] px-3.5 med-pill border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                      isActive
                        ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]'
                        : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{sound.label}</span>
                  </button>
                );
              })}

              <div className="flex items-center gap-1.5 px-2.5 py-1 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={soundMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                  className="w-7 h-7 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {soundMuted || soundVolume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 text-[var(--rose)]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[var(--teal)]" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="مستوى الصوت المحيط"
                  dir="ltr"
                  min={0}
                  max={1}
                  step={0.05}
                  value={soundMuted ? 0 : soundVolume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="w-16 sm:w-20 accent-[var(--teal)] cursor-pointer"
                />
              </div>
            </div>
          </section>

          {/* Smart Side Dock */}
          <aside className="glass-panel hud-glow-edge p-4 sm:p-5 flex flex-col gap-4 min-h-0">
            <div className="space-y-2.5 pb-3.5 border-b border-[var(--border-color)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[var(--text-primary)]">
                  إتقان الدرس الحالي
                </p>
                <span
                  dir="ltr"
                  className="ltr-isolate tabular-nums px-2.5 py-0.5 med-pill text-[11px] font-extrabold border inline-flex items-center gap-1"
                  style={{
                    borderColor: stageCount === 3 ? 'var(--emerald)' : 'var(--border-strong)',
                    backgroundColor: stageCount === 3 ? 'var(--emerald-soft)' : 'var(--bg-subtle)',
                    color: stageCount === 3 ? 'var(--emerald)' : 'var(--text-primary)',
                  }}
                >
                  {stageCount === 3 && <Sparkles className="w-3 h-3" />}
                  <span>{stageCount}/3</span>
                </span>
              </div>

              {currentLesson ? (
                <div className="grid grid-cols-3 gap-2">
                  {STAGE_KEYS.map((key) => {
                    const checked = currentLesson.stages[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onToggleStage(currentLesson.id, key)}
                        className={`min-h-[46px] px-2 py-2 border flex flex-col items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer transition-all ${
                          checked
                            ? 'border-[var(--emerald)]/60 bg-[var(--emerald-soft)] text-[var(--emerald)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                        style={{ borderRadius: 'var(--radius-inner)' }}
                      >
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center ${
                            checked
                              ? 'bg-[var(--emerald)] text-[#072219] checkmark-pop'
                              : 'border border-[var(--border-strong)]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="truncate max-w-full">{STAGE_SHORT_LABELS[key]}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  اختر درساً لمتابعة بوابة الإتقان (3/3).
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 p-1 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] shrink-0">
              <button
                type="button"
                onClick={() => setDockTab('goals')}
                className={`flex-1 min-h-[38px] med-pill text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  dockTab === 'goals'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                <span>أهداف اليوم ({completedGoals}/{dailyGoals.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setDockTab('notes')}
                className={`flex-1 min-h-[38px] med-pill text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  dockTab === 'notes'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>الملاحظات والمسودة</span>
              </button>
            </div>

            {dockTab === 'goals' ? (
              <div className="flex-1 min-h-0 flex flex-col gap-2.5">
                {dailyGoals.length === 0 ? (
                  <div className="flex-1 flex flex-col justify-center gap-2 py-2">
                    <p className="text-xs font-bold text-[var(--text-muted)] text-center">
                      اقتراحات سريعة من الوحدة الحالية:
                    </p>
                    {goalSuggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onAddGoal(s, activeSubjectId, currentLesson?.id)}
                        className="min-h-[42px] px-3 py-2 border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-right text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-2 cursor-pointer transition-colors"
                        style={{ borderRadius: 'var(--radius-inner)' }}
                      >
                        <Plus className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                        <span className="truncate">{s}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <ul className="flex-1 min-h-0 space-y-2 overflow-y-auto pl-0.5">
                    {dailyGoals.map((goal) => (
                      <li key={goal.id}>
                        <button
                          type="button"
                          onClick={() => onToggleGoal(goal.id)}
                          className="w-full min-h-[44px] px-3 py-2 flex items-center gap-2.5 text-right border cursor-pointer transition-colors"
                          style={{
                            backgroundColor: goal.completed ? 'var(--emerald-soft)' : 'var(--bg-subtle)',
                            borderColor: goal.completed ? 'var(--emerald)' : 'var(--border-color)',
                            borderRadius: 'var(--radius-inner)',
                          }}
                        >
                          <span
                            className="w-5 h-5 shrink-0 rounded-full border flex items-center justify-center"
                            style={{
                              borderColor: goal.completed ? 'var(--emerald)' : 'var(--border-strong)',
                              backgroundColor: goal.completed ? 'var(--emerald)' : 'transparent',
                              color: '#0f1f19',
                            }}
                          >
                            {goal.completed && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span
                            className={`text-xs font-bold flex-1 leading-snug ${
                              goal.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {goal.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <form onSubmit={handleAddGoal} className="flex items-center gap-2 pt-2 border-t border-[var(--border-color)] shrink-0">
                  <input
                    type="text"
                    value={newGoalTitle}
                    onChange={(e) => setNewGoalTitle(e.target.value)}
                    placeholder="إضافة هدف..."
                    className="med-input flex-1 h-11 px-3 text-xs"
                  />
                  <button
                    type="submit"
                    aria-label="إضافة هدف"
                    className="h-11 w-11 med-pill bg-[var(--accent)] text-[var(--accent-ink)] inline-flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto pl-0.5">
                {currentLesson && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[var(--text-secondary)]">
                        ملاحظات الدرس الحالي
                      </span>
                      <span className="text-[10.5px] font-bold text-[var(--emerald)]">
                        {noteSavedTick ? 'تم الحفظ تلقائياً ✓' : 'حفظ تلقائي'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {QUICK_NOTE_TAGS.map((tag) => {
                        const active = (currentLesson.noteTags ?? []).includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleToggleNoteTag(tag)}
                            className={`px-2.5 py-1 med-pill border text-[10.5px] font-bold cursor-pointer transition-colors ${
                              active
                                ? tag === 'bac-trap'
                                  ? 'border-[var(--rose)] bg-[var(--rose-soft)] text-[var(--rose)]'
                                  : 'border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]'
                                : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            {NOTE_TAG_LABELS[tag]}
                          </button>
                        );
                      })}
                    </div>

                    <textarea
                      value={noteDraft}
                      onChange={(e) => handleNoteChange(e.target.value)}
                      placeholder="سجّل قانوناً، فكرة، أو فخاً في البكالوريا..."
                      rows={4}
                      className="med-input w-full p-2.5 text-xs leading-relaxed resize-none"
                    />
                  </div>
                )}

                <div className="space-y-1.5 pt-2 border-t border-[var(--border-color)]">
                  <label htmlFor="desk-scratchpad" className="text-[11px] font-extrabold text-[var(--text-secondary)] block">
                    مسودة سريعة للحصة
                  </label>
                  <textarea
                    id="desk-scratchpad"
                    value={scratchpad}
                    onChange={(e) => setScratchpad(e.target.value)}
                    placeholder="اكتب معادلة أو فكرة سريعة هنا دون مغادرة وضع الطاولة..."
                    rows={3}
                    className="med-input w-full p-2.5 text-xs leading-relaxed resize-none"
                  />
                </div>
              </div>
            )}
          </aside>
        </main>
      )}

      {/* E. Bottom Horizon Stage: Smart Reminder + Pixel Barry */}
      <footer
        className={`relative z-20 pt-1 space-y-0.5 shrink-0 transition-opacity duration-300 ${
          layout === 'ambient' && !ambientChromeVisible ? 'opacity-90' : 'opacity-100'
        }`}
      >
        {(layout !== 'ambient' || ambientChromeVisible) && (
          <SmartReminderBar
            lessons={lessons}
            mistakes={mistakes}
            session={activeSession}
            settings={reminderSettings}
            bookmarkedReminders={bookmarkedReminders}
            timerRunning={timer.running && timer.phase === 'focus'}
            onToggleBookmark={onToggleBookmarkReminder}
            onAddCustomReminder={onAddCustomReminder}
            compact
          />
        )}
        <BarryTrail
          theme={theme}
          companion={companion}
          sleeping={timer.running && timer.phase === 'focus' && !celebrating}
          celebrating={celebrating}
          celebrationText={celebrationText}
          onUpdateCompanion={onUpdateCompanion}
          onToggleFavoriteIslamic={onToggleFavoriteIslamic}
        />
      </footer>
    </div>
  );
}
