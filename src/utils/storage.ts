import { CURRICULUM_2027 } from '../data/curriculum2027';
import { createStarterState } from '../data/starterData';
import { toSubjectKey } from '../data/studyReminders';
import type {
  AmbientWeather,
  AvatarStyle,
  BacDifficulty,
  BacPaperAttempt,
  BackupFile,
  ColorMode,
  CompanionState,
  CompanionTab,
  DeskLayoutMode,
  IslamicQuoteCategory,
  Lesson,
  MedHubState,
  MistakeEntry,
  MistakeErrorType,
  NoteTag,
  RecommendationMode,
  ReminderCategory,
  ReminderSettings,
  SessionActivity,
  StartupPreference,
  StudyReminder,
  StudySession,
  StudySessionRecord,
  ThemeId,
} from '../types';

const STORAGE_KEY = 'bac2027_study_hub_v4';
const LEGACY_KEYS = ['bac2027_med_hub_v3'];
const VALID_TAGS: NoteTag[] = ['key-rule', 'bac-trap', 'review-question'];
const VALID_ISLAMIC_CATS: IslamicQuoteCategory[] = ['all', 'knowledge', 'patience', 'duas', 'favorites'];
const VALID_COMPANION_TABS: CompanionTab[] = ['islamic', 'calm'];
const VALID_STARTUP_PREFS: StartupPreference[] = ['ask', 'resume', 'dashboard', 'desk'];
const VALID_REMINDER_CATS: ReminderCategory[] = ['rule', 'exam-trap', 'methodology', 'study-tip'];
const VALID_ERROR_TYPES: MistakeErrorType[] = [
  'understanding',
  'calculation',
  'forgotten-rule',
  'misread',
  'methodology',
  'justification',
  'time-pressure',
];
const VALID_DIFFICULTIES: BacDifficulty[] = ['easy', 'medium', 'hard'];
const VALID_ACTIVITIES: SessionActivity[] = [
  'new-lesson',
  'resume',
  'review',
  'exercises',
  'flashcards',
  'free-focus',
];

function normalizeReminderCategory(raw: unknown): ReminderCategory | null {
  if (raw === 'rule' || raw === 'exam-trap' || raw === 'methodology' || raw === 'study-tip') {
    return raw;
  }
  // Seamlessly migrate legacy category IDs
  if (raw === 'trap') return 'exam-trap';
  if (raw === 'method') return 'methodology';
  if (raw === 'recall') return 'study-tip';
  return null;
}

export function isPixelTheme(theme: ThemeId): boolean {
  return theme === '8bit' || theme === 'fuji8bit';
}

export function normalizeTheme(val: unknown): ThemeId {
  if (val === 'ghibli' || val === '8bit' || val === 'fuji8bit') return val;
  // Seamlessly migrate legacy 'sunset' or 'medical' to quiet-luxury 'pastel'
  return 'pastel';
}

export function normalizeAmbientWeather(val: unknown): AmbientWeather {
  if (val === 'sakura' || val === 'snow' || val === 'off') return val;
  return 'off';
}

export function normalizeColorMode(val: unknown): ColorMode {
  return val === 'light' ? 'light' : 'dark';
}

export function normalizeStartupPreference(val: unknown): StartupPreference {
  return VALID_STARTUP_PREFS.includes(val as StartupPreference) ? (val as StartupPreference) : 'ask';
}

export function normalizeCustomFocusMinutes(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 40;
  return Math.min(180, Math.max(5, Math.round(n)));
}

export function normalizeDeskLayout(val: unknown): DeskLayoutMode {
  if (val === 'tracking' || val === 'ambient') return val;
  return 'focus';
}

export function normalizeRecommendationMode(val: unknown): RecommendationMode {
  if (val === 'quick-25' || val === 'review-only') return val;
  return 'balanced';
}

export function normalizeMistakes(raw: unknown): MistakeEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: MistakeEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    if (typeof m.id !== 'string' || typeof m.subjectId !== 'string') continue;
    const errorType = VALID_ERROR_TYPES.includes(m.errorType as MistakeErrorType)
      ? (m.errorType as MistakeErrorType)
      : 'understanding';
    out.push({
      id: m.id,
      subjectId: m.subjectId,
      unitId: typeof m.unitId === 'string' ? m.unitId : '',
      lessonId: typeof m.lessonId === 'string' ? m.lessonId : '',
      sourceRef: typeof m.sourceRef === 'string' ? m.sourceRef : '',
      questionRef: typeof m.questionRef === 'string' ? m.questionRef : '',
      wrongAnswer: typeof m.wrongAnswer === 'string' ? m.wrongAnswer : '',
      correctReasoning: typeof m.correctReasoning === 'string' ? m.correctReasoning : '',
      errorType,
      createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
      note: typeof m.note === 'string' ? m.note : '',
      isCorrected: Boolean(m.isCorrected),
      repeatCount:
        typeof m.repeatCount === 'number' && Number.isFinite(m.repeatCount)
          ? Math.max(1, Math.round(m.repeatCount))
          : 1,
      reviewDate: typeof m.reviewDate === 'string' && m.reviewDate ? m.reviewDate : undefined,
    });
  }
  return out;
}

export function normalizeBacPapers(raw: unknown): BacPaperAttempt[] {
  if (!Array.isArray(raw)) return [];
  const out: BacPaperAttempt[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    if (typeof p.id !== 'string' || typeof p.subjectId !== 'string') continue;
    const yearNum = Number(p.year);
    const scoreNum = Number(p.score);
    const durNum = Number(p.durationMinutes);
    if (!Number.isFinite(yearNum) || !Number.isFinite(scoreNum) || !Number.isFinite(durNum)) continue;
    out.push({
      id: p.id,
      subjectId: p.subjectId,
      year: Math.min(2030, Math.max(2008, Math.round(yearNum))),
      topicNumber: p.topicNumber === 2 ? 2 : 1,
      attemptedAt: typeof p.attemptedAt === 'string' ? p.attemptedAt : new Date().toISOString(),
      score: Math.min(20, Math.max(0, Math.round(scoreNum * 100) / 100)),
      durationMinutes: Math.max(1, Math.round(durNum)),
      difficulty: VALID_DIFFICULTIES.includes(p.difficulty as BacDifficulty)
        ? (p.difficulty as BacDifficulty)
        : 'medium',
      unitIds: Array.isArray(p.unitIds) ? p.unitIds.filter((u): u is string => typeof u === 'string') : [],
      isCorrected: Boolean(p.isCorrected),
      linkedMistakeIds: Array.isArray(p.linkedMistakeIds)
        ? p.linkedMistakeIds.filter((id): id is string => typeof id === 'string')
        : [],
      retryDate: typeof p.retryDate === 'string' && p.retryDate ? p.retryDate : undefined,
      notes: typeof p.notes === 'string' ? p.notes : '',
    });
  }
  return out;
}

export function normalizeSessionHistory(raw: unknown): StudySessionRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: StudySessionRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    if (typeof s.id !== 'string' || typeof s.subjectId !== 'string') continue;
    const actualMins = Number(s.actualFocusMinutes);
    const plannedMins = Number(s.plannedMinutes);
    out.push({
      id: s.id,
      startTimestamp: typeof s.startTimestamp === 'string' ? s.startTimestamp : new Date().toISOString(),
      endTimestamp: typeof s.endTimestamp === 'string' ? s.endTimestamp : new Date().toISOString(),
      subjectId: s.subjectId,
      lessonId: typeof s.lessonId === 'string' ? s.lessonId : undefined,
      objective: VALID_ACTIVITIES.includes(s.objective as SessionActivity)
        ? (s.objective as SessionActivity)
        : 'resume',
      plannedMinutes: Number.isFinite(plannedMins) ? Math.max(1, Math.round(plannedMins)) : 50,
      actualFocusMinutes: Number.isFinite(actualMins) ? Math.max(1, Math.round(actualMins)) : 1,
      completionStatus: s.completionStatus === 'logged-early' ? 'logged-early' : 'completed',
      masteryBefore: typeof s.masteryBefore === 'number' ? s.masteryBefore : undefined,
      masteryAfter: typeof s.masteryAfter === 'number' ? s.masteryAfter : undefined,
      notesAddedCount:
        typeof s.notesAddedCount === 'number' && Number.isFinite(s.notesAddedCount)
          ? Math.max(0, Math.round(s.notesAddedCount))
          : 0,
      flashcardsReviewedCount:
        typeof s.flashcardsReviewedCount === 'number' && Number.isFinite(s.flashcardsReviewedCount)
          ? Math.max(0, Math.round(s.flashcardsReviewedCount))
          : 0,
    });
  }
  return out;
}

export function normalizeCustomWallpapers(raw: unknown): Partial<Record<ThemeId, string>> {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const out: Partial<Record<ThemeId, string>> = {};
  for (const key of ['pastel', 'ghibli', '8bit', 'fuji8bit'] as ThemeId[]) {
    const val = obj[key];
    if (typeof val === 'string' && val.startsWith('data:image/') && val.length <= 2_500_000) {
      out[key] = val;
    }
  }
  return out;
}

export function normalizeReminderSettings(raw: unknown, fallback: ReminderSettings): ReminderSettings {
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as { enabled?: unknown; categories?: unknown; manualOnly?: unknown; hideDuringFocus?: unknown };
  const cats = Array.isArray(r.categories)
    ? Array.from(
        new Set(
          r.categories
            .map((c) => normalizeReminderCategory(c))
            .filter((c): c is ReminderCategory => c !== null)
        )
      )
    : fallback.categories;
  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : fallback.enabled,
    categories: cats.length > 0 ? cats : fallback.categories,
    manualOnly: Boolean(r.manualOnly),
    hideDuringFocus: Boolean(r.hideDuringFocus),
  };
}

export function normalizeStudySession(raw: unknown): StudySession | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<StudySession>;
  if (typeof s.id !== 'string' || typeof s.subjectId !== 'string') return null;
  return {
    id: s.id,
    subjectId: s.subjectId,
    unitId: typeof s.unitId === 'string' ? s.unitId : undefined,
    lessonId: typeof s.lessonId === 'string' ? s.lessonId : undefined,
    activity:
      s.activity === 'new-lesson' ||
      s.activity === 'resume' ||
      s.activity === 'review' ||
      s.activity === 'exercises' ||
      s.activity === 'flashcards' ||
      s.activity === 'free-focus'
        ? s.activity
        : 'resume',
    timerMode:
      s.timerMode === '25/5' ||
      s.timerMode === '50/10' ||
      s.timerMode === 'custom' ||
      s.timerMode === 'stopwatch' ||
      s.timerMode === 'none'
        ? s.timerMode
        : '50/10',
    customMinutes:
      typeof s.customMinutes === 'number' && Number.isFinite(s.customMinutes)
        ? Math.min(180, Math.max(5, Math.round(s.customMinutes)))
        : undefined,
    startedAt: typeof s.startedAt === 'string' ? s.startedAt : new Date().toISOString(),
    status: s.status === 'active' || s.status === 'paused' || s.status === 'completed' ? s.status : 'paused',
  };
}

export function normalizeBookmarkedReminders(raw: unknown): StudyReminder[] {
  if (!Array.isArray(raw)) return [];
  const out: StudyReminder[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.id !== 'string') continue;
    const textAr =
      typeof r.textAr === 'string' && r.textAr.trim()
        ? r.textAr
        : typeof r.text === 'string' && r.text.trim()
        ? r.text
        : null;
    if (!textAr) continue;
    const category = normalizeReminderCategory(r.category) ?? 'rule';
    if (!VALID_REMINDER_CATS.includes(category)) continue;
    const subjectId = toSubjectKey(typeof r.subjectId === 'string' ? r.subjectId : undefined) ?? undefined;
    out.push({
      id: r.id,
      subjectId,
      category,
      textAr,
      formula: typeof r.formula === 'string' && r.formula.trim() ? r.formula : undefined,
      priority: typeof r.priority === 'number' && Number.isFinite(r.priority) ? r.priority : 10,
      sourceType:
        r.sourceType === 'verified-curriculum' ||
        r.sourceType === 'general-study-tip' ||
        r.sourceType === 'personal-note'
          ? r.sourceType
          : 'personal-note',
      verified: typeof r.verified === 'boolean' ? r.verified : true,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : undefined,
      isCustom: typeof r.isCustom === 'boolean' ? r.isCustom : undefined,
      lessonId: typeof r.lessonId === 'string' && r.lessonId ? r.lessonId : undefined,
      answerAr: typeof r.answerAr === 'string' && r.answerAr.trim() ? r.answerAr : undefined,
      sourceMistakeId:
        typeof r.sourceMistakeId === 'string' && r.sourceMistakeId ? r.sourceMistakeId : undefined,
    });
  }
  return out;
}

export function normalizeAvatar(val: unknown): AvatarStyle {
  if (val === 'scholar-2' || val === 'doctor-2') return 'scholar-2';
  if (val === 'scholar-3' || val === 'doctor-3') return 'scholar-3';
  return 'scholar-1';
}

export function normalizeOledDim(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.min(70, Math.max(0, Math.round(n)));
}

export function normalizeCompanion(raw: unknown, fallback: CompanionState): CompanionState {
  if (!raw || typeof raw !== 'object') return fallback;
  const c = raw as Partial<CompanionState>;
  return {
    petName: typeof c.petName === 'string' && c.petName.trim() ? c.petName.trim().slice(0, 20) : fallback.petName,
    activeTab: VALID_COMPANION_TABS.includes(c.activeTab as CompanionTab)
      ? (c.activeTab as CompanionTab)
      : fallback.activeTab,
    islamicCategory: VALID_ISLAMIC_CATS.includes(c.islamicCategory as IslamicQuoteCategory)
      ? (c.islamicCategory as IslamicQuoteCategory)
      : fallback.islamicCategory,
    favoriteIslamicIds: Array.isArray(c.favoriteIslamicIds)
      ? c.favoriteIslamicIds.filter((id): id is string => typeof id === 'string')
      : fallback.favoriteIslamicIds,
    quietMode: Boolean(c.quietMode),
    hidden: Boolean(c.hidden),
  };
}

export function normalizeLesson(raw: Omit<Lesson, 'stages'> & { stages?: Record<string, unknown> }): Lesson {
  const s = (raw.stages ?? {}) as Record<string, unknown>;
  const lessonDone = Boolean(s.lessonDone ?? s.understood);
  const rulesWritten = Boolean(s.rulesWritten ?? s.summarized);
  const exercisesDone = Boolean(s.exercisesDone ?? s.exercises);
  const notes = typeof raw.notes === 'string' ? raw.notes : '';
  const noteTags = Array.isArray(raw.noteTags)
    ? raw.noteTags.filter((t): t is NoteTag => VALID_TAGS.includes(t as NoteTag))
    : [];
  const noteUpdatedAt =
    typeof raw.noteUpdatedAt === 'string' && raw.noteUpdatedAt
      ? raw.noteUpdatedAt
      : notes.trim().length > 0
      ? raw.updatedAt
      : undefined;

  return {
    ...raw,
    stages: { lessonDone, rulesWritten, exercisesDone },
    notes,
    noteTags,
    noteUpdatedAt,
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes : [],
  };
}

function normalizeArabicTitleKey(subjectId: string, title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip harakat
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[()[\]{}«».,:;—–\-_/\\'"!?؟]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${subjectId}::${cleaned}`;
}

/**
 * Ensures newly added official 2026/2027 units & lessons appear for existing users
 * without losing any checkmarks, notes, tags, mistakes, or confidence.
 * Matches existing lessons by exact ID first, then by normalized (subjectId + title).
 */
export function mergeMissingCurriculumLessons(existing: Lesson[], nowIso: string): Lesson[] {
  const seenIds = new Set(existing.map((l) => l.id));
  const seenTitleKeys = new Set(existing.map((l) => normalizeArabicTitleKey(l.subjectId, l.title)));
  const merged = [...existing];
  let orderCounter = merged.reduce((max, l) => Math.max(max, l.order || 0), 0);

  for (const seed of CURRICULUM_2027) {
    const titleKey = normalizeArabicTitleKey(seed.subjectId, seed.title);
    if (seenIds.has(seed.id) || seenTitleKeys.has(titleKey)) continue;
    orderCounter += 1;
    seenIds.add(seed.id);
    seenTitleKeys.add(titleKey);
    merged.push({
      id: seed.id,
      subjectId: seed.subjectId,
      trimester: seed.trimester,
      unit: seed.unit,
      title: seed.title,
      order: orderCounter,
      stages: {
        lessonDone: Boolean(seed.stages?.lessonDone),
        rulesWritten: Boolean(seed.stages?.rulesWritten),
        exercisesDone: Boolean(seed.stages?.exercisesDone),
      },
      confidence: seed.confidence ?? 1,
      weakSpot: Boolean(seed.weakSpot),
      notes: seed.notes ?? '',
      noteTags: seed.noteTags ?? [],
      noteUpdatedAt: seed.notes && seed.notes.trim().length > 0 ? nowIso : undefined,
      mistakes: seed.mistakes ?? [],
      updatedAt: nowIso,
    });
  }
  return merged;
}

export function applyTheme(
  theme: ThemeId,
  nightMode = false,
  customCursor = false,
  colorMode: ColorMode = 'dark',
  oledBlack = false
): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-color-mode', colorMode);
  document.documentElement.setAttribute('data-night', nightMode ? 'true' : 'false');
  document.documentElement.setAttribute('data-oled', oledBlack ? 'true' : 'false');
  document.documentElement.classList.toggle('med-cursor-active', Boolean(customCursor));
}

export function loadState(): MedHubState {
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const oldKey of LEGACY_KEYS) {
        const legacyRaw = window.localStorage.getItem(oldKey);
        if (legacyRaw) {
          raw = legacyRaw;
          break;
        }
      }
    }
    if (!raw) return createStarterState();
    const parsed = JSON.parse(raw) as Partial<MedHubState>;
    const starter = createStarterState();
    if (!parsed || !Array.isArray(parsed.lessons) || !Array.isArray(parsed.flashcards)) {
      return starter;
    }
    const normalizedLessons =
      parsed.lessons.length > 0
        ? parsed.lessons.map((l) =>
            normalizeLesson(l as unknown as Omit<Lesson, 'stages'> & { stages?: Record<string, unknown> })
          )
        : starter.lessons;
    const mergedLessons = mergeMissingCurriculumLessons(normalizedLessons, new Date().toISOString());

    return {
      lessons: mergedLessons,
      flashcards: parsed.flashcards,
      dailyGoals: Array.isArray(parsed.dailyGoals) ? parsed.dailyGoals : starter.dailyGoals,
      studyLogs:
        Array.isArray(parsed.studyLogs) && parsed.studyLogs.length > 0
          ? parsed.studyLogs
          : starter.studyLogs,
      focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : starter.focusSessions,
      gradeSim: {
        ...starter.gradeSim,
        ...(parsed.gradeSim ?? {}),
        manualGrades: {
          ...starter.gradeSim.manualGrades,
          ...(parsed.gradeSim?.manualGrades ?? {}),
        },
      },
      profile: {
        ...starter.profile,
        ...(parsed.profile ?? {}),
        avatar: normalizeAvatar(parsed.profile?.avatar),
      },
      settings: {
        theme: normalizeTheme(parsed.settings?.theme),
        colorMode: normalizeColorMode(parsed.settings?.colorMode),
        nightMode: parsed.settings?.nightMode !== undefined ? Boolean(parsed.settings.nightMode) : true,
        oledBlack: Boolean(parsed.settings?.oledBlack),
        oledDim: normalizeOledDim(parsed.settings?.oledDim),
        customCursor: Boolean(parsed.settings?.customCursor),
        startupPreference: normalizeStartupPreference(parsed.settings?.startupPreference),
        customFocusMinutes: normalizeCustomFocusMinutes(parsed.settings?.customFocusMinutes),
        customWallpapers: normalizeCustomWallpapers(parsed.settings?.customWallpapers),
        deskLayout: normalizeDeskLayout(parsed.settings?.deskLayout),
        disableParticles: Boolean(parsed.settings?.disableParticles),
        ambientWeather: normalizeAmbientWeather(parsed.settings?.ambientWeather),
        recommendationMode: normalizeRecommendationMode(parsed.settings?.recommendationMode),
      },
      companion: normalizeCompanion(parsed.companion, starter.companion),
      activeSession: normalizeStudySession(parsed.activeSession),
      lastSession:
        parsed.lastSession !== undefined
          ? normalizeStudySession(parsed.lastSession)
          : starter.lastSession,
      reminderSettings: normalizeReminderSettings(parsed.reminderSettings, starter.reminderSettings),
      bookmarkedReminders: normalizeBookmarkedReminders(parsed.bookmarkedReminders),
      clearedAlertKeys: Array.isArray(parsed.clearedAlertKeys)
        ? parsed.clearedAlertKeys.filter((k): k is string => typeof k === 'string')
        : [],
      mistakes: normalizeMistakes(parsed.mistakes),
      bacPapers: normalizeBacPapers(parsed.bacPapers),
      sessionHistory: normalizeSessionHistory(parsed.sessionHistory),
    };
  } catch {
    return createStarterState();
  }
}

export function saveState(state: MedHubState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore quota errors
  }
}

export function exportBackupJson(state: MedHubState): string {
  const payload: BackupFile = {
    app: 'BAC_2027_STUDY_HUB',
    version: 7,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(rawText: string): { ok: true; data: MedHubState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'صيغة الملف غير صالحة.' };
    }
    const data = (parsed.data ?? parsed) as Partial<MedHubState>;
    if (!Array.isArray(data.lessons) || !Array.isArray(data.flashcards)) {
      return { ok: false, error: 'الملف يجب أن يحتوي على بيانات الدروس والبطاقات التعليمية.' };
    }
    const starter = createStarterState();
    return {
      ok: true,
      data: {
        lessons: data.lessons.map((l) =>
          normalizeLesson(l as unknown as Omit<Lesson, 'stages'> & { stages?: Record<string, unknown> })
        ),
        flashcards: data.flashcards,
        dailyGoals: Array.isArray(data.dailyGoals) ? data.dailyGoals : starter.dailyGoals,
        studyLogs: Array.isArray(data.studyLogs) ? data.studyLogs : starter.studyLogs,
        focusSessions: Array.isArray(data.focusSessions) ? data.focusSessions : starter.focusSessions,
        gradeSim: {
          ...starter.gradeSim,
          ...(data.gradeSim ?? {}),
          manualGrades: {
            ...starter.gradeSim.manualGrades,
            ...(data.gradeSim?.manualGrades ?? {}),
          },
        },
        profile: {
          ...starter.profile,
          ...(data.profile ?? {}),
          avatar: normalizeAvatar(data.profile?.avatar),
        },
        settings: {
          theme: normalizeTheme(data.settings?.theme),
          colorMode: normalizeColorMode(data.settings?.colorMode),
          nightMode: data.settings?.nightMode !== undefined ? Boolean(data.settings.nightMode) : true,
          oledBlack: Boolean(data.settings?.oledBlack),
          oledDim: normalizeOledDim(data.settings?.oledDim),
          customCursor: Boolean(data.settings?.customCursor),
          startupPreference: normalizeStartupPreference(data.settings?.startupPreference),
          customFocusMinutes: normalizeCustomFocusMinutes(data.settings?.customFocusMinutes),
          customWallpapers: normalizeCustomWallpapers(data.settings?.customWallpapers),
          deskLayout: normalizeDeskLayout(data.settings?.deskLayout),
          disableParticles: Boolean(data.settings?.disableParticles),
          ambientWeather: normalizeAmbientWeather(data.settings?.ambientWeather),
          recommendationMode: normalizeRecommendationMode(data.settings?.recommendationMode),
        },
        companion: normalizeCompanion(data.companion, starter.companion),
        activeSession: normalizeStudySession(data.activeSession),
        lastSession:
          data.lastSession !== undefined
            ? normalizeStudySession(data.lastSession)
            : starter.lastSession,
        reminderSettings: normalizeReminderSettings(data.reminderSettings, starter.reminderSettings),
        bookmarkedReminders: normalizeBookmarkedReminders(data.bookmarkedReminders),
        clearedAlertKeys: Array.isArray(data.clearedAlertKeys)
          ? data.clearedAlertKeys.filter((k): k is string => typeof k === 'string')
          : [],
        mistakes: normalizeMistakes(data.mistakes),
        bacPapers: normalizeBacPapers(data.bacPapers),
        sessionHistory: normalizeSessionHistory(data.sessionHistory),
      },
    };
  } catch {
    return { ok: false, error: 'تعذر قراءة ملف JSON. تأكد من سلامة الملف.' };
  }
}

export function downloadJsonFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
