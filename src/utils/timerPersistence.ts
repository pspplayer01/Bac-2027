export type PersistedTimerMode = '25/5' | '50/10' | 'custom' | 'stopwatch';
export type PersistedTimerPhase = 'focus' | 'break';

export interface PersistedTimerState {
  mode: PersistedTimerMode;
  phase: PersistedTimerPhase;
  running: boolean;
  subjectId: string;
  lessonId?: string;
  goalId?: string;
  plannedMinutes: number;
  /** Remaining seconds stored when paused (ignored for stopwatch) */
  secondsLeft: number;
  /** Elapsed seconds stored when paused (used for stopwatch) */
  elapsedSeconds: number;
  /** Epoch ms when the current running interval ends (countdown mode while running) */
  targetEndAtMs: number | null;
  /** Epoch ms when the current running interval started (stopwatch & focus tracking) */
  startedAtMs: number | null;
  /** ISO timestamp when this session first began focusing */
  sessionStartedAtIso: string | null;
  /** Total accumulated focus ms strictly excluding paused and break periods */
  accumulatedFocusMs: number;
  /** Mastery count (0..3) at session start */
  masteryBefore: number | null;
  /** Notes added/saved while this session was active */
  notesAddedCount: number;
  /** Flashcards reviewed while this session was active */
  flashcardsReviewedCount: number;
}

export const TIMER_STORAGE_KEY = 'bac2027_timer_v1';

export function createInitialTimerState(subjectId: string, customMinutes = 40): PersistedTimerState {
  const mins = Math.min(180, Math.max(5, Math.round(customMinutes || 40)));
  void mins;
  return {
    mode: '50/10',
    phase: 'focus',
    running: false,
    subjectId,
    plannedMinutes: 50,
    secondsLeft: 50 * 60,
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

export function getPlannedSecondsForMode(
  mode: PersistedTimerMode,
  phase: PersistedTimerPhase,
  customMinutes: number
): number {
  if (mode === 'stopwatch') return 0;
  if (mode === '25/5') return (phase === 'focus' ? 25 : 5) * 60;
  if (mode === '50/10') return (phase === 'focus' ? 50 : 10) * 60;
  return (phase === 'focus' ? Math.max(5, Math.min(180, Math.round(customMinutes))) : 10) * 60;
}

export interface TimerSnapshot {
  secondsLeft: number;
  elapsedSeconds: number;
  totalFocusMs: number;
  totalFocusMinutes: number;
  completedCountdown: boolean;
}

/**
 * Computes exact live timer values from wall-clock timestamps so browser sleep,
 * tab backgrounding, or full page reload never loses or drifts focus time.
 */
export function computeTimerSnapshot(state: PersistedTimerState, nowMs: number = Date.now()): TimerSnapshot {
  let secondsLeft = state.secondsLeft;
  let elapsedSeconds = state.elapsedSeconds;
  let completedCountdown = false;

  if (state.running) {
    if (state.mode === 'stopwatch') {
      const deltaSec = state.startedAtMs ? Math.max(0, Math.floor((nowMs - state.startedAtMs) / 1000)) : 0;
      elapsedSeconds = state.elapsedSeconds + deltaSec;
    } else if (state.targetEndAtMs !== null) {
      const remainingMs = state.targetEndAtMs - nowMs;
      if (remainingMs <= 0) {
        secondsLeft = 0;
        completedCountdown = true;
      } else {
        secondsLeft = Math.ceil(remainingMs / 1000);
      }
    }
  }

  // Strictly accumulate ONLY active focus-phase time (exclude pauses & breaks)
  let totalFocusMs = state.accumulatedFocusMs;
  if (state.running && state.phase === 'focus' && state.startedAtMs !== null) {
    const activeEnd =
      state.mode !== 'stopwatch' && state.targetEndAtMs !== null
        ? Math.min(nowMs, state.targetEndAtMs)
        : nowMs;
    totalFocusMs += Math.max(0, activeEnd - state.startedAtMs);
  }

  const totalFocusMinutes = Math.floor(totalFocusMs / 60_000);

  return {
    secondsLeft,
    elapsedSeconds,
    totalFocusMs,
    totalFocusMinutes,
    completedCountdown,
  };
}

export function startTimerTransition(
  state: PersistedTimerState,
  nowMs: number = Date.now(),
  masteryBefore?: number | null
): PersistedTimerState {
  if (state.running) return state;
  const isFreshFocusStart =
    state.phase === 'focus' && state.sessionStartedAtIso === null && state.accumulatedFocusMs === 0;
  return {
    ...state,
    running: true,
    startedAtMs: nowMs,
    targetEndAtMs: state.mode === 'stopwatch' ? null : nowMs + state.secondsLeft * 1000,
    sessionStartedAtIso: isFreshFocusStart ? new Date(nowMs).toISOString() : state.sessionStartedAtIso,
    masteryBefore:
      isFreshFocusStart && masteryBefore !== undefined ? masteryBefore : state.masteryBefore,
  };
}

export function pauseTimerTransition(
  state: PersistedTimerState,
  nowMs: number = Date.now()
): PersistedTimerState {
  if (!state.running) return state;
  const snap = computeTimerSnapshot(state, nowMs);
  return {
    ...state,
    running: false,
    secondsLeft: snap.secondsLeft,
    elapsedSeconds: snap.elapsedSeconds,
    targetEndAtMs: null,
    startedAtMs: null,
    accumulatedFocusMs: snap.totalFocusMs,
  };
}

export function extendTimerMinutesTransition(
  state: PersistedTimerState,
  extraMinutes: number,
  nowMs: number = Date.now()
): PersistedTimerState {
  const extraSec = Math.max(60, Math.round(extraMinutes * 60));
  if (state.mode === 'stopwatch') {
    return state;
  }
  const snap = computeTimerSnapshot(state, nowMs);
  const newSecondsLeft = snap.secondsLeft + extraSec;
  return {
    ...state,
    secondsLeft: newSecondsLeft,
    plannedMinutes: state.plannedMinutes + Math.round(extraMinutes),
    targetEndAtMs: state.running ? nowMs + newSecondsLeft * 1000 : null,
  };
}

export function resetTimerTransition(
  state: PersistedTimerState,
  mode: PersistedTimerMode,
  phase: PersistedTimerPhase,
  customMinutes: number
): PersistedTimerState {
  const seconds = getPlannedSecondsForMode(mode, phase, customMinutes);
  const plannedMinutes =
    mode === 'stopwatch'
      ? Math.max(1, Math.round(customMinutes || 40))
      : mode === '25/5'
      ? 25
      : mode === '50/10'
      ? 50
      : Math.max(5, Math.min(180, Math.round(customMinutes)));

  return {
    ...state,
    mode,
    phase,
    running: false,
    plannedMinutes,
    secondsLeft: seconds,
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

export function loadPersistedTimer(fallbackSubjectId: string, customMinutes = 40): PersistedTimerState {
  try {
    const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return createInitialTimerState(fallbackSubjectId, customMinutes);
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialTimerState(fallbackSubjectId, customMinutes);
    }
    const mode: PersistedTimerMode =
      parsed.mode === '25/5' ||
      parsed.mode === '50/10' ||
      parsed.mode === 'custom' ||
      parsed.mode === 'stopwatch'
        ? parsed.mode
        : '50/10';
    const phase: PersistedTimerPhase = parsed.phase === 'break' ? 'break' : 'focus';
    return {
      mode,
      phase,
      running: Boolean(parsed.running),
      subjectId: typeof parsed.subjectId === 'string' && parsed.subjectId ? parsed.subjectId : fallbackSubjectId,
      lessonId: typeof parsed.lessonId === 'string' ? parsed.lessonId : undefined,
      goalId: typeof parsed.goalId === 'string' ? parsed.goalId : undefined,
      plannedMinutes:
        typeof parsed.plannedMinutes === 'number' && Number.isFinite(parsed.plannedMinutes)
          ? Math.max(1, Math.round(parsed.plannedMinutes))
          : 50,
      secondsLeft:
        typeof parsed.secondsLeft === 'number' && Number.isFinite(parsed.secondsLeft)
          ? Math.max(0, Math.round(parsed.secondsLeft))
          : getPlannedSecondsForMode(mode, phase, customMinutes),
      elapsedSeconds:
        typeof parsed.elapsedSeconds === 'number' && Number.isFinite(parsed.elapsedSeconds)
          ? Math.max(0, Math.round(parsed.elapsedSeconds))
          : 0,
      targetEndAtMs:
        typeof parsed.targetEndAtMs === 'number' && Number.isFinite(parsed.targetEndAtMs)
          ? parsed.targetEndAtMs
          : null,
      startedAtMs:
        typeof parsed.startedAtMs === 'number' && Number.isFinite(parsed.startedAtMs)
          ? parsed.startedAtMs
          : null,
      sessionStartedAtIso: typeof parsed.sessionStartedAtIso === 'string' ? parsed.sessionStartedAtIso : null,
      accumulatedFocusMs:
        typeof parsed.accumulatedFocusMs === 'number' && Number.isFinite(parsed.accumulatedFocusMs)
          ? Math.max(0, parsed.accumulatedFocusMs)
          : 0,
      masteryBefore: typeof parsed.masteryBefore === 'number' ? parsed.masteryBefore : null,
      notesAddedCount:
        typeof parsed.notesAddedCount === 'number' && Number.isFinite(parsed.notesAddedCount)
          ? Math.max(0, Math.round(parsed.notesAddedCount))
          : 0,
      flashcardsReviewedCount:
        typeof parsed.flashcardsReviewedCount === 'number' && Number.isFinite(parsed.flashcardsReviewedCount)
          ? Math.max(0, Math.round(parsed.flashcardsReviewedCount))
          : 0,
    };
  } catch {
    return createInitialTimerState(fallbackSubjectId, customMinutes);
  }
}

export function savePersistedTimer(state: PersistedTimerState): void {
  try {
    window.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
