import assert from 'node:assert/strict';
import test from 'node:test';
import { CURRICULUM_2027 } from '../data/curriculum2027.ts';
import { filterIslamicQuotes, ISLAMIC_QUOTES } from '../data/islamicQuotes.ts';
import { SUBJECTS } from '../data/subjects.ts';
import type { Lesson } from '../types.ts';
import {
  computeSimulatorSummary,
  computeUnfinishedUnitAlerts,
  computeUnitProgressList,
  computeWeightedMastery,
  getDaysUntilBac,
  getLessonStatus,
  getStudyRank,
} from './metrics.ts';
import { formatIntervalAr, previewSm2, scheduleSm2 } from './sm2.ts';
import {
  getContextualReminders,
  STUDY_REMINDERS_3AS,
  toSubjectKey,
} from '../data/studyReminders.ts';
import {
  normalizeBacPapers,
  normalizeDeskLayout,
  normalizeMistakes,
  normalizeRecommendationMode,
  normalizeSessionHistory,
  parseBackupJson,
  mergeMissingCurriculumLessons,
  normalizeAmbientWeather,
  normalizeAvatar,
  normalizeBookmarkedReminders,
  normalizeColorMode,
  normalizeCompanion,
  normalizeLesson,
  normalizeOledDim,
  normalizeReminderSettings,
  normalizeStartupPreference,
  normalizeStudySession,
  normalizeTheme,
} from './storage.ts';
import { computeBacPaperStats, computeMistakeSummary, computeWeeklyAnalytics } from './analytics.ts';
import { computeStudyRecommendation } from './recommendations.ts';
import {
  computeTimerSnapshot,
  createInitialTimerState,
  extendTimerMinutesTransition,
  pauseTimerTransition,
  startTimerTransition,
} from './timerPersistence.ts';

function lesson(overrides: Partial<Lesson>): Lesson {
  return {
    id: overrides.id ?? 'l-1',
    subjectId: overrides.subjectId ?? 'snv',
    trimester: overrides.trimester ?? 1,
    unit: overrides.unit ?? 'U1',
    title: overrides.title ?? 'T1',
    order: overrides.order ?? 1,
    stages: overrides.stages ?? { lessonDone: false, rulesWritten: false, exercisesDone: false },
    confidence: overrides.confidence ?? 3,
    weakSpot: overrides.weakSpot ?? false,
    notes: overrides.notes ?? '',
    noteTags: overrides.noteTags ?? [],
    mistakes: overrides.mistakes ?? [],
    updatedAt: overrides.updatedAt ?? '2026-12-26T10:00:00Z',
  };
}

test('3-checkmark mastery gate and coefficient-weighted mastery compute cleanly', () => {
  const lDone = lesson({
    id: 'a',
    subjectId: 'snv',
    stages: { lessonDone: true, rulesWritten: true, exercisesDone: true },
  });
  const lPartial = lesson({
    id: 'b',
    subjectId: 'physics',
    stages: { lessonDone: true, rulesWritten: true, exercisesDone: false },
  });
  const lZero = lesson({
    id: 'c',
    subjectId: 'math',
    stages: { lessonDone: false, rulesWritten: false, exercisesDone: false },
  });
  assert.equal(getLessonStatus(lDone), 'mastered');
  assert.equal(getLessonStatus(lPartial), 'reviewing');
  assert.equal(getLessonStatus(lZero), 'not-started');
  assert.equal(computeWeightedMastery(SUBJECTS, [lDone, lPartial]), 85);
});

test('Smart unit status prevents alert spam and resolves automatically at 3/3', () => {
  const unitNotStarted = [
    lesson({ id: 'u1-1', subjectId: 'math', unit: 'U-Zero' }),
    lesson({ id: 'u1-2', subjectId: 'math', unit: 'U-Zero' }),
  ];
  const unitIncomplete = [
    lesson({
      id: 'u2-1',
      subjectId: 'physics',
      unit: 'U-Nuclear',
      stages: { lessonDone: true, rulesWritten: true, exercisesDone: true },
    }),
    lesson({
      id: 'u2-2',
      subjectId: 'physics',
      unit: 'U-Nuclear',
      stages: { lessonDone: true, rulesWritten: false, exercisesDone: false },
    }),
  ];
  const unitCompleted = [
    lesson({
      id: 'u3-1',
      subjectId: 'snv',
      unit: 'U-Protein',
      stages: { lessonDone: true, rulesWritten: true, exercisesDone: true },
    }),
  ];

  const all = [...unitNotStarted, ...unitIncomplete, ...unitCompleted];
  const progress = computeUnitProgressList(all);
  assert.equal(progress.find((u) => u.unit === 'U-Zero')?.status, 'not-started');
  assert.equal(progress.find((u) => u.unit === 'U-Nuclear')?.status, 'incomplete');
  assert.equal(progress.find((u) => u.unit === 'U-Protein')?.status, 'completed');

  const alerts = computeUnfinishedUnitAlerts(all);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].unit, 'U-Nuclear');
  assert.equal(alerts[0].unfinishedLessons.length, 1);
});

test('Legacy 4-stage lesson, theme, avatar, and companion migrate safely', () => {
  const migrated = normalizeLesson({
    id: 'old-1',
    subjectId: 'physics',
    trimester: 1,
    unit: 'Old Unit',
    title: 'Old Lesson',
    order: 1,
    stages: { understood: true, summarized: false, exercises: true, pastExams: true },
    confidence: 3,
    weakSpot: false,
    notes: 'قانون مهم للتذكر',
    mistakes: [],
    updatedAt: '2026-12-20T09:00:00Z',
  });
  assert.deepEqual(migrated.stages, { lessonDone: true, rulesWritten: false, exercisesDone: true });
  assert.deepEqual(migrated.noteTags, []);
  assert.equal(migrated.noteUpdatedAt, '2026-12-20T09:00:00Z');

  assert.equal(normalizeTheme('medical'), 'pastel');
  assert.equal(normalizeTheme('sunset'), 'pastel');
  assert.equal(normalizeTheme('pastel'), 'pastel');
  assert.equal(normalizeTheme('ghibli'), 'ghibli');
  assert.equal(normalizeTheme('8bit'), '8bit');
  assert.equal(normalizeTheme('fuji8bit'), 'fuji8bit');
  assert.equal(normalizeAmbientWeather('sakura'), 'sakura');
  assert.equal(normalizeAmbientWeather('snow'), 'snow');
  assert.equal(normalizeAmbientWeather('off'), 'off');
  assert.equal(normalizeAmbientWeather('invalid'), 'off');
  assert.equal(normalizeColorMode('light'), 'light');
  assert.equal(normalizeColorMode('unknown'), 'dark');
  assert.equal(normalizeStartupPreference('desk'), 'desk');
  assert.equal(normalizeStartupPreference('bad'), 'ask');
  assert.equal(normalizeOledDim(-10), 0);
  assert.equal(normalizeOledDim(45), 45);
  assert.equal(normalizeOledDim(95), 70);
  assert.equal(normalizeAvatar('doctor-2'), 'scholar-2');
  assert.equal(normalizeAvatar('doctor-3'), 'scholar-3');

  const comp = normalizeCompanion(
    { petName: 'Barry', favoriteIslamicIds: ['iq-01', 123] },
    {
      petName: 'باري',
      activeTab: 'islamic',
      islamicCategory: 'all',
      favoriteIslamicIds: [],
      quietMode: false,
    }
  );
  assert.equal(comp.petName, 'Barry');
  assert.deepEqual(comp.favoriteIslamicIds, ['iq-01']);
});

test('Islamic inspiration library has all 20 authentic entries and filters cleanly', () => {
  assert.equal(ISLAMIC_QUOTES.length, 20);
  assert.equal(filterIslamicQuotes('all', []).length, 20);
  assert.equal(filterIslamicQuotes('knowledge', []).length, 9);
  assert.equal(filterIslamicQuotes('patience', []).length, 8);
  assert.equal(filterIslamicQuotes('duas', []).length, 3);
  assert.deepEqual(
    filterIslamicQuotes('favorites', ['iq-01', 'iq-20']).map((q) => q.id),
    ['iq-01', 'iq-20']
  );
});

test('Grade Simulator calculates exact weighted BAC average & Smart Impact Advisor', () => {
  const summary = computeSimulatorSummary(
    {
      autoSync: false,
      includeSports: true,
      sportsGrade: 20,
      manualGrades: {
        snv: 18,
        physics: 17,
        math: 17,
        arabic: 16,
        philosophy: 15,
        french: 16,
        english: 17,
        'hist-geo': 16,
        islamic: 18,
      },
    },
    [],
    17.5
  );
  assert.equal(summary.totalCoeff, 30);
  assert.equal(summary.average, 17);
  assert.equal(summary.gapToTarget, 0.5);
  assert.equal(summary.bestSubject.id, 'snv');
  assert.equal(summary.bestGainPerPoint, 0.2);
});

test('SM-2 4-rating scheduler and academic Study Hub ranks behave accurately', () => {
  const now = new Date('2027-01-10T08:00:00.000Z');
  const fresh = { easeFactor: 2.5, intervalDays: 0, repetitions: 0 };
  const rAgain = scheduleSm2(fresh, 0, now);
  assert.equal(rAgain.intervalDays, 0);
  assert.equal(rAgain.repetitions, 0);
  const rGood1 = scheduleSm2(fresh, 4, now);
  const rGood2 = scheduleSm2(rGood1, 4, now);
  assert.equal(rGood1.intervalDays, 1);
  assert.equal(rGood2.intervalDays, 6);
  assert.equal(formatIntervalAr(6), '6 أيام');
  assert.equal(previewSm2(fresh, now)[5], '4 أيام');

  assert.equal(getStudyRank(300).label, 'باحث صاعد');
  assert.equal(getStudyRank(1240).label, 'متفوق مثابر');
  assert.equal(getStudyRank(2100).label, 'نخبة البكالوريا');
  assert.equal(getDaysUntilBac('2027-06-13', new Date(2027, 5, 10)), 3);
});

test('Official 2026/2027 3AS curriculum covers all 9 subjects, full units, and migrates safely', () => {
  const subjectsPresent = new Set(CURRICULUM_2027.map((l) => l.subjectId));
  assert.equal(subjectsPresent.size, 9);
  const islamicLessons = CURRICULUM_2027.filter((l) => l.subjectId === 'islamic');
  const islamicUnits = new Set(islamicLessons.map((l) => l.unit));
  assert.equal(islamicUnits.size, 3);
  assert.equal(islamicLessons.length, 18);
  assert.equal(CURRICULUM_2027.filter((l) => l.subjectId === 'snv').length, 25);
  assert.equal(CURRICULUM_2027.filter((l) => l.subjectId === 'physics').length, 16);
  assert.equal(CURRICULUM_2027.filter((l) => l.subjectId === 'math').length, 18);

  const merged = mergeMissingCurriculumLessons(
    [
      lesson({
        id: 'snv-1',
        subjectId: 'snv',
        stages: { lessonDone: true, rulesWritten: true, exercisesDone: true },
        notes: 'ملاحظتي المحفوظة',
      }),
      // Different ID but same normalized Arabic title must not duplicate
      lesson({
        id: 'custom-dup-1',
        subjectId: 'snv',
        title: 'كمون الراحة',
        stages: { lessonDone: true, rulesWritten: false, exercisesDone: false },
      }),
    ],
    '2026-12-26T12:00:00Z'
  );
  assert.equal(merged.length, CURRICULUM_2027.length);
  assert.equal(merged.find((l) => l.id === 'snv-1')?.stages.exercisesDone, true);
  assert.equal(merged.find((l) => l.id === 'snv-1')?.notes, 'ملاحظتي المحفوظة');
  assert.equal(merged.find((l) => l.id === 'custom-dup-1')?.stages.lessonDone, true);
  assert.equal(merged.some((l) => l.id === 'snv-17'), false);
});

test('Audited 3AS SmartReminders normalize subjects, prioritize unit rules then tagged notes, and rotate cleanly', () => {
  // Subject normalization aligns app IDs ('snv', 'hist-geo') with dataset keys
  assert.equal(toSubjectKey('snv'), 'sciences');
  assert.equal(toSubjectKey('hist-geo'), 'histgeo');
  assert.equal(toSubjectKey('physics'), 'physics');
  assert.ok(STUDY_REMINDERS_3AS.length >= 60);

  // Every curriculum lesson in SNV, Physics, Math, Arabic, Philosophy, Islamic, HistGeo, French, English has matching subject reminders
  for (const subj of SUBJECTS) {
    const key = toSubjectKey(subj.id);
    assert.ok(key, `Missing SubjectKey for ${subj.id}`);
    const list = getContextualReminders({ subjectId: key });
    assert.ok(list.length > 0, `No reminders for ${subj.id}`);
  }

  // Unit-matched rule ranks #1, personal tagged note ('فخ في الباك') ranks right after unit-matched rules
  const physicsResults = getContextualReminders({
    subjectId: 'physics',
    unitTitle: 'الوحدة 3: الظواهر الكهربائية (RC/RL)',
    lessonTitle: 'ثنائي القطب RC: المعادلات التفاضلية والطاقة المخزنة',
    userTaggedNotes: [
      { id: 'phys-3', text: 'تذكّر شحن المكثفة عند 5τ يبلغ 99%.', tag: 'فخ في الباك' },
    ],
  });
  assert.equal(physicsResults[0].id, 'ph-u3-1');
  assert.ok(physicsResults[0].formula);
  const noteIdx = physicsResults.findIndex((r) => r.id === 'note-phys-3');
  const methIdx = physicsResults.findIndex((r) => r.id === 'ph-meth');
  assert.ok(noteIdx > 0 && noteIdx < methIdx, 'Tagged personal note should sit right after unit-matched rules');

  // Recent ID penalty pushes the just-shown item down so rotation avoids immediate repeats
  const rotated = getContextualReminders({
    subjectId: 'physics',
    unitTitle: 'الوحدة 3: الظواهر الكهربائية (RC/RL)',
    lessonTitle: 'ثنائي القطب RC: المعادلات التفاضلية والطاقة المخزنة',
    recentIds: [physicsResults[0].id],
  });
  assert.notEqual(rotated[0].id, physicsResults[0].id);

  // Legacy reminder settings & bookmarked reminder schema migrate cleanly
  const migratedSettings = normalizeReminderSettings(
    { enabled: true, categories: ['rule', 'trap', 'method', 'recall'], manualOnly: false, hideDuringFocus: false },
    { enabled: true, categories: ['rule', 'exam-trap', 'methodology', 'study-tip'], manualOnly: false, hideDuringFocus: false }
  );
  assert.deepEqual(migratedSettings.categories, ['rule', 'exam-trap', 'methodology', 'study-tip']);

  const migratedBookmarks = normalizeBookmarkedReminders([
    { id: 'old-1', subjectId: 'snv', category: 'trap', text: 'ملاحظة قديمة' },
  ]);
  assert.equal(migratedBookmarks.length, 1);
  assert.equal(migratedBookmarks[0].subjectId, 'sciences');
  assert.equal(migratedBookmarks[0].category, 'exam-trap');
  assert.equal(migratedBookmarks[0].textAr, 'ملاحظة قديمة');
});

test('Recommendation engine scores transparently, explains with real numbers, and adapts by mode', () => {
  const now = new Date('2027-02-15T10:00:00.000Z');
  const lessons = [
    lesson({
      id: 'snv-1',
      subjectId: 'snv',
      unit: 'الوحدة 1: تركيب البروتين',
      title: 'الاستنساخ',
      stages: { lessonDone: true, rulesWritten: false, exercisesDone: false },
      weakSpot: true,
    }),
    lesson({
      id: 'math-1',
      subjectId: 'math',
      unit: 'الوحدة 1: الدوال',
      title: 'الاستمرارية',
      stages: { lessonDone: true, rulesWritten: true, exercisesDone: true },
    }),
  ];
  const mistakes = [
    {
      id: 'm-1',
      subjectId: 'snv',
      unitId: 'الوحدة 1: تركيب البروتين',
      lessonId: 'snv-1',
      sourceRef: 'باك 2024',
      questionRef: 'دور ARN بوليميراز',
      wrongAnswer: 'ترجمة',
      correctReasoning: 'استنساخ',
      errorType: 'understanding' as const,
      createdAt: now.toISOString(),
      note: '',
      isCorrected: false,
      repeatCount: 2,
    },
  ];
  const rec = computeStudyRecommendation({
    lessons,
    flashcards: [],
    mistakes,
    sessionHistory: [],
    focusSessions: [],
    mode: 'balanced',
    now,
  });
  assert.ok(rec.topPick);
  assert.equal(rec.topPick?.subject.id, 'snv');
  assert.equal(rec.hasSufficientHistory, true);
  assert.ok(rec.explanationAr.includes('خطأ'));

  const quick = computeStudyRecommendation({
    lessons,
    flashcards: [],
    mistakes,
    sessionHistory: [],
    focusSessions: [],
    mode: 'quick-25',
    now,
  });
  assert.equal(quick.topPick?.suggestedMinutes, 25);

  const review = computeStudyRecommendation({
    lessons,
    flashcards: [],
    mistakes,
    sessionHistory: [],
    focusSessions: [],
    mode: 'review-only',
    now,
  });
  assert.equal(review.topPick?.suggestedActivity, 'review');

  // Sparse history produces honest fallback without fake claims
  const emptyRec = computeStudyRecommendation({
    lessons: [],
    flashcards: [],
    mistakes: [],
    sessionHistory: [],
    focusSessions: [],
    now,
  });
  assert.equal(emptyRec.hasSufficientHistory, false);
  assert.ok(emptyRec.explanationAr.includes('لا توجد بيانات'));
});

test('Analytics accurately computes mistake summary, BAC retry deltas, and real weekly sessions', () => {
  const mSum = computeMistakeSummary([
    {
      id: 'm1',
      subjectId: 'physics',
      unitId: 'RC',
      lessonId: 'p1',
      sourceRef: '',
      questionRef: 'ثابت الزمن',
      wrongAnswer: '',
      correctReasoning: '',
      errorType: 'forgotten-rule',
      createdAt: '2027-02-10T10:00:00Z',
      note: '',
      isCorrected: false,
      repeatCount: 3,
    },
    {
      id: 'm2',
      subjectId: 'snv',
      unitId: 'U1',
      lessonId: 's1',
      sourceRef: '',
      questionRef: '',
      wrongAnswer: '',
      correctReasoning: '',
      errorType: 'calculation',
      createdAt: '2027-02-11T10:00:00Z',
      note: '',
      isCorrected: true,
      repeatCount: 1,
    },
  ]);
  assert.equal(mSum.total, 2);
  assert.equal(mSum.unresolved, 1);
  assert.equal(mSum.corrected, 1);
  assert.equal(mSum.repeated, 1);
  assert.equal(mSum.mostFrequentErrorType?.errorType, 'forgotten-rule');

  const bac = computeBacPaperStats([
    {
      id: 'bp-1',
      subjectId: 'math',
      year: 2024,
      topicNumber: 1,
      attemptedAt: '2027-02-01T10:00:00Z',
      score: 13.5,
      durationMinutes: 210,
      difficulty: 'hard',
      unitIds: [],
      isCorrected: true,
      linkedMistakeIds: [],
      notes: '',
    },
    {
      id: 'bp-2',
      subjectId: 'math',
      year: 2024,
      topicNumber: 1,
      attemptedAt: '2027-02-12T10:00:00Z',
      score: 17.25,
      durationMinutes: 185,
      difficulty: 'hard',
      unitIds: [],
      isCorrected: true,
      linkedMistakeIds: [],
      notes: '',
    },
  ]);
  assert.equal(bac.totalAttempts, 2);
  assert.equal(bac.bestScore, 17.25);
  assert.equal(bac.retriedGroups.length, 1);
  assert.equal(bac.retriedGroups[0].delta, 3.75);
  assert.equal(bac.comparisonByAttemptId.get('bp-2')?.delta, 3.75);

  const now = new Date('2027-02-15T18:00:00');
  const weeklyEmpty = computeWeeklyAnalytics([], [], now);
  assert.equal(weeklyEmpty.hasAnyData, false);
  assert.equal(weeklyEmpty.prevWeekMinutes, null);

  const weekly = computeWeeklyAnalytics(
    [
      {
        id: 'sr-1',
        startTimestamp: '2027-02-15T09:00:00',
        endTimestamp: '2027-02-15T09:50:00',
        subjectId: 'snv',
        lessonId: 'snv-1',
        objective: 'resume',
        plannedMinutes: 50,
        actualFocusMinutes: 50,
        completionStatus: 'completed',
        masteryBefore: 2,
        masteryAfter: 3,
        notesAddedCount: 1,
        flashcardsReviewedCount: 4,
      },
      {
        id: 'sr-prev',
        startTimestamp: '2027-02-05T09:00:00',
        endTimestamp: '2027-02-05T09:30:00',
        subjectId: 'math',
        objective: 'exercises',
        plannedMinutes: 30,
        actualFocusMinutes: 30,
        completionStatus: 'completed',
        notesAddedCount: 0,
        flashcardsReviewedCount: 0,
      },
    ],
    [],
    now
  );
  assert.equal(weekly.hasAnyData, true);
  assert.equal(weekly.totalMinutes, 50);
  assert.equal(weekly.prevWeekMinutes, 30);
  assert.equal(weekly.weekOverWeekDeltaMinutes, 20);
  assert.equal(weekly.masteredLessonsThisWeek, 1);
  assert.equal(weekly.flashcardsReviewedThisWeek, 4);
  assert.equal(weekly.mostStudiedSubject?.subject.id, 'snv');
});

test('Timestamp-based timer recovers accurately after sleep/pause and excludes paused time', () => {
  const t0 = 1_700_000_000_000;
  let timer = createInitialTimerState('snv', 40);
  timer = startTimerTransition(timer, t0, 1);
  assert.equal(timer.running, true);
  assert.equal(timer.masteryBefore, 1);

  // Simulate 10 minutes passing while tab was sleeping
  const snap10 = computeTimerSnapshot(timer, t0 + 10 * 60_000);
  assert.equal(snap10.secondsLeft, 40 * 60);
  assert.equal(snap10.totalFocusMinutes, 10);

  // Pause and stay paused for 20 minutes (must NOT count toward focus time)
  timer = pauseTimerTransition(timer, t0 + 10 * 60_000);
  const snapWhilePaused = computeTimerSnapshot(timer, t0 + 30 * 60_000);
  assert.equal(snapWhilePaused.totalFocusMinutes, 10);
  assert.equal(snapWhilePaused.secondsLeft, 40 * 60);

  // Extend by +5 minutes while paused
  timer = extendTimerMinutesTransition(timer, 5, t0 + 30 * 60_000);
  assert.equal(timer.secondsLeft, 45 * 60);

  // Resume for 5 more minutes => total active focus must be exactly 15 minutes
  timer = startTimerTransition(timer, t0 + 30 * 60_000);
  const snapAfterResume = computeTimerSnapshot(timer, t0 + 35 * 60_000);
  assert.equal(snapAfterResume.totalFocusMinutes, 15);
  assert.equal(snapAfterResume.secondsLeft, 40 * 60);

  // Simulate running past end time => flags completedCountdown cleanly
  const snapDone = computeTimerSnapshot(timer, t0 + 80 * 60_000);
  assert.equal(snapDone.completedCountdown, true);
  assert.equal(snapDone.secondsLeft, 0);
  assert.equal(snapDone.totalFocusMinutes, 55);
});

test('Schema v7 normalizers and legacy partial backup parsing stay backward-compatible', () => {
  assert.equal(normalizeDeskLayout('ambient'), 'ambient');
  assert.equal(normalizeDeskLayout('tracking'), 'tracking');
  assert.equal(normalizeDeskLayout('invalid'), 'focus');
  assert.equal(normalizeRecommendationMode('quick-25'), 'quick-25');
  assert.equal(normalizeRecommendationMode('review-only'), 'review-only');
  assert.equal(normalizeRecommendationMode('unknown'), 'balanced');

  assert.equal(normalizeMistakes('bad').length, 0);
  assert.equal(normalizeBacPapers([{ id: 'x', subjectId: 'math', year: 2025, score: 25, durationMinutes: 0 }])[0].score, 20);
  assert.equal(normalizeSessionHistory([{ id: 's1', subjectId: 'snv', actualFocusMinutes: 45, plannedMinutes: 50 }]).length, 1);

  const legacyBackup = JSON.stringify({
    app: 'BAC_2027_STUDY_HUB',
    version: 5,
    data: {
      lessons: [lesson({ id: 'snv-1' })],
      flashcards: [],
      gradeSim: { manualGrades: { snv: 19 } },
    },
  });
  const parsed = parseBackupJson(legacyBackup);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.deepEqual(parsed.data.mistakes, []);
    assert.deepEqual(parsed.data.bacPapers, []);
    assert.deepEqual(parsed.data.sessionHistory, []);
    assert.equal(parsed.data.gradeSim.manualGrades.snv, 19);
    assert.equal(parsed.data.settings.deskLayout, 'focus');
    assert.equal(parsed.data.settings.disableParticles, false);
  }
});


