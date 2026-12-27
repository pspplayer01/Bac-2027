export type ThemeId = 'pastel' | 'ghibli' | '8bit' | 'fuji8bit';

export type AmbientWeather = 'off' | 'sakura' | 'snow';

export type ColorMode = 'dark' | 'light';

export type StartupPreference = 'ask' | 'resume' | 'dashboard' | 'desk';

export type SessionActivity =
  | 'new-lesson'
  | 'resume'
  | 'review'
  | 'exercises'
  | 'flashcards'
  | 'free-focus';

export type SessionTimerMode = '25/5' | '50/10' | 'custom' | 'stopwatch' | 'none';

export interface StudySession {
  id: string;
  subjectId: string;
  unitId?: string;
  lessonId?: string;
  activity: SessionActivity;
  timerMode: SessionTimerMode;
  customMinutes?: number;
  startedAt: string;
  status: 'active' | 'paused' | 'completed';
}

export type ReminderCategory = 'rule' | 'exam-trap' | 'methodology' | 'study-tip';

export type SubjectKey =
  | 'sciences'
  | 'physics'
  | 'math'
  | 'arabic'
  | 'philosophy'
  | 'islamic'
  | 'histgeo'
  | 'french'
  | 'english';

export interface StudyReminder {
  id: string;
  subjectId?: SubjectKey;
  /** Keywords matched case-insensitively against the active unit or lesson title */
  unitHints?: string[];
  activity?: Array<
    'learn' | 'continue' | 'review' | 'exercises' | 'flashcards' | 'free-focus'
  >;
  /** 0 = not started, 1 = understood only, 2 = understood + rules written */
  masteryStage?: number[];
  category: ReminderCategory;
  textAr: string;
  /** Isolated KaTeX expression rendered inside dir="ltr" */
  formula?: string;
  priority: number;
  sourceType: 'verified-curriculum' | 'general-study-tip' | 'personal-note';
  verified: boolean;
  createdAt?: string;
  isCustom?: boolean;
  lessonId?: string;
  /** Optional hidden answer revealed via إظهار الإجابة for quick-recall reminders */
  answerAr?: string;
  sourceMistakeId?: string;
}

export interface ReminderSettings {
  enabled: boolean;
  categories: ReminderCategory[];
  manualOnly: boolean;
  hideDuringFocus: boolean;
}

export type NavModule =
  | 'dashboard'
  | 'curriculum'
  | 'training'
  | 'notifications'
  | 'flashcards'
  | 'simulator'
  | 'focus';

export type DeskLayoutMode = 'focus' | 'tracking' | 'ambient';

export type RecommendationMode = 'balanced' | 'quick-25' | 'review-only';

export type MistakeErrorType =
  | 'understanding'
  | 'calculation'
  | 'forgotten-rule'
  | 'misread'
  | 'methodology'
  | 'justification'
  | 'time-pressure';

export interface MistakeEntry {
  id: string;
  subjectId: string;
  unitId: string;
  lessonId: string;
  sourceRef: string;
  questionRef: string;
  wrongAnswer: string;
  correctReasoning: string;
  errorType: MistakeErrorType;
  createdAt: string;
  note: string;
  isCorrected: boolean;
  repeatCount: number;
  reviewDate?: string;
}

export type BacDifficulty = 'easy' | 'medium' | 'hard';

export interface BacPaperAttempt {
  id: string;
  subjectId: string;
  year: number;
  topicNumber: 1 | 2;
  attemptedAt: string;
  score: number; // 0 to 20
  durationMinutes: number; // > 0
  difficulty: BacDifficulty;
  unitIds: string[];
  isCorrected: boolean;
  linkedMistakeIds: string[];
  retryDate?: string;
  notes: string;
}

export interface StudySessionRecord {
  id: string;
  startTimestamp: string;
  endTimestamp: string;
  subjectId: string;
  lessonId?: string;
  objective: SessionActivity;
  plannedMinutes: number;
  actualFocusMinutes: number;
  completionStatus: 'completed' | 'logged-early';
  masteryBefore?: number;
  masteryAfter?: number;
  notesAddedCount: number;
  flashcardsReviewedCount: number;
}

export type Trimester = 1 | 2 | 3;

export type LessonStatus = 'not-started' | 'reviewing' | 'mastered';

export type UnitStatus = 'not-started' | 'incomplete' | 'completed';

export type StageKey = 'lessonDone' | 'rulesWritten' | 'exercisesDone';

export type NoteTag = 'key-rule' | 'bac-trap' | 'review-question';

export type AvatarStyle = 'scholar-1' | 'scholar-2' | 'scholar-3';

export type IslamicQuoteCategory = 'all' | 'knowledge' | 'patience' | 'duas' | 'favorites';

export type CompanionTab = 'islamic' | 'calm';

export interface Subject {
  id: string;
  nameAr: string;
  shortNameAr: string;
  coefficient: number;
  order: number;
  pillar: 'snv' | 'physics' | 'math' | 'humanities';
  color: string;
}

export interface LessonStages {
  lessonDone: boolean;
  rulesWritten: boolean;
  exercisesDone: boolean;
}

export interface Lesson {
  id: string;
  subjectId: string;
  trimester: Trimester;
  unit: string;
  title: string;
  order: number;
  stages: LessonStages;
  confidence: number; // 1 to 5
  weakSpot: boolean;
  notes: string;
  noteTags?: NoteTag[];
  noteUpdatedAt?: string;
  mistakes: string[];
  updatedAt: string;
}

export interface Flashcard {
  id: string;
  subjectId: string;
  lessonId?: string;
  unit: string;
  front: string;
  back: string;
  weakSpot?: boolean;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
  lastReviewedAt?: string;
}

export interface DailyGoal {
  id: string;
  title: string;
  completed: boolean;
  subjectId?: string;
  lessonId?: string;
  createdAt: string;
}

export interface DailyStudyLog {
  date: string; // YYYY-MM-DD
  minutes: number;
  lessonsMastered: number;
  flashcardsReviewed: number;
}

export interface FocusSessionRecord {
  id: string;
  subjectId: string;
  goalId?: string;
  mode: '25/5' | '50/10' | 'custom' | 'stopwatch';
  minutes: number;
  completedAt: string;
}

export interface GradeSimState {
  autoSync: boolean;
  includeSports: boolean;
  sportsGrade: number;
  manualGrades: Record<string, number>;
}

export interface UserProfile {
  name: string;
  title: string;
  avatar: AvatarStyle;
  targetAverage: number; // default 17.50
  dailyTargetMinutes: number; // default 240 (4h)
  bacExamDate: string; // YYYY-MM-DD
  xp: number;
  streakDays: number;
  lastStudyDate: string;
}

export interface CompanionState {
  petName: string; // default 'باري' (Barry)
  activeTab: CompanionTab;
  islamicCategory: IslamicQuoteCategory;
  favoriteIslamicIds: string[];
  quietMode: boolean;
  hidden?: boolean;
}

export interface AppSettings {
  theme: ThemeId;
  colorMode: ColorMode;
  nightMode: boolean;
  oledBlack: boolean;
  oledDim: number; // 0 to 70 (%) smooth late-night screen dimmer for Tab S8 Ultra
  customCursor: boolean;
  startupPreference: StartupPreference;
  customFocusMinutes: number;
  customWallpapers?: Partial<Record<ThemeId, string>>;
  deskLayout?: DeskLayoutMode;
  disableParticles?: boolean;
  ambientWeather?: AmbientWeather;
  recommendationMode?: RecommendationMode;
}

export interface MedHubState {
  lessons: Lesson[];
  flashcards: Flashcard[];
  dailyGoals: DailyGoal[];
  studyLogs: DailyStudyLog[];
  focusSessions: FocusSessionRecord[];
  gradeSim: GradeSimState;
  profile: UserProfile;
  settings: AppSettings;
  companion: CompanionState;
  activeSession: StudySession | null;
  lastSession: StudySession | null;
  reminderSettings: ReminderSettings;
  bookmarkedReminders: StudyReminder[];
  clearedAlertKeys?: string[];
  mistakes: MistakeEntry[];
  bacPapers: BacPaperAttempt[];
  sessionHistory: StudySessionRecord[];
}

export interface BackupFile {
  app: 'BAC_2027_STUDY_HUB' | 'BAC_2027_MED_HUB';
  version: 2 | 3 | 4 | 5 | 6 | 7;
  exportedAt: string;
  data: MedHubState;
}
