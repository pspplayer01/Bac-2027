import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientParticlesOverlay } from './components/AmbientParticlesOverlay';
import { BarryTrail } from './components/BarryTrail';
import { CommandPalette } from './components/CommandPalette';
import { FloatingSidebar } from './components/FloatingSidebar';
import { IncompleteToast, type ConciseToastMessage } from './components/IncompleteToast';
import { LessonNoteDrawer } from './components/LessonNoteDrawer';
import { LivingLandscape } from './components/LivingLandscape';
import { SettingsModal } from './components/SettingsModal';
import { SmartReminderBar } from './components/SmartReminderBar';
import { StudySessionLauncher } from './components/StudySessionLauncher';
import { TopBar } from './components/TopBar';
import { CELEBRATION_MESSAGES } from './data/companionQuotes';
import { createStarterState, getTodayKey } from './data/starterData';
import { toSubjectKey } from './data/studyReminders';
import { SUBJECT_BY_ID, SUBJECTS } from './data/subjects';
import type {
  AmbientWeather,
  BacPaperAttempt,
  ColorMode,
  CompanionState,
  DeskLayoutMode,
  Flashcard,
  GradeSimState,
  Lesson,
  MedHubState,
  MistakeEntry,
  NavModule,
  RecommendationMode,
  ReminderCategory,
  ReminderSettings,
  SessionActivity,
  StageKey,
  StartupPreference,
  StudyReminder,
  StudySession,
  StudySessionRecord,
  ThemeId,
  Trimester,
  UserProfile,
} from './types';
import { MISTAKE_ERROR_LABELS } from './utils/analytics';
import {
  computeUnfinishedUnitAlerts,
  getLessonCompletedCount,
  getLessonStatus,
} from './utils/metrics';
import { scheduleSm2, type Sm2Rating } from './utils/sm2';
import { applyTheme, loadState, normalizeCustomFocusMinutes, normalizeOledDim, saveState } from './utils/storage';
import {
  computeTimerSnapshot,
  extendTimerMinutesTransition,
  getPlannedSecondsForMode,
  loadPersistedTimer,
  pauseTimerTransition,
  resetTimerTransition,
  savePersistedTimer,
  startTimerTransition,
  type PersistedTimerState,
} from './utils/timerPersistence';
import { CurriculumView, type LessonFocusTarget } from './views/CurriculumView';
import { DashboardView } from './views/DashboardView';
import { DeskModeView, type SharedTimerState, type TimerMode } from './views/DeskModeView';
import { FlashcardsView } from './views/FlashcardsView';
import { FocusView } from './views/FocusView';
import { ProgressCenterView, type ProgressSubTab } from './views/ProgressCenterView';
import { SimulatorView } from './views/SimulatorView';
import { TrainingView, type TrainingSubTab } from './views/TrainingView';

function parseHashModule(): NavModule {
  const raw = window.location.hash.replace('#', '');
  if (
    raw === 'curriculum' ||
    raw === 'training' ||
    raw === 'notifications' ||
    raw === 'flashcards' ||
    raw === 'simulator' ||
    raw === 'focus' ||
    raw === 'dashboard'
  ) {
    return raw;
  }
  return 'dashboard';
}

export default function App() {
  const [state, setState] = useState<MedHubState>(() => loadState());
  const [activeModule, setActiveModule] = useState<NavModule>(() => parseHashModule());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('bac2027_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const handleToggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('bac2027_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Startup preference flow (applied once on initial mount)
  const [launcherOpen, setLauncherOpen] = useState<boolean>(() => {
    const initial = loadState();
    const hasHash = Boolean(window.location.hash && window.location.hash !== '#dashboard');
    if (hasHash) return false;
    return initial.settings.startupPreference === 'ask';
  });
  const [launcherIsModal, setLauncherIsModal] = useState(false);

  const [deskModeOpen, setDeskModeOpen] = useState<boolean>(() => {
    const initial = loadState();
    return initial.settings.startupPreference === 'desk';
  });

  // Navigation context
  const [selectedSubjectId, setSelectedSubjectId] = useState(SUBJECTS[0].id);
  const [currWeakOnly, setCurrWeakOnly] = useState(false);
  const [fcSubject, setFcSubject] = useState('all');
  const [fcUnit, setFcUnit] = useState('all');
  const [fcDueOnly, setFcDueOnly] = useState(true);
  const [notifSubTab, setNotifSubTab] = useState<ProgressSubTab>('alerts');
  const [trainingSubTab, setTrainingSubTab] = useState<TrainingSubTab>('mistakes');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [focusTarget, setFocusTarget] = useState<LessonFocusTarget | null>(null);
  const [homeNoteLessonId, setHomeNoteLessonId] = useState<string | null>(null);
  const [toast, setToast] = useState<ConciseToastMessage | null>(null);
  const [focusToastText, setFocusToastText] = useState<string | null>(null);
  const toastSeqRef = useRef(0);

  const homeNoteLesson = useMemo(
    () => (homeNoteLessonId ? state.lessons.find((l) => l.id === homeNoteLessonId) ?? null : null),
    [homeNoteLessonId, state.lessons]
  );

  // Companion celebration reaction
  const [celebrationSeq, setCelebrationSeq] = useState(0);
  const [celebrationText, setCelebrationText] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  // Timestamp-based persisted timer state (immune to sleep, tab switching, and reload drift)
  const [persistedTimer, setPersistedTimer] = useState<PersistedTimerState>(() => {
    const initial = loadState();
    return loadPersistedTimer(
      initial.activeSession?.subjectId ?? SUBJECTS[0].id,
      initial.settings.customFocusMinutes
    );
  });
  const [nowTickMs, setNowTickMs] = useState(() => Date.now());

  useEffect(() => {
    savePersistedTimer(persistedTimer);
  }, [persistedTimer]);

  // Derived shared timer view object for Dashboard, Focus, and Desk Mode
  const timer: SharedTimerState = useMemo(() => {
    const snap = computeTimerSnapshot(persistedTimer, nowTickMs);
    const totalSeconds =
      persistedTimer.mode === 'stopwatch'
        ? 0
        : Math.max(
            getPlannedSecondsForMode(
              persistedTimer.mode,
              persistedTimer.phase,
              state.settings.customFocusMinutes
            ),
            persistedTimer.plannedMinutes * 60
          );
    return {
      mode: persistedTimer.mode,
      phase: persistedTimer.phase,
      subjectId: persistedTimer.subjectId,
      goalId: persistedTimer.goalId ?? '',
      running: persistedTimer.running,
      secondsLeft: snap.secondsLeft,
      elapsedSeconds: snap.elapsedSeconds,
      totalSeconds,
    };
  }, [persistedTimer, nowTickMs, state.settings.customFocusMinutes]);

  // If startup preference is 'resume', auto-restore lastSession seamlessly
  const didResumeRef = useRef(false);
  useEffect(() => {
    if (didResumeRef.current) return;
    didResumeRef.current = true;
    if (
      state.settings.startupPreference === 'resume' &&
      !state.activeSession &&
      state.lastSession
    ) {
      setState((prev) => ({
        ...prev,
        activeSession: prev.lastSession ? { ...prev.lastSession, status: 'active' } : null,
      }));
    }
  }, [state.settings.startupPreference, state.activeSession, state.lastSession]);

  const unfinishedAlerts = useMemo(() => computeUnfinishedUnitAlerts(state.lessons), [state.lessons]);
  const unfinishedCount = unfinishedAlerts.length;
  const clearedAlertSet = useMemo(
    () => new Set(state.clearedAlertKeys ?? []),
    [state.clearedAlertKeys]
  );
  const unreadAlertsCount = useMemo(
    () => unfinishedAlerts.filter((u) => !clearedAlertSet.has(u.key)).length,
    [unfinishedAlerts, clearedAlertSet]
  );

  const todayMinutes = useMemo(() => {
    const key = getTodayKey();
    return state.studyLogs.find((l) => l.date === key)?.minutes ?? 0;
  }, [state.studyLogs]);

  // Keep Focus Timer subject strictly synced with activeSession.subjectId
  useEffect(() => {
    if (state.activeSession?.subjectId) {
      setPersistedTimer((prev) =>
        prev.subjectId === state.activeSession?.subjectId &&
        prev.lessonId === state.activeSession?.lessonId
          ? prev
          : {
              ...prev,
              subjectId: state.activeSession!.subjectId,
              lessonId: state.activeSession!.lessonId,
            }
      );
    }
  }, [state.activeSession?.subjectId, state.activeSession?.lessonId]);

  // Global Ctrl+K / Cmd+K Command Palette shortcut
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  const handleClearAllNotifications = useCallback(() => {
    setState((prev) => {
      const keys = computeUnfinishedUnitAlerts(prev.lessons).map((u) => u.key);
      return { ...prev, clearedAlertKeys: keys };
    });
  }, []);

  const handleRestoreAllNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, clearedAlertKeys: [] }));
  }, []);

  const handleToggleAlertCleared = useCallback((unitKey: string) => {
    setState((prev) => {
      const current = new Set(prev.clearedAlertKeys ?? []);
      if (current.has(unitKey)) current.delete(unitKey);
      else current.add(unitKey);
      return { ...prev, clearedAlertKeys: Array.from(current) };
    });
  }, []);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    applyTheme(
      state.settings.theme,
      state.settings.nightMode,
      state.settings.customCursor,
      state.settings.colorMode,
      state.settings.oledBlack
    );
  }, [
    state.settings.theme,
    state.settings.nightMode,
    state.settings.customCursor,
    state.settings.colorMode,
    state.settings.oledBlack,
  ]);

  useEffect(() => {
    const onHash = () => setActiveModule(parseHashModule());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const triggerCelebration = useCallback((customMsg?: string) => {
    setCelebrationSeq((n) => {
      const next = n + 1;
      setCelebrationText(customMsg ?? CELEBRATION_MESSAGES[next % CELEBRATION_MESSAGES.length]);
      return next;
    });
    setCelebrating(true);
    window.setTimeout(() => setCelebrating(false), 3200);
  }, []);

  const navigate = useCallback((mod: NavModule) => {
    setActiveModule(mod);
    setLauncherOpen(false);
    setLauncherIsModal(false);
    window.location.hash = mod;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenLauncherModal = useCallback(() => {
    setLauncherIsModal(true);
    setLauncherOpen(true);
  }, []);

  const handleStartSession = useCallback(
    (session: StudySession, openInDesk: boolean) => {
      setState((prev) => ({
        ...prev,
        activeSession: session,
        lastSession: session,
        settings:
          session.timerMode === 'custom' && session.customMinutes
            ? { ...prev.settings, customFocusMinutes: session.customMinutes }
            : prev.settings,
      }));
      setSelectedSubjectId(session.subjectId);
      if (session.timerMode !== 'none') {
        const cm = session.customMinutes ?? state.settings.customFocusMinutes;
        setPersistedTimer((prev) => ({
          ...resetTimerTransition(prev, session.timerMode as TimerMode, 'focus', cm),
          subjectId: session.subjectId,
          lessonId: session.lessonId,
        }));
      } else {
        setPersistedTimer((prev) => ({
          ...prev,
          subjectId: session.subjectId,
          lessonId: session.lessonId,
        }));
      }
      setLauncherOpen(false);
      setLauncherIsModal(false);
      if (openInDesk) {
        setDeskModeOpen(true);
      } else if (session.activity === 'flashcards') {
        setFcSubject(session.subjectId);
        setFcUnit('all');
        setFcDueOnly(true);
        navigate('flashcards');
      } else {
        navigate('dashboard');
      }
    },
    [navigate, state.settings.customFocusMinutes]
  );

  const handleResumeLastSession = useCallback(
    (last: StudySession) => {
      handleStartSession({ ...last, status: 'active' }, false);
    },
    [handleStartSession]
  );

  const handleEndSession = useCallback(() => {
    setState((prev) => ({
      ...prev,
      lastSession: prev.activeSession
        ? { ...prev.activeSession, status: 'paused' }
        : prev.lastSession,
      activeSession: null,
    }));
  }, []);

  // Settings handlers (switching to Fuji 8-Bit smartly enables Sakura if weather is currently Off)
  const handleChangeTheme = useCallback((theme: ThemeId) => {
    setState((prev) => {
      const currentWeather = prev.settings.ambientWeather ?? 'off';
      const nextWeather: AmbientWeather =
        theme === 'fuji8bit' && currentWeather === 'off' ? 'sakura' : currentWeather;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          theme,
          ambientWeather: nextWeather,
        },
      };
    });
  }, []);

  const handleChangeAmbientWeather = useCallback((ambientWeather: AmbientWeather) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ambientWeather,
        // Explicitly picking sakura/snow overrides disableParticles so user sees immediate feedback
        disableParticles: ambientWeather !== 'off' ? false : prev.settings.disableParticles,
      },
    }));
  }, []);

  const handleChangeColorMode = useCallback((colorMode: ColorMode) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        colorMode,
        nightMode: colorMode === 'dark',
        oledBlack: colorMode === 'light' ? false : prev.settings.oledBlack,
      },
    }));
  }, []);

  const handleToggleOledBlack = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        oledBlack: !prev.settings.oledBlack,
        colorMode: !prev.settings.oledBlack ? 'dark' : prev.settings.colorMode,
      },
    }));
  }, []);

  const handleChangeStartupPreference = useCallback((startupPreference: StartupPreference) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, startupPreference } }));
  }, []);

  const handleChangeOledDim = useCallback((oledDim: number) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, oledDim: normalizeOledDim(oledDim) },
    }));
  }, []);

  const handleChangeDeskLayout = useCallback((deskLayout: DeskLayoutMode) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, deskLayout },
    }));
  }, []);

  const handleToggleDisableParticles = useCallback((disableParticles: boolean) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, disableParticles },
    }));
  }, []);

  const handleChangeRecommendationMode = useCallback((recommendationMode: RecommendationMode) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, recommendationMode },
    }));
  }, []);

  const handleUpdateReminderSettings = useCallback((patch: Partial<ReminderSettings>) => {
    setState((prev) => ({
      ...prev,
      reminderSettings: { ...prev.reminderSettings, ...patch },
    }));
  }, []);

  const handleToggleBookmarkReminder = useCallback((rem: StudyReminder) => {
    setState((prev) => {
      const exists = prev.bookmarkedReminders.some((b) => b.id === rem.id);
      return {
        ...prev,
        bookmarkedReminders: exists
          ? prev.bookmarkedReminders.filter((b) => b.id !== rem.id)
          : [{ ...rem, createdAt: new Date().toISOString() }, ...prev.bookmarkedReminders],
      };
    });
  }, []);

  const handleAddCustomReminder = useCallback(
    (text: string, category: ReminderCategory, subjectId?: string) => {
      const item: StudyReminder = {
        id: `custom-rem-${Date.now()}`,
        textAr: text,
        category,
        subjectId: toSubjectKey(subjectId) ?? undefined,
        priority: 10,
        sourceType: 'personal-note',
        verified: true,
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        bookmarkedReminders: [item, ...prev.bookmarkedReminders],
      }));
    },
    []
  );

  const handleAddCustomReminderObject = useCallback((item: StudyReminder) => {
    setState((prev) => ({
      ...prev,
      bookmarkedReminders: [
        item,
        ...prev.bookmarkedReminders.filter((r) => r.id !== item.id),
      ],
    }));
  }, []);

  const handleDeleteBookmarkedReminder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bookmarkedReminders: prev.bookmarkedReminders.filter((r) => r.id !== id),
    }));
  }, []);

  // Mistake Notebook & Past BAC Papers CRUD
  const handleAddMistake = useCallback((entry: MistakeEntry) => {
    setState((prev) => ({ ...prev, mistakes: [entry, ...prev.mistakes] }));
  }, []);

  const handleUpdateMistake = useCallback((id: string, patch: Partial<MistakeEntry>) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  }, []);

  const handleDeleteMistake = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== id),
    }));
  }, []);

  const handleConvertMistakeToFlashcard = useCallback((entry: MistakeEntry) => {
    const unitLabel = entry.unitId || MISTAKE_ERROR_LABELS[entry.errorType];
    const front =
      entry.questionRef.trim() ||
      `تجنب خطأ (${MISTAKE_ERROR_LABELS[entry.errorType]}): ${entry.wrongAnswer.trim()}`;
    const back = entry.correctReasoning.trim() || entry.note.trim() || 'راجع التعليل في الدرس.';
    setState((prev) => ({
      ...prev,
      flashcards: [
        {
          id: `fc-mst-${Date.now()}`,
          subjectId: entry.subjectId,
          lessonId: entry.lessonId || undefined,
          unit: unitLabel,
          front,
          back,
          weakSpot: true,
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          nextReviewAt: new Date().toISOString(),
        },
        ...prev.flashcards,
      ],
    }));
  }, []);

  const handleAddBacPaper = useCallback((attempt: BacPaperAttempt) => {
    setState((prev) => ({ ...prev, bacPapers: [attempt, ...prev.bacPapers] }));
  }, []);

  const handleUpdateBacPaper = useCallback((id: string, patch: Partial<BacPaperAttempt>) => {
    setState((prev) => ({
      ...prev,
      bacPapers: prev.bacPapers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const handleDeleteBacPaper = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bacPapers: prev.bacPapers.filter((p) => p.id !== id),
    }));
  }, []);

  const handleToggleCursor = useCallback((customCursor: boolean) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, customCursor } }));
  }, []);

  const handleUpdateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const handleUpdateCompanion = useCallback((patch: Partial<CompanionState>) => {
    setState((prev) => ({ ...prev, companion: { ...prev.companion, ...patch } }));
  }, []);

  const handleToggleFavoriteIslamic = useCallback((quoteId: string) => {
    setState((prev) => {
      const exists = prev.companion.favoriteIslamicIds.includes(quoteId);
      return {
        ...prev,
        companion: {
          ...prev.companion,
          favoriteIslamicIds: exists
            ? prev.companion.favoriteIslamicIds.filter((id) => id !== quoteId)
            : [...prev.companion.favoriteIslamicIds, quoteId],
        },
      };
    });
  }, []);

  const bumpTodayLog = (
    logs: MedHubState['studyLogs'],
    delta: { minutes?: number; lessons?: number; cards?: number }
  ) => {
    const key = getTodayKey();
    const exists = logs.some((l) => l.date === key);
    if (!exists) {
      return [
        ...logs,
        {
          date: key,
          minutes: Math.max(0, delta.minutes ?? 0),
          lessonsMastered: Math.max(0, delta.lessons ?? 0),
          flashcardsReviewed: Math.max(0, delta.cards ?? 0),
        },
      ];
    }
    return logs.map((l) =>
      l.date === key
        ? {
            ...l,
            minutes: Math.max(0, l.minutes + (delta.minutes ?? 0)),
            lessonsMastered: Math.max(0, l.lessonsMastered + (delta.lessons ?? 0)),
            flashcardsReviewed: Math.max(0, l.flashcardsReviewed + (delta.cards ?? 0)),
          }
        : l
    );
  };

  const handleCompleteFocus = useCallback(
    (payload: {
      subjectId: string;
      lessonId?: string;
      goalId?: string;
      mode: TimerMode;
      minutes: number;
      plannedMinutes?: number;
      startedAtIso?: string | null;
      completionStatus?: 'completed' | 'logged-early';
      masteryBefore?: number | null;
      notesAddedCount?: number;
      flashcardsReviewedCount?: number;
    }) => {
      const today = getTodayKey();
      const mins = Math.max(1, Math.round(payload.minutes));
      const endIso = new Date().toISOString();
      const startIso =
        payload.startedAtIso ?? new Date(Date.now() - mins * 60_000).toISOString();

      setState((prev) => {
        const activeLesson = payload.lessonId
          ? prev.lessons.find((l) => l.id === payload.lessonId)
          : undefined;
        const masteryAfter = activeLesson ? getLessonCompletedCount(activeLesson) : undefined;
        const objective: SessionActivity =
          prev.activeSession?.activity ?? prev.lastSession?.activity ?? 'resume';
        const record: StudySessionRecord = {
          id: `srec-${Date.now()}`,
          startTimestamp: startIso,
          endTimestamp: endIso,
          subjectId: payload.subjectId,
          lessonId: payload.lessonId,
          objective,
          plannedMinutes: payload.plannedMinutes ?? mins,
          actualFocusMinutes: mins,
          completionStatus: payload.completionStatus ?? 'completed',
          masteryBefore: payload.masteryBefore ?? undefined,
          masteryAfter,
          notesAddedCount: payload.notesAddedCount ?? 0,
          flashcardsReviewedCount: payload.flashcardsReviewedCount ?? 0,
        };
        const incrementedStreak =
          prev.profile.lastStudyDate === today ? prev.profile.streakDays : prev.profile.streakDays + 1;
        return {
          ...prev,
          focusSessions: [
            {
              id: `fs-${Date.now()}`,
              subjectId: payload.subjectId,
              goalId: payload.goalId,
              mode: payload.mode,
              minutes: mins,
              completedAt: endIso,
            },
            ...prev.focusSessions,
          ],
          sessionHistory: [record, ...prev.sessionHistory],
          dailyGoals: payload.goalId
            ? prev.dailyGoals.map((g) => (g.id === payload.goalId ? { ...g, completed: true } : g))
            : prev.dailyGoals,
          studyLogs: bumpTodayLog(prev.studyLogs, { minutes: mins }),
          profile: {
            ...prev.profile,
            xp: prev.profile.xp + mins * 2,
            streakDays: incrementedStreak,
            lastStudyDate: today,
          },
        };
      });
      setFocusToastText(`أحسنت! تم تسجيل ${mins} دقيقة تركيز فعلية بنجاح.`);
      window.setTimeout(() => setFocusToastText(null), 4500);
      triggerCelebration('ما شاء الله! خطوة هادئة جديدة نحو التميز ✨');
    },
    [triggerCelebration]
  );

  const completedRef = useRef(handleCompleteFocus);
  completedRef.current = handleCompleteFocus;
  const customMinutesRef = useRef(state.settings.customFocusMinutes);
  customMinutesRef.current = state.settings.customFocusMinutes;
  const lessonsRef = useRef(state.lessons);
  lessonsRef.current = state.lessons;

  // Wall-clock tick updates UI every second and detects completion accurately even after sleep/reload
  useEffect(() => {
    if (!persistedTimer.running) return;
    const tick = () => {
      const nowMs = Date.now();
      setNowTickMs(nowMs);
      setPersistedTimer((prev) => {
        if (!prev.running) return prev;
        const snap = computeTimerSnapshot(prev, nowMs);
        if (prev.mode !== 'stopwatch' && snap.completedCountdown) {
          if (prev.phase === 'focus') {
            const actualMins = Math.max(1, snap.totalFocusMinutes || prev.plannedMinutes);
            completedRef.current({
              subjectId: prev.subjectId,
              lessonId: prev.lessonId,
              goalId: prev.goalId,
              mode: prev.mode,
              minutes: actualMins,
              plannedMinutes: prev.plannedMinutes,
              startedAtIso: prev.sessionStartedAtIso,
              completionStatus: 'completed',
              masteryBefore: prev.masteryBefore,
              notesAddedCount: prev.notesAddedCount,
              flashcardsReviewedCount: prev.flashcardsReviewedCount,
            });
            const breakSeconds = getPlannedSecondsForMode(prev.mode, 'break', customMinutesRef.current);
            return {
              ...prev,
              running: false,
              phase: 'break',
              secondsLeft: breakSeconds,
              elapsedSeconds: 0,
              targetEndAtMs: null,
              startedAtMs: null,
              sessionStartedAtIso: null,
              accumulatedFocusMs: 0,
              masteryBefore: null,
              notesAddedCount: 0,
              flashcardsReviewedCount: 0,
            };
          }
          const focusSeconds = getPlannedSecondsForMode(prev.mode, 'focus', customMinutesRef.current);
          return {
            ...prev,
            running: false,
            phase: 'focus',
            secondsLeft: focusSeconds,
            elapsedSeconds: 0,
            targetEndAtMs: null,
            startedAtMs: null,
          };
        }
        return prev;
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [persistedTimer.running]);

  const handleToggleTimerRun = useCallback(() => {
    const nowMs = Date.now();
    setNowTickMs(nowMs);
    setPersistedTimer((prev) => {
      if (prev.running) return pauseTimerTransition(prev, nowMs);
      const activeLesson = prev.lessonId
        ? lessonsRef.current.find((l) => l.id === prev.lessonId)
        : undefined;
      return startTimerTransition(
        prev,
        nowMs,
        activeLesson ? getLessonCompletedCount(activeLesson) : null
      );
    });
  }, []);

  const handleResetTimer = useCallback(() => {
    setNowTickMs(Date.now());
    setPersistedTimer((prev) =>
      resetTimerTransition(prev, prev.mode, prev.phase, customMinutesRef.current)
    );
  }, []);

  const handleAddTimerMinutes = useCallback((minutes: number) => {
    const nowMs = Date.now();
    setNowTickMs(nowMs);
    setPersistedTimer((prev) => extendTimerMinutesTransition(prev, minutes, nowMs));
  }, []);

  const handleChangeTimerMode = useCallback((mode: TimerMode) => {
    setNowTickMs(Date.now());
    setPersistedTimer((prev) =>
      resetTimerTransition(prev, mode, 'focus', customMinutesRef.current)
    );
  }, []);

  const handleChangeCustomMinutes = useCallback((mins: number) => {
    const safe = normalizeCustomFocusMinutes(mins);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, customFocusMinutes: safe },
    }));
    setPersistedTimer((prev) => {
      if (prev.mode !== 'custom' || prev.running) return prev;
      return { ...prev, plannedMinutes: safe, secondsLeft: safe * 60 };
    });
  }, []);

  const handleCompleteTimerNow = useCallback(() => {
    const nowMs = Date.now();
    setNowTickMs(nowMs);
    setPersistedTimer((prev) => {
      const snap = computeTimerSnapshot(prev, nowMs);
      const mins = Math.max(1, snap.totalFocusMinutes || Math.round(snap.elapsedSeconds / 60) || 1);
      completedRef.current({
        subjectId: prev.subjectId,
        lessonId: prev.lessonId,
        goalId: prev.goalId,
        mode: prev.mode,
        minutes: mins,
        plannedMinutes: prev.plannedMinutes,
        startedAtIso: prev.sessionStartedAtIso,
        completionStatus: 'logged-early',
        masteryBefore: prev.masteryBefore,
        notesAddedCount: prev.notesAddedCount,
        flashcardsReviewedCount: prev.flashcardsReviewedCount,
      });
      return resetTimerTransition(prev, prev.mode, 'focus', customMinutesRef.current);
    });
  }, []);

  // Daily Goal mutations
  const handleAddGoal = useCallback((title: string, subjectId?: string, lessonId?: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: [
        {
          id: `goal-${Date.now()}`,
          title,
          completed: false,
          lessonId,
          subjectId,
          createdAt: new Date().toISOString(),
        },
        ...prev.dailyGoals,
      ],
    }));
  }, []);

  const handleToggleGoal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.map((g) => (g.id === goalId ? { ...g, completed: !g.completed } : g)),
    }));
  }, []);

  const handleDeleteGoal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.filter((g) => g.id !== goalId),
    }));
  }, []);

  // Curriculum mutations
  const handleToggleStage = useCallback(
    (lessonId: string, stage: StageKey) => {
      let becameMasteredOutside = false;
      setState((prev) => {
        let becameMastered = false;
        const lessons = prev.lessons.map((l) => {
          if (l.id !== lessonId) return l;
          const wasMastered = getLessonStatus(l) === 'mastered';
          const nextStages = { ...l.stages, [stage]: !l.stages[stage] };
          const updated = { ...l, stages: nextStages, updatedAt: new Date().toISOString() };
          if (!wasMastered && getLessonStatus(updated) === 'mastered') {
            becameMastered = true;
            becameMasteredOutside = true;
          }
          return updated;
        });
        return {
          ...prev,
          lessons,
          studyLogs: becameMastered ? bumpTodayLog(prev.studyLogs, { lessons: 1 }) : prev.studyLogs,
        };
      });
      if (becameMasteredOutside) {
        triggerCelebration('ما شاء الله! أتقنت الدرس بالكامل (3/3) ✨');
      }
    },
    [triggerCelebration]
  );

  const handleUpdateLesson = useCallback((lessonId: string, patch: Partial<Lesson>) => {
    setState((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l) =>
        l.id === lessonId ? { ...l, ...patch, updatedAt: new Date().toISOString() } : l
      ),
    }));
    if (patch.notes !== undefined) {
      setPersistedTimer((prev) =>
        prev.running || prev.sessionStartedAtIso
          ? { ...prev, notesAddedCount: prev.notesAddedCount + 1 }
          : prev
      );
    }
  }, []);

  const handleSaveLessonNote = useCallback((lessonId: string, notes: string) => {
    setState((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l) =>
        l.id === lessonId
          ? {
              ...l,
              notes,
              noteUpdatedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          : l
      ),
    }));
    setPersistedTimer((prev) =>
      prev.running || prev.sessionStartedAtIso
        ? { ...prev, notesAddedCount: prev.notesAddedCount + 1 }
        : prev
    );
  }, []);

  const handleAddLesson = useCallback(
    (input: { subjectId: string; trimester: Trimester; unit: string; title: string; notes: string }) => {
      setState((prev) => ({
        ...prev,
        lessons: [
          ...prev.lessons,
          {
            id: `l-${Date.now()}`,
            subjectId: input.subjectId,
            trimester: input.trimester,
            unit: input.unit,
            title: input.title,
            order: prev.lessons.length + 1,
            stages: { lessonDone: false, rulesWritten: false, exercisesDone: false },
            confidence: 1,
            weakSpot: false,
            notes: input.notes,
            noteTags: [],
            noteUpdatedAt: input.notes.trim().length > 0 ? new Date().toISOString() : undefined,
            mistakes: [],
            updatedAt: new Date().toISOString(),
          },
        ],
      }));
    },
    []
  );

  const handleDeleteLesson = useCallback((lessonId: string) => {
    setState((prev) => ({
      ...prev,
      lessons: prev.lessons.filter((l) => l.id !== lessonId),
    }));
  }, []);

  const handlePinToToday = useCallback((lesson: Lesson) => {
    setState((prev) => {
      if (prev.dailyGoals.some((g) => g.lessonId === lesson.id)) return prev;
      return {
        ...prev,
        dailyGoals: [
          {
            id: `goal-${Date.now()}`,
            title: lesson.title,
            completed: false,
            subjectId: lesson.subjectId,
            lessonId: lesson.id,
            createdAt: new Date().toISOString(),
          },
          ...prev.dailyGoals,
        ],
      };
    });
  }, []);

  const handleSwitchActiveLesson = useCallback((lesson: Lesson) => {
    setSelectedSubjectId(lesson.subjectId);
    setPersistedTimer((prev) =>
      prev.subjectId === lesson.subjectId && prev.lessonId === lesson.id
        ? prev
        : { ...prev, subjectId: lesson.subjectId, lessonId: lesson.id }
    );
    setState((prev) => {
      const base: StudySession = prev.activeSession ?? prev.lastSession ?? {
        id: `sess-${Date.now()}`,
        subjectId: lesson.subjectId,
        activity: 'resume',
        timerMode: '50/10',
        startedAt: new Date().toISOString(),
        status: 'active',
      };
      const updated: StudySession = {
        ...base,
        subjectId: lesson.subjectId,
        unitId: lesson.unit,
        lessonId: lesson.id,
        status: 'active',
      };
      return { ...prev, activeSession: updated, lastSession: updated };
    });
  }, []);

  const handleSwitchActiveSubject = useCallback((subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setPersistedTimer((prev) => (prev.subjectId === subjectId ? prev : { ...prev, subjectId }));
    setState((prev) => {
      const subjLessons = prev.lessons
        .filter((l) => l.subjectId === subjectId)
        .sort((a, b) => a.order - b.order);
      const nextLesson =
        subjLessons.find((l) => getLessonStatus(l) !== 'mastered') ?? subjLessons[0];
      const base: StudySession = prev.activeSession ?? prev.lastSession ?? {
        id: `sess-${Date.now()}`,
        subjectId,
        activity: 'resume',
        timerMode: '50/10',
        startedAt: new Date().toISOString(),
        status: 'active',
      };
      const updated: StudySession = {
        ...base,
        subjectId,
        unitId: nextLesson?.unit,
        lessonId: nextLesson?.id,
        status: 'active',
      };
      return { ...prev, activeSession: updated, lastSession: updated };
    });
  }, []);

  const handleStartRecommendedPlan = useCallback(
    (payload: {
      subjectId: string;
      lessonId?: string;
      activity: SessionActivity;
      minutes: number;
    }) => {
      const lesson = payload.lessonId
        ? state.lessons.find((l) => l.id === payload.lessonId)
        : undefined;
      const timerMode: TimerMode =
        payload.minutes === 25 ? '25/5' : payload.minutes === 50 ? '50/10' : 'custom';
      handleStartSession(
        {
          id: `sess-${Date.now()}`,
          subjectId: payload.subjectId,
          unitId: lesson?.unit,
          lessonId: lesson?.id,
          activity: payload.activity,
          timerMode,
          customMinutes: timerMode === 'custom' ? payload.minutes : undefined,
          startedAt: new Date().toISOString(),
          status: 'active',
        },
        payload.activity !== 'flashcards'
      );
    },
    [handleStartSession, state.lessons]
  );

  // Flashcard mutations
  const handleRateCard = useCallback((cardId: string, rating: Sm2Rating) => {
    setState((prev) => ({
      ...prev,
      flashcards: prev.flashcards.map((c) => (c.id === cardId ? { ...c, ...scheduleSm2(c, rating) } : c)),
      studyLogs: bumpTodayLog(prev.studyLogs, { cards: 1 }),
    }));
    setPersistedTimer((prev) =>
      prev.running || prev.sessionStartedAtIso
        ? { ...prev, flashcardsReviewedCount: prev.flashcardsReviewedCount + 1 }
        : prev
    );
  }, []);

  const handleAddCard = useCallback(
    (input: { subjectId: string; unit: string; front: string; back: string; weakSpot?: boolean }) => {
      setState((prev) => ({
        ...prev,
        flashcards: [
          {
            id: `fc-${Date.now()}`,
            subjectId: input.subjectId,
            unit: input.unit,
            front: input.front,
            back: input.back,
            weakSpot: Boolean(input.weakSpot),
            easeFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            nextReviewAt: new Date().toISOString(),
          },
          ...prev.flashcards,
        ],
      }));
    },
    []
  );

  const handleUpdateCard = useCallback(
    (cardId: string, patch: { subjectId: string; unit: string; front: string; back: string; weakSpot?: boolean }) => {
      setState((prev) => ({
        ...prev,
        flashcards: prev.flashcards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
      }));
    },
    []
  );

  const handleDeleteCard = useCallback((cardId: string) => {
    setState((prev) => ({
      ...prev,
      flashcards: prev.flashcards.filter((c) => c.id !== cardId),
    }));
  }, []);

  const handleResetDue = useCallback((subjectId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      flashcards: prev.flashcards.map((c) =>
        subjectId === 'all' || c.subjectId === subjectId
          ? { ...c, easeFactor: 2.5, intervalDays: 0, repetitions: 0, nextReviewAt: nowIso }
          : c
      ),
    }));
  }, []);

  const handleUpdateGradeSim = useCallback((patch: Partial<GradeSimState>) => {
    setState((prev) => ({ ...prev, gradeSim: { ...prev.gradeSim, ...patch } }));
  }, []);

  const handleSetManualGrade = useCallback((subjectId: string, grade: number) => {
    setState((prev) => ({
      ...prev,
      gradeSim: {
        ...prev.gradeSim,
        manualGrades: { ...prev.gradeSim.manualGrades, [subjectId]: grade },
      },
    }));
  }, []);

  const handleIncompleteNudge = useCallback((subjectId: string) => {
    const subj = SUBJECT_BY_ID.get(subjectId);
    if (!subj) return;
    toastSeqRef.current += 1;
    setToast({
      id: toastSeqRef.current,
      subjectShortName: subj.shortNameAr,
      subjectColor: subj.color,
    });
  }, []);

  const handleJumpLesson = useCallback(
    (lesson: Lesson) => {
      setSelectedSubjectId(lesson.subjectId);
      setCurrWeakOnly(false);
      setFocusTarget({
        lessonId: lesson.id,
        subjectId: lesson.subjectId,
        trimester: lesson.trimester,
        unit: lesson.unit,
        nonce: Date.now(),
      });
      navigate('curriculum');
    },
    [navigate]
  );

  const handleOpenNotifications = useCallback(
    (tab: ProgressSubTab = 'alerts') => {
      setNotifSubTab(tab);
      navigate('notifications');
    },
    [navigate]
  );

  const handleJumpFlashcard = useCallback(
    (card: Flashcard) => {
      setFcSubject(card.subjectId);
      setFcUnit(card.unit);
      setFcDueOnly(false);
      navigate('flashcards');
    },
    [navigate]
  );

  const showFullScreenLauncher = launcherOpen && !launcherIsModal && !deskModeOpen;

  return (
    <div className="relative min-h-screen w-full flex flex-col overflow-x-hidden">
      <LivingLandscape
        theme={state.settings.theme}
        colorMode={state.settings.colorMode}
        oledBlack={state.settings.oledBlack}
        disableParticles={state.settings.disableParticles}
      />

      {!deskModeOpen && (
        <AmbientParticlesOverlay
          weather={state.settings.ambientWeather ?? 'off'}
          disabled={state.settings.disableParticles}
        />
      )}

      {/* Slim Quiet-Luxury Top Bar */}
      {!deskModeOpen && (
        <TopBar
          state={state}
          unreadCount={unreadAlertsCount}
          totalAlertsCount={unfinishedCount}
          onGoHome={() => navigate('dashboard')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenLauncher={handleOpenLauncherModal}
          onChangeTheme={handleChangeTheme}
          onChangeAmbientWeather={handleChangeAmbientWeather}
          onToggleOledBlack={handleToggleOledBlack}
          onChangeStartupPreference={handleChangeStartupPreference}
          onChangeOledDim={handleChangeOledDim}
          onOpenNotifications={() => handleOpenNotifications('alerts')}
          onClearAllNotifications={handleClearAllNotifications}
          onRestoreAllNotifications={handleRestoreAllNotifications}
          onOpenFullSettings={() => setSettingsOpen(true)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onImportState={(next) => setState(next)}
          onJumpLesson={handleJumpLesson}
          onJumpFlashcard={handleJumpFlashcard}
        />
      )}

      {/* Main Content Area with Ergonomic Right-Side Floating Menu (RTL) */}
      <div className="relative z-10 flex-1 w-full">
        {showFullScreenLauncher ? (
          <StudySessionLauncher
            lessons={state.lessons}
            lastSession={state.lastSession}
            activeSession={state.activeSession}
            defaultCustomMinutes={state.settings.customFocusMinutes}
            isModal={false}
            onStartSession={handleStartSession}
            onResumeLast={handleResumeLastSession}
            onDismiss={() => setLauncherOpen(false)}
          />
        ) : (
          <div className="max-w-[1600px] mx-auto px-3 sm:px-5 pt-4 pb-2 flex items-start gap-4 lg:gap-5">
            {!deskModeOpen && (
              <FloatingSidebar
                activeModule={activeModule}
                activeNotifSubTab={notifSubTab}
                unreadCount={unreadAlertsCount}
                totalAlertsCount={unfinishedCount}
                theme={state.settings.theme}
                colorMode={state.settings.colorMode}
                customWallpapers={state.settings.customWallpapers}
                collapsed={sidebarCollapsed}
                mobileOpen={mobileMenuOpen}
                onToggleCollapse={handleToggleSidebarCollapse}
                onCloseMobile={() => setMobileMenuOpen(false)}
                onSelectModule={(m) => {
                  if (m === 'curriculum') setCurrWeakOnly(false);
                  if (m === 'notifications') setNotifSubTab('alerts');
                  navigate(m);
                }}
                onOpenNotesVault={() => handleOpenNotifications('notes')}
                onOpenNotifications={() => handleOpenNotifications('alerts')}
                onClearAllNotifications={handleClearAllNotifications}
                onOpenDeskMode={() => setDeskModeOpen(true)}
                onChangeTheme={handleChangeTheme}
                onChangeColorMode={handleChangeColorMode}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}

            <div className="flex-1 min-w-0">
              {activeModule === 'dashboard' ? (
          <DashboardView
            state={state}
            unfinishedUnitsCount={unreadAlertsCount}
            timer={{
              mode: timer.mode,
              phase: timer.phase,
              running: timer.running,
              secondsLeft: timer.secondsLeft,
              elapsedSeconds: timer.elapsedSeconds,
              totalSeconds: timer.totalSeconds,
              customMinutes: state.settings.customFocusMinutes,
              subjectId: timer.subjectId,
              onSelectMode: handleChangeTimerMode,
              onChangeCustomMinutes: handleChangeCustomMinutes,
              onToggleRun: handleToggleTimerRun,
              onReset: handleResetTimer,
              onSelectSubject: (subjectId) => setPersistedTimer((p) => ({ ...p, subjectId })),
            }}
            onToggleStage={handleToggleStage}
            onOpenNoteDrawer={(lessonId) => setHomeNoteLessonId(lessonId)}
            onSaveLessonNote={handleSaveLessonNote}
            onOpenLauncher={handleOpenLauncherModal}
            onEndSession={handleEndSession}
            onOpenDeskMode={() => setDeskModeOpen(true)}
            onSwitchLesson={handleSwitchActiveLesson}
            onSwitchSubject={handleSwitchActiveSubject}
            onJumpToLesson={handleJumpLesson}
            onPinToToday={handlePinToToday}
            onStartRecommendedPlan={handleStartRecommendedPlan}
            onChangeRecommendationMode={handleChangeRecommendationMode}
            onAddGoal={(title, subjId) => handleAddGoal(title, subjId)}
            onToggleGoal={handleToggleGoal}
            onDeleteGoal={handleDeleteGoal}
            onNavigate={(mod) => {
              if (mod === 'flashcards') {
                setFcSubject(state.activeSession?.subjectId ?? 'all');
                setFcUnit('all');
                setFcDueOnly(true);
              }
              navigate(mod);
            }}
          />
        ) : (
          <main className="w-full">
            <div className="glass-sheet p-4 sm:p-6 lg:p-7 min-h-[calc(100vh-160px)]">
              {activeModule === 'curriculum' && (
                <CurriculumView
                  theme={state.settings.theme}
                  lessons={state.lessons}
                  flashcards={state.flashcards}
                  selectedSubjectId={selectedSubjectId}
                  initialWeakOnly={currWeakOnly}
                  focusTarget={focusTarget}
                  onClearFocusTarget={() => setFocusTarget(null)}
                  onSelectSubject={setSelectedSubjectId}
                  onToggleStage={handleToggleStage}
                  onUpdateLesson={handleUpdateLesson}
                  onAddLesson={handleAddLesson}
                  onDeleteLesson={handleDeleteLesson}
                  onPinToToday={handlePinToToday}
                  onOpenFlashcardsFor={(subjId, unit) => {
                    setFcSubject(subjId);
                    setFcUnit(unit);
                    setFcDueOnly(false);
                    navigate('flashcards');
                  }}
                  onIncompleteNudge={handleIncompleteNudge}
                />
              )}

              {activeModule === 'training' && (
                <TrainingView
                  lessons={state.lessons}
                  mistakes={state.mistakes}
                  bacPapers={state.bacPapers}
                  subTab={trainingSubTab}
                  onChangeSubTab={setTrainingSubTab}
                  onAddMistake={handleAddMistake}
                  onUpdateMistake={handleUpdateMistake}
                  onDeleteMistake={handleDeleteMistake}
                  onConvertMistakeToFlashcard={handleConvertMistakeToFlashcard}
                  onSaveMistakeAsReminder={handleAddCustomReminderObject}
                  onAddBacPaper={handleAddBacPaper}
                  onUpdateBacPaper={handleUpdateBacPaper}
                  onDeleteBacPaper={handleDeleteBacPaper}
                  onJumpToLesson={handleJumpLesson}
                />
              )}

              {activeModule === 'notifications' && (
                <ProgressCenterView
                  key={notifSubTab}
                  theme={state.settings.theme}
                  lessons={state.lessons}
                  dailyGoals={state.dailyGoals}
                  sessionHistory={state.sessionHistory}
                  bookmarkedReminders={state.bookmarkedReminders}
                  clearedAlertKeys={state.clearedAlertKeys}
                  initialSubTab={notifSubTab}
                  onUpdateLesson={handleUpdateLesson}
                  onAddCustomReminder={handleAddCustomReminder}
                  onDeleteBookmarkedReminder={handleDeleteBookmarkedReminder}
                  onClearAllNotifications={handleClearAllNotifications}
                  onRestoreAllNotifications={handleRestoreAllNotifications}
                  onToggleAlertCleared={handleToggleAlertCleared}
                  onJumpToLesson={handleJumpLesson}
                  onPinToToday={handlePinToToday}
                />
              )}

              {activeModule === 'flashcards' && (
                <FlashcardsView
                  flashcards={state.flashcards}
                  lessons={state.lessons}
                  initialSubject={fcSubject}
                  initialUnit={fcUnit}
                  initialDueOnly={fcDueOnly}
                  onRateCard={handleRateCard}
                  onAddCard={handleAddCard}
                  onUpdateCard={handleUpdateCard}
                  onDeleteCard={handleDeleteCard}
                  onResetDue={handleResetDue}
                />
              )}

              {activeModule === 'simulator' && (
                <SimulatorView
                  gradeSim={state.gradeSim}
                  lessons={state.lessons}
                  targetAverage={state.profile.targetAverage}
                  onUpdateGradeSim={handleUpdateGradeSim}
                  onSetManualGrade={handleSetManualGrade}
                />
              )}

              {activeModule === 'focus' && (
                <FocusView
                  dailyGoals={state.dailyGoals}
                  focusSessions={state.focusSessions}
                  timer={timer}
                  toastText={focusToastText}
                  onToggleRun={handleToggleTimerRun}
                  onReset={handleResetTimer}
                  onChangeMode={handleChangeTimerMode}
                  onChangeSubject={(subjectId) => setPersistedTimer((p) => ({ ...p, subjectId }))}
                  onChangeGoal={(goalId) => setPersistedTimer((p) => ({ ...p, goalId }))}
                  onCompleteNow={handleCompleteTimerNow}
                  onOpenDeskMode={() => setDeskModeOpen(true)}
                />
              )}
            </div>
          </main>
            )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Slim Contextual Rule Reminder + Miniature Pixel Barry */}
      {!deskModeOpen && !showFullScreenLauncher && (
        <footer className="relative z-20 pt-2 space-y-1 shrink-0">
          <SmartReminderBar
            lessons={state.lessons}
            mistakes={state.mistakes}
            session={state.activeSession}
            settings={state.reminderSettings}
            bookmarkedReminders={state.bookmarkedReminders}
            timerRunning={timer.running && timer.phase === 'focus'}
            onToggleBookmark={handleToggleBookmarkReminder}
            onAddCustomReminder={handleAddCustomReminderObject}
          />
          <BarryTrail
            theme={state.settings.theme}
            companion={state.companion}
            sleeping={timer.running && timer.phase === 'focus' && !celebrating}
            celebrating={celebrating}
            celebrationText={celebrationText}
            onUpdateCompanion={handleUpdateCompanion}
            onToggleFavoriteIslamic={handleToggleFavoriteIslamic}
          />
        </footer>
      )}

      {/* Modal Session Launcher (when switching session mid-app) */}
      {launcherOpen && launcherIsModal && !deskModeOpen && (
        <StudySessionLauncher
          lessons={state.lessons}
          lastSession={state.lastSession}
          activeSession={state.activeSession}
          defaultCustomMinutes={state.settings.customFocusMinutes}
          isModal
          onStartSession={handleStartSession}
          onResumeLast={handleResumeLastSession}
          onDismiss={() => {
            setLauncherOpen(false);
            setLauncherIsModal(false);
          }}
        />
      )}

      {/* Inline Lesson Note Drawer */}
      <LessonNoteDrawer
        lesson={homeNoteLesson}
        theme={state.settings.theme}
        onClose={() => setHomeNoteLessonId(null)}
        onUpdateLesson={handleUpdateLesson}
        onOpenFullDetails={(lessonId) => {
          const found = state.lessons.find((l) => l.id === lessonId);
          setHomeNoteLessonId(null);
          if (found) handleJumpLesson(found);
        }}
      />

      {/* Fullscreen Desk Mode 2.0 */}
      {deskModeOpen && (
        <DeskModeView
          theme={state.settings.theme}
          colorMode={state.settings.colorMode}
          oledBlack={state.settings.oledBlack}
          oledDim={state.settings.oledDim}
          disableParticles={state.settings.disableParticles}
          ambientWeather={state.settings.ambientWeather ?? 'off'}
          deskLayout={state.settings.deskLayout}
          bacExamDate={state.profile.bacExamDate}
          companion={state.companion}
          lessons={state.lessons}
          mistakes={state.mistakes}
          activeSession={state.activeSession}
          reminderSettings={state.reminderSettings}
          bookmarkedReminders={state.bookmarkedReminders}
          dailyGoals={state.dailyGoals}
          timer={timer}
          customMinutes={state.settings.customFocusMinutes}
          todayMinutes={todayMinutes}
          celebrating={celebrating}
          celebrationText={celebrationText}
          onExit={() => setDeskModeOpen(false)}
          onToggleOledBlack={handleToggleOledBlack}
          onChangeOledDim={handleChangeOledDim}
          onChangeAmbientWeather={handleChangeAmbientWeather}
          onChangeDeskLayout={handleChangeDeskLayout}
          onToggleTimerRun={handleToggleTimerRun}
          onResetTimer={handleResetTimer}
          onAddTimerMinutes={handleAddTimerMinutes}
          onChangeMode={handleChangeTimerMode}
          onChangeSubject={(subjectId) => setPersistedTimer((p) => ({ ...p, subjectId }))}
          onSwitchLesson={handleSwitchActiveLesson}
          onCompleteNow={handleCompleteTimerNow}
          onToggleStage={handleToggleStage}
          onUpdateLesson={handleUpdateLesson}
          onToggleGoal={handleToggleGoal}
          onAddGoal={handleAddGoal}
          onToggleBookmarkReminder={handleToggleBookmarkReminder}
          onAddCustomReminder={handleAddCustomReminderObject}
          onUpdateCompanion={handleUpdateCompanion}
          onToggleFavoriteIslamic={handleToggleFavoriteIslamic}
        />
      )}

      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        state={state}
        onNavigate={navigate}
        onResumeLast={() => {
          const s = state.activeSession ?? state.lastSession;
          if (s) handleResumeLastSession(s);
          else setDeskModeOpen(true);
        }}
        onOpenLauncher={handleOpenLauncherModal}
        onOpenDeskMode={() => setDeskModeOpen(true)}
        onOpenNoteForActive={() => {
          const id = state.activeSession?.lessonId ?? state.lastSession?.lessonId;
          if (id) setHomeNoteLessonId(id);
          else handleOpenNotifications('notes');
        }}
        onJumpToLesson={handleJumpLesson}
        onOpenTrainingSubTab={(sub) => {
          setTrainingSubTab(sub);
          navigate('training');
        }}
        onChangeTheme={handleChangeTheme}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        onChangeTheme={handleChangeTheme}
        onChangeAmbientWeather={handleChangeAmbientWeather}
        onChangeColorMode={handleChangeColorMode}
        onToggleOledBlack={handleToggleOledBlack}
        onChangeOledDim={handleChangeOledDim}
        onChangeStartupPreference={handleChangeStartupPreference}
        onUpdateReminderSettings={handleUpdateReminderSettings}
        onToggleCursor={handleToggleCursor}
        onToggleDisableParticles={handleToggleDisableParticles}
        onUpdateProfile={handleUpdateProfile}
        onUpdateCompanion={handleUpdateCompanion}
        onImportState={(next) => setState(next)}
        onResetDemo={() => setState(createStarterState())}
      />

      <IncompleteToast
        toast={toast}
        theme={state.settings.theme}
        onDismiss={() => setToast(null)}
        onOpenCenter={() => handleOpenNotifications('alerts')}
      />

      {/* Evening OLED Dimmer Scrim */}
      {state.settings.oledDim > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[60] pointer-events-none transition-opacity duration-200"
          style={{
            backgroundColor: `rgba(5, 8, 14, ${(state.settings.oledDim / 100).toFixed(2)})`,
          }}
        />
      )}
    </div>
  );
}
