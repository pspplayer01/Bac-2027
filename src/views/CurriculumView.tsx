import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Star,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LessonNoteDrawer } from '../components/LessonNoteDrawer';
import { Modal } from '../components/Modal';
import { SlideDrawer } from '../components/SlideDrawer';
import {
  NOTE_TAG_LABELS,
  STAGE_KEYS,
  STAGE_LABELS,
  SUBJECT_BY_ID,
  SUBJECTS,
  TRIMESTER_LABELS,
} from '../data/subjects';
import type { Flashcard, Lesson, StageKey, ThemeId, Trimester } from '../types';
import { computeSubjectStats, getLessonStageCount, getLessonStatus, getUnitGroupKey } from '../utils/metrics';

export interface LessonFocusTarget {
  lessonId: string;
  subjectId: string;
  trimester: Trimester;
  unit: string;
  nonce: number;
}

interface CurriculumViewProps {
  theme: ThemeId;
  lessons: Lesson[];
  flashcards: Flashcard[];
  selectedSubjectId: string;
  initialWeakOnly: boolean;
  focusTarget: LessonFocusTarget | null;
  onClearFocusTarget: () => void;
  onSelectSubject: (id: string) => void;
  onToggleStage: (lessonId: string, stage: StageKey) => void;
  onUpdateLesson: (lessonId: string, patch: Partial<Lesson>) => void;
  onAddLesson: (input: { subjectId: string; trimester: Trimester; unit: string; title: string; notes: string }) => void;
  onDeleteLesson: (lessonId: string) => void;
  onPinToToday: (lesson: Lesson) => void;
  onOpenFlashcardsFor: (subjectId: string, unit: string) => void;
  onIncompleteNudge: (subjectId: string) => void;
}

export function CurriculumView({
  theme,
  lessons,
  flashcards,
  selectedSubjectId,
  initialWeakOnly,
  focusTarget,
  onClearFocusTarget,
  onSelectSubject,
  onToggleStage,
  onUpdateLesson,
  onAddLesson,
  onDeleteLesson,
  onPinToToday,
  onOpenFlashcardsFor,
  onIncompleteNudge,
}: CurriculumViewProps) {
  const [search, setSearch] = useState('');
  const [trimesterFilter, setTrimesterFilter] = useState<'all' | Trimester>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'not-started' | 'reviewing' | 'mastered'>('all');
  const [weakOnly, setWeakOnly] = useState(initialWeakOnly);
  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({});
  const [drawerLessonId, setDrawerLessonId] = useState<string | null>(null);
  const [noteLessonId, setNoteLessonId] = useState<string | null>(null);
  const [newMistakeText, setNewMistakeText] = useState('');
  const [highlightedLessonId, setHighlightedLessonId] = useState<string | null>(null);

  // Tracks a lesson the user touched that is currently 1/3 or 2/3 done so we can nudge cleanly when they move on
  const pendingIncompleteRef = useRef<{ lessonId: string; subjectId: string } | null>(null);

  // Add Lesson Modal
  const [addOpen, setAddOpen] = useState(false);
  const [addTri, setAddTri] = useState<Trimester>(1);
  const [addUnit, setAddUnit] = useState('');
  const [addTitle, setAddTitle] = useState('');
  const [addNotes, setAddNotes] = useState('');

  const currentSubject = SUBJECT_BY_ID.get(selectedSubjectId) ?? SUBJECTS[0];
  const stats = useMemo(
    () => computeSubjectStats(currentSubject, lessons),
    [currentSubject, lessons]
  );

  // Handle jump-to-lesson from Progress & Notification Center or Notes Vault
  useEffect(() => {
    if (!focusTarget) return;
    setWeakOnly(false);
    setSearch('');
    setTrimesterFilter('all');
    setStatusFilter('all');
    const unitLabel = `${TRIMESTER_LABELS[focusTarget.trimester]} — ${focusTarget.unit}`;
    setCollapsedUnits((prev) => ({ ...prev, [unitLabel]: false }));
    setHighlightedLessonId(focusTarget.lessonId);

    const scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(`lesson-row-${focusTarget.lessonId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    const clearTimer = window.setTimeout(() => {
      setHighlightedLessonId(null);
      onClearFocusTarget();
    }, 2800);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [focusTarget, onClearFocusTarget]);

  const flushPendingNudge = (nextLessonId?: string) => {
    const pending = pendingIncompleteRef.current;
    if (!pending) return;
    if (nextLessonId && pending.lessonId === nextLessonId) return;
    const latest = lessons.find((l) => l.id === pending.lessonId);
    if (latest) {
      const count = getLessonStageCount(latest);
      if (count === 1 || count === 2) {
        onIncompleteNudge(latest.subjectId);
      }
    }
    pendingIncompleteRef.current = null;
  };

  // Flush nudge on unmount (e.g., switching to another tab)
  const lessonsRef = useRef(lessons);
  lessonsRef.current = lessons;
  const nudgeRef = useRef(onIncompleteNudge);
  nudgeRef.current = onIncompleteNudge;
  useEffect(() => {
    return () => {
      const pending = pendingIncompleteRef.current;
      if (!pending) return;
      const latest = lessonsRef.current.find((l) => l.id === pending.lessonId);
      if (latest) {
        const count = getLessonStageCount(latest);
        if (count === 1 || count === 2) {
          nudgeRef.current(latest.subjectId);
        }
      }
      pendingIncompleteRef.current = null;
    };
  }, []);

  const subjectLessons = useMemo(
    () => (weakOnly ? lessons.filter((l) => l.weakSpot) : lessons.filter((l) => l.subjectId === currentSubject.id)),
    [lessons, weakOnly, currentSubject.id]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjectLessons.filter((l) => {
      if (trimesterFilter !== 'all' && l.trimester !== trimesterFilter) return false;
      if (statusFilter !== 'all' && getLessonStatus(l) !== statusFilter) return false;
      if (q) {
        return (
          l.title.toLowerCase().includes(q) ||
          l.unit.toLowerCase().includes(q) ||
          l.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [subjectLessons, search, trimesterFilter, statusFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, { items: Lesson[]; unitKey: string }>();
    for (const l of filtered) {
      const subjLabel = weakOnly ? `${SUBJECT_BY_ID.get(l.subjectId)?.shortNameAr ?? ''} · ` : '';
      const key = `${subjLabel}${TRIMESTER_LABELS[l.trimester]} — ${l.unit}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(l);
      } else {
        map.set(key, { items: [l], unitKey: getUnitGroupKey(l.subjectId, l.trimester, l.unit) });
      }
    }
    return Array.from(map.entries());
  }, [filtered, weakOnly]);

  const drawerLesson = useMemo(
    () => lessons.find((l) => l.id === drawerLessonId) ?? null,
    [lessons, drawerLessonId]
  );
  const noteLesson = useMemo(
    () => lessons.find((l) => l.id === noteLessonId) ?? null,
    [lessons, noteLessonId]
  );
  const linkedCardsCount = useMemo(() => {
    if (!drawerLesson) return 0;
    return flashcards.filter(
      (c) =>
        c.subjectId === drawerLesson.subjectId &&
        (c.lessonId === drawerLesson.id || c.unit === drawerLesson.unit)
    ).length;
  }, [drawerLesson, flashcards]);

  const existingUnits = useMemo(
    () => Array.from(new Set(lessons.filter((l) => l.subjectId === currentSubject.id).map((l) => l.unit))),
    [lessons, currentSubject.id]
  );

  const handleStageClick = (lesson: Lesson, stage: StageKey) => {
    flushPendingNudge(lesson.id);
    const nextStages = { ...lesson.stages, [stage]: !lesson.stages[stage] };
    const nextCount = STAGE_KEYS.reduce((acc, k) => acc + (nextStages[k] ? 1 : 0), 0);
    onToggleStage(lesson.id, stage);
    if (nextCount === 1 || nextCount === 2) {
      pendingIncompleteRef.current = { lessonId: lesson.id, subjectId: lesson.subjectId };
    } else {
      pendingIncompleteRef.current = null;
    }
  };

  const handleCreateLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addTitle.trim()) return;
    onAddLesson({
      subjectId: currentSubject.id,
      trimester: addTri,
      unit: addUnit.trim() || 'وحدة عامة',
      title: addTitle.trim(),
      notes: addNotes.trim(),
    });
    setAddOpen(false);
    setAddTitle('');
    setAddNotes('');
  };

  const handleAddMistake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerLesson || !newMistakeText.trim()) return;
    onUpdateLesson(drawerLesson.id, {
      mistakes: [...drawerLesson.mistakes, newMistakeText.trim()],
    });
    setNewMistakeText('');
  };

  return (
    <div className="space-y-5 view-spring">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            {weakOnly ? 'نقاط الضعف ذات الأولوية' : currentSubject.nameAr}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5 tabular-nums">
            {weakOnly
              ? `${filtered.length} درساً موسوم كنقطة ضعف عبر جميع المواد`
              : `معامل ${currentSubject.coefficient} · الإتقان الموزون ${stats.percent}% · ${stats.masteredLessons} / ${stats.totalLessons} مكتمل (3/3)`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAddUnit(existingUnits[0] ?? '');
            setAddOpen(true);
          }}
          className="h-11 px-5 med-pill bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة درس</span>
        </button>
      </div>

      {/* Subject Pill Selector */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            flushPendingNudge();
            setWeakOnly((p) => !p);
          }}
          className={`h-10 px-4 med-pill text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
            weakOnly
              ? 'bg-[var(--coral)] text-white border-transparent'
              : 'bg-[var(--bg-surface)] border-[var(--border-color)] text-[var(--coral)] hover:border-[var(--coral)]'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>نقاط الضعف ({lessons.filter((l) => l.weakSpot).length})</span>
        </button>

        {SUBJECTS.map((s) => {
          const active = !weakOnly && s.id === currentSubject.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                flushPendingNudge();
                setWeakOnly(false);
                onSelectSubject(s.id);
              }}
              className={`h-10 px-4 med-pill text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                  : 'bg-[var(--bg-surface)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {s.shortNameAr} ×{s.coefficient}
            </button>
          );
        })}
      </div>

      {/* Compact Filter Bar + 3-Checkmark Rule Hint */}
      <div className="med-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث في الدروس، الوحدات، أو الملاحظات..."
            className="med-input w-full h-10 pr-10 pl-3.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-[var(--text-muted)] hidden xl:inline ml-1">
            قاعدة الإتقان: 3/3 علامات لكل درس
          </span>
          <select
            aria-label="تصفية حسب الفصل"
            value={String(trimesterFilter)}
            onChange={(e) => {
              flushPendingNudge();
              setTrimesterFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as Trimester));
            }}
            className="med-input h-10 px-3 text-xs font-bold"
          >
            <option value="all">كل الفصول</option>
            <option value="1">الفصل 1</option>
            <option value="2">الفصل 2</option>
            <option value="3">الفصل 3</option>
          </select>

          <select
            aria-label="تصفية حسب الحالة"
            value={statusFilter}
            onChange={(e) => {
              flushPendingNudge();
              setStatusFilter(e.target.value as typeof statusFilter);
            }}
            className="med-input h-10 px-3 text-xs font-bold"
          >
            <option value="all">كل الحالات</option>
            <option value="not-started">لم يبدأ (0/3)</option>
            <option value="reviewing">غير مكتمل (1–2/3)</option>
            <option value="mastered">مكتمل ✓ (3/3)</option>
          </select>
        </div>
      </div>

      {/* Unit Accordions & Strict 3-Checkmark Lesson Rows */}
      {grouped.length === 0 ? (
        <div className="med-card p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد دروس مطابقة للتصفية الحالية.
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([groupLabel, { items }]) => {
            const isCollapsed = Boolean(collapsedUnits[groupLabel]);
            const masteredInUnit = items.filter((i) => getLessonStatus(i) === 'mastered').length;
            const anyActivityInUnit = items.some(
              (i) => getLessonStageCount(i) > 0 || i.notes.trim().length > 0
            );
            const unitStatus =
              items.length > 0 && masteredInUnit === items.length
                ? 'completed'
                : anyActivityInUnit
                ? 'incomplete'
                : 'not-started';

            return (
              <section key={groupLabel} className="med-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    flushPendingNudge();
                    setCollapsedUnits((p) => ({ ...p, [groupLabel]: !p[groupLabel] }));
                  }}
                  className="w-full px-5 py-3.5 bg-[var(--bg-subtle)]/60 flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="text-sm font-extrabold text-[var(--text-primary)]">
                      <bdi>{groupLabel}</bdi>
                    </span>
                    <span
                      className="px-2.5 py-0.5 text-[10px] font-extrabold med-pill whitespace-nowrap"
                      style={{
                        backgroundColor:
                          unitStatus === 'completed'
                            ? 'var(--emerald-soft)'
                            : unitStatus === 'incomplete'
                            ? 'var(--coral-soft)'
                            : 'var(--bg-surface)',
                        color:
                          unitStatus === 'completed'
                            ? 'var(--emerald)'
                            : unitStatus === 'incomplete'
                            ? 'var(--coral)'
                            : 'var(--text-muted)',
                      }}
                    >
                      {unitStatus === 'completed'
                        ? 'مكتملة ✓'
                        : unitStatus === 'incomplete'
                        ? 'وحدة غير مكتملة'
                        : 'لم تبدأ'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] num-theme shrink-0">
                    <span dir="ltr" className="inline-block ltr-isolate">
                      {masteredInUnit}/{items.length}
                    </span>
                    {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </div>
                </button>

                {!isCollapsed && (
                  <ul className="divide-y divide-[var(--border-color)]">
                    {items.map((lesson) => {
                      const stageCount = getLessonStageCount(lesson);
                      const status = getLessonStatus(lesson);
                      const hasNote = lesson.notes.trim().length > 0;
                      const isHighlighted = highlightedLessonId === lesson.id;
                      const notePreview = hasNote
                        ? lesson.notes.trim().slice(0, 90) + (lesson.notes.trim().length > 90 ? '...' : '')
                        : 'إضافة ملاحظة للدرس';

                      return (
                        <li
                          key={lesson.id}
                          id={`lesson-row-${lesson.id}`}
                          onClick={() => flushPendingNudge(lesson.id)}
                          className={`p-4 sm:px-5 flex flex-col gap-3 hover:bg-[var(--bg-subtle)]/25 transition-colors ${
                            isHighlighted ? 'lesson-pulse-highlight' : ''
                          }`}
                        >
                          {/* Top line: Status Dot + Title + Controls */}
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <span
                                className="w-2.5 h-2.5 shrink-0 med-pill"
                                style={{
                                  backgroundColor:
                                    status === 'mastered'
                                      ? 'var(--emerald)'
                                      : status === 'reviewing'
                                      ? 'var(--amber)'
                                      : 'var(--border-strong)',
                                }}
                                aria-hidden="true"
                              />
                              <p className="text-[15px] font-bold text-[var(--text-primary)] leading-snug">
                                <bdi>{lesson.title}</bdi>
                              </p>
                              <span
                                className="text-[10px] font-extrabold px-2 py-0.5 med-pill shrink-0 hidden sm:inline-flex whitespace-nowrap"
                                style={{
                                  backgroundColor:
                                    status === 'mastered'
                                      ? 'var(--emerald-soft)'
                                      : status === 'reviewing'
                                      ? 'var(--amber-soft)'
                                      : 'var(--bg-subtle)',
                                  color:
                                    status === 'mastered'
                                      ? 'var(--emerald)'
                                      : status === 'reviewing'
                                      ? 'var(--amber)'
                                      : 'var(--text-muted)',
                                }}
                              >
                                {status === 'mastered'
                                  ? 'مكتمل ✓'
                                  : status === 'reviewing'
                                  ? `غير مكتمل (${stageCount}/3)`
                                  : 'لم يبدأ'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {/* 1–5 Confidence Stars */}
                              <div className="flex items-center gap-0.5 ml-1" title="درجة الثقة والإتقان (1–5)">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    aria-label={`ثقة ${star} من 5`}
                                    onClick={() => onUpdateLesson(lesson.id, { confidence: star })}
                                    className="p-0.5 cursor-pointer"
                                  >
                                    <Star
                                      className="w-3.5 h-3.5 transition-colors"
                                      fill={star <= lesson.confidence ? 'var(--amber)' : 'none'}
                                      stroke={star <= lesson.confidence ? 'var(--amber)' : 'var(--border-strong)'}
                                    />
                                  </button>
                                ))}
                              </div>

                              {/* Inline Sticky Note Trigger */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  flushPendingNudge(lesson.id);
                                  setNoteLessonId(lesson.id);
                                }}
                                title={notePreview}
                                aria-label={`ملاحظة ${lesson.title}`}
                                className="relative w-8 h-8 med-pill inline-flex items-center justify-center transition-colors cursor-pointer"
                                style={{
                                  backgroundColor: hasNote
                                    ? theme === 'ghibli'
                                      ? 'rgba(217, 155, 56, 0.22)'
                                      : 'var(--amber-soft)'
                                    : 'transparent',
                                  color: hasNote
                                    ? theme === 'ghibli'
                                      ? '#b37b1d'
                                      : 'var(--amber)'
                                    : 'var(--text-muted)',
                                }}
                              >
                                <StickyNote className="w-4 h-4" />
                                {hasNote && (
                                  <span
                                    className="absolute top-1 left-1 w-2 h-2 border border-[var(--bg-surface)]"
                                    style={{
                                      backgroundColor: theme === 'ghibli' ? '#d99b38' : 'var(--amber)',
                                      borderRadius: theme === '8bit' || theme === 'fuji8bit' ? '1px' : '999px',
                                    }}
                                  />
                                )}
                              </button>

                              {/* Weak spot toggle */}
                              <button
                                type="button"
                                onClick={() => onUpdateLesson(lesson.id, { weakSpot: !lesson.weakSpot })}
                                title="وسم كنقطة ضعف"
                                className={`h-8 px-2.5 med-pill text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  lesson.weakSpot
                                    ? 'bg-[var(--coral-soft)] text-[var(--coral)]'
                                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                                }`}
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">نقطة ضعف</span>
                              </button>

                              {/* Pin to Today's Goal */}
                              <button
                                type="button"
                                onClick={() => onPinToToday(lesson)}
                                title="إضافة إلى أهداف اليوم"
                                aria-label="إضافة إلى أهداف اليوم"
                                className="w-8 h-8 med-pill inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>

                              {/* Full Details & Mistakes Drawer */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNewMistakeText('');
                                  setDrawerLessonId(lesson.id);
                                }}
                                title="الأخطاء المتكررة والبطاقات المرتبطة"
                                aria-label={`تفاصيل ${lesson.title}`}
                                className="w-8 h-8 med-pill inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                              >
                                <NotebookPen className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Strict 3-Checkmark Mastery Gate */}
                          <div className="flex flex-wrap items-center gap-2">
                            {STAGE_KEYS.map((key) => {
                              const done = lesson.stages[key];
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  aria-pressed={done}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStageClick(lesson, key);
                                  }}
                                  className={`h-9 px-3.5 med-pill text-xs font-bold border inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                                    done
                                      ? 'border-transparent bg-[var(--emerald-soft)] text-[var(--emerald)]'
                                      : 'border-[var(--border-color)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                                  }`}
                                >
                                  <span
                                    className={`w-4 h-4 inline-flex items-center justify-center border shrink-0 transition-colors ${
                                      done ? 'checkmark-pop border-transparent bg-[var(--emerald)] text-white' : 'border-[var(--border-strong)]'
                                    }`}
                                    style={{ borderRadius: theme === '8bit' || theme === 'fuji8bit' ? '2px' : '999px' }}
                                  >
                                    {done && <Check className="w-3 h-3 stroke-[3]" />}
                                  </span>
                                  <span>{STAGE_LABELS[key]}</span>
                                </button>
                              );
                            })}

                            {/* Subtle Note Tag badges inline if saved */}
                            {(lesson.noteTags ?? []).map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNoteLessonId(lesson.id);
                                }}
                                className="px-2 py-1 text-[10px] font-bold med-pill bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                              >
                                #{NOTE_TAG_LABELS[tag]}
                              </button>
                            ))}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Quick Per-Lesson Notes Drawer */}
      <LessonNoteDrawer
        lesson={noteLesson}
        theme={theme}
        onClose={() => setNoteLessonId(null)}
        onUpdateLesson={onUpdateLesson}
        onOpenFullDetails={(id) => {
          setNewMistakeText('');
          setDrawerLessonId(id);
        }}
      />

      {/* Slide-Over Mistakes & Linked Flashcards Drawer */}
      <SlideDrawer
        open={drawerLesson !== null}
        onClose={() => setDrawerLessonId(null)}
        title={drawerLesson?.title ?? ''}
        subtitle={
          drawerLesson
            ? `${SUBJECT_BY_ID.get(drawerLesson.subjectId)?.nameAr ?? ''} · ${TRIMESTER_LABELS[drawerLesson.trimester]}`
            : ''
        }
      >
        {drawerLesson && (
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onPinToToday(drawerLesson)}
                className="h-10 px-3 med-pill bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Pin className="w-3.5 h-3.5" />
                <span>إرسال لأهداف اليوم</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateLesson(drawerLesson.id, { weakSpot: !drawerLesson.weakSpot });
                }}
                className={`h-10 px-3 med-pill text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  drawerLesson.weakSpot
                    ? 'bg-[var(--coral)] text-white'
                    : 'bg-[var(--coral-soft)] text-[var(--coral)]'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{drawerLesson.weakSpot ? 'نقطة ضعف مفعّلة' : 'وسم كنقطة ضعف'}</span>
              </button>
            </div>

            {/* Personal Notes Shortcut */}
            <button
              type="button"
              onClick={() => {
                const id = drawerLesson.id;
                setDrawerLessonId(null);
                setNoteLessonId(id);
              }}
              className="w-full p-3.5 border border-[var(--border-color)] bg-[var(--bg-canvas)] text-right flex items-center justify-between gap-3 hover:border-[var(--accent)] cursor-pointer"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[var(--text-primary)]">ملاحظات الدرس</p>
                <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                  {drawerLesson.notes.trim() || 'اضغط لفتح محرر الملاحظات السريع مع دعم KaTeX'}
                </p>
              </div>
              <StickyNote className="w-4 h-4 text-[var(--amber)] shrink-0" />
            </button>

            {/* Common Mistakes Log */}
            <div className="space-y-3 pt-3 border-t border-[var(--border-color)]">
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                أخطائي المتكررة ({drawerLesson.mistakes.length})
              </h3>
              {drawerLesson.mistakes.length > 0 && (
                <ul className="space-y-2">
                  {drawerLesson.mistakes.map((m, idx) => (
                    <li
                      key={idx}
                      className="p-3 text-xs font-semibold flex items-start justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--coral-soft)',
                        color: 'var(--text-primary)',
                        borderRadius: 'var(--radius-inner)',
                      }}
                    >
                      <span>{m}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateLesson(drawerLesson.id, {
                            mistakes: drawerLesson.mistakes.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="حذف الخطأ"
                        className="text-[var(--coral)] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <form onSubmit={handleAddMistake} className="flex gap-2">
                <input
                  type="text"
                  value={newMistakeText}
                  onChange={(e) => setNewMistakeText(e.target.value)}
                  placeholder="سجّل خطأً وقعت فيه..."
                  className="med-input flex-1 h-9 px-3 text-xs"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold cursor-pointer"
                >
                  حفظ
                </button>
              </form>
            </div>

            {/* Linked Flashcards */}
            <button
              type="button"
              onClick={() => {
                setDrawerLessonId(null);
                onOpenFlashcardsFor(drawerLesson.subjectId, drawerLesson.unit);
              }}
              className="w-full h-11 px-4 med-pill bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              <span>مراجعة البطاقات المرتبطة ({linkedCardsCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onDeleteLesson(drawerLesson.id);
                setDrawerLessonId(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--rose)] cursor-pointer pt-2"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف الدرس من القائمة</span>
            </button>
          </div>
        )}
      </SlideDrawer>

      {/* Add Lesson Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`إضافة درس — ${currentSubject.shortNameAr}`}>
        <form onSubmit={handleCreateLesson} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-secondary)]">الفصل</span>
              <select
                value={addTri}
                onChange={(e) => setAddTri(Number(e.target.value) as Trimester)}
                className="med-input w-full h-10 px-3 text-sm"
              >
                <option value={1}>الفصل 1</option>
                <option value={2}>الفصل 2</option>
                <option value={3}>الفصل 3</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-secondary)]">الوحدة</span>
              <input
                list="med-unit-list"
                type="text"
                value={addUnit}
                onChange={(e) => setAddUnit(e.target.value)}
                required
                className="med-input w-full h-10 px-3 text-sm"
              />
              <datalist id="med-unit-list">
                {existingUnits.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </label>
          </div>
          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[var(--text-secondary)]">عنوان الدرس</span>
            <input
              type="text"
              value={addTitle}
              onChange={(e) => setAddTitle(e.target.value)}
              required
              autoFocus
              className="med-input w-full h-10 px-3 text-sm"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[var(--text-secondary)]">ملاحظات</span>
            <textarea
              rows={3}
              value={addNotes}
              onChange={(e) => setAddNotes(e.target.value)}
              className="med-input w-full p-3 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="h-10 px-4 med-pill border border-[var(--border-color)] text-sm font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-10 px-5 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-bold cursor-pointer"
            >
              حفظ الدرس
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
