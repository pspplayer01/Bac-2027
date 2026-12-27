import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Lightbulb,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  fromSubjectKey,
  getContextualReminders,
  REMINDER_CATEGORY_LABELS,
  toSubjectKey,
  type ReminderContext,
} from '../data/studyReminders';
import { NOTE_TAG_LABELS, SUBJECT_BY_ID } from '../data/subjects';
import type {
  Lesson,
  MistakeEntry,
  ReminderCategory,
  ReminderSettings,
  SessionActivity,
  StudyReminder,
  StudySession,
} from '../types';
import { MISTAKE_ERROR_LABELS } from '../utils/analytics';
import { getLessonCompletedCount } from '../utils/metrics';
import { Formula, MathText } from './MathText';

interface SmartReminderBarProps {
  lessons: Lesson[];
  mistakes?: MistakeEntry[];
  session: StudySession | null;
  settings: ReminderSettings;
  bookmarkedReminders: StudyReminder[];
  timerRunning: boolean;
  onToggleBookmark: (reminder: StudyReminder) => void;
  onAddCustomReminder?: (reminder: StudyReminder) => void;
  onHideTemporarily?: () => void;
  compact?: boolean;
}

type FilterChip = 'all' | 'rule' | 'exam-trap' | 'recall' | 'methodology' | 'notes';

const FILTER_OPTIONS: Array<{ id: FilterChip; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'rule', label: 'قانون مهم' },
  { id: 'exam-trap', label: 'فخ في الباك' },
  { id: 'recall', label: 'سؤال سريع' },
  { id: 'methodology', label: 'منهجية' },
  { id: 'notes', label: 'من ملاحظاتك' },
];

function mapSessionActivity(activity?: SessionActivity): ReminderContext['activity'] {
  if (!activity) return undefined;
  if (activity === 'new-lesson') return 'learn';
  if (activity === 'resume') return 'continue';
  return activity;
}

export function SmartReminderBar({
  lessons,
  mistakes = [],
  session,
  settings,
  bookmarkedReminders,
  timerRunning,
  onToggleBookmark,
  onAddCustomReminder,
  compact = false,
}: SmartReminderBarProps) {
  const [hidden, setHidden] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [filter, setFilter] = useState<FilterChip>('all');
  const [showFilterRow, setShowFilterRow] = useState(false);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customFormula, setCustomFormula] = useState('');
  const [customAnswer, setCustomAnswer] = useState('');
  const [customCategory, setCustomCategory] = useState<ReminderCategory>('rule');

  const [currentId, setCurrentId] = useState<string | undefined>(undefined);
  const [snoozedIds, setSnoozedIds] = useState<string[]>([]);
  const [hovered, setHovered] = useState(false);
  const interactionPauseUntilRef = useRef<number>(0);

  const activeLesson = useMemo(() => {
    if (session?.lessonId) return lessons.find((l) => l.id === session.lessonId);
    return undefined;
  }, [lessons, session?.lessonId]);

  const subjectKey = useMemo(
    () => toSubjectKey(activeLesson?.subjectId ?? session?.subjectId),
    [activeLesson?.subjectId, session?.subjectId]
  );

  // Merge custom reminders bound to active lesson or subject
  const customReminders = useMemo(
    () =>
      bookmarkedReminders.filter(
        (r) =>
          r.isCustom &&
          (!r.lessonId || !activeLesson || r.lessonId === activeLesson.id)
      ),
    [bookmarkedReminders, activeLesson]
  );

  // Auto-include unresolved/repeated mistakes for active lesson/subject
  const mistakeReminders = useMemo<StudyReminder[]>(() => {
    const out: StudyReminder[] = [];
    const targetSubjectId = activeLesson?.subjectId ?? session?.subjectId;
    const pool = mistakes.filter((m) => {
      if (m.isCorrected && m.repeatCount < 2) return false;
      if (activeLesson && m.lessonId === activeLesson.id) return true;
      if (targetSubjectId && m.subjectId === targetSubjectId) return true;
      return false;
    });
    pool.sort((a, b) => {
      const aExact = activeLesson && a.lessonId === activeLesson.id ? 1 : 0;
      const bExact = activeLesson && b.lessonId === activeLesson.id ? 1 : 0;
      if (bExact !== aExact) return bExact - aExact;
      return b.repeatCount - a.repeatCount;
    });
    for (const m of pool.slice(0, 6)) {
      const label = MISTAKE_ERROR_LABELS[m.errorType];
      const repeatBadge = m.repeatCount > 1 ? ` (تكرر ×${m.repeatCount})` : '';
      out.push({
        id: `mistake-rem-${m.id}`,
        subjectId: toSubjectKey(m.subjectId) ?? undefined,
        category: 'exam-trap',
        textAr: `تذكير من أخطائك [${label}]${repeatBadge}: ${m.questionRef || m.wrongAnswer || m.note}`,
        answerAr: m.correctReasoning || undefined,
        priority: activeLesson && m.lessonId === activeLesson.id ? 98 : 88,
        sourceType: 'personal-note',
        verified: true,
        lessonId: m.lessonId || undefined,
        sourceMistakeId: m.id,
      });
    }
    return out;
  }, [mistakes, activeLesson, session?.subjectId]);

  // Merge user-saved lesson notes tagged 'قانون مهم' or 'فخ في الباك'
  const userTaggedNotes = useMemo(() => {
    const out: Array<{ id: string; text: string; tag: string }> = [];
    const targetLessons = activeLesson
      ? [activeLesson]
      : subjectKey
      ? lessons.filter((l) => toSubjectKey(l.subjectId) === subjectKey)
      : [];

    for (const lesson of targetLessons) {
      const text = lesson.notes.replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const tags = lesson.noteTags ?? [];
      const hasTrap = tags.includes('bac-trap');
      const hasRule = tags.includes('key-rule');
      if (!hasTrap && !hasRule) continue;
      const snippet = text.length > 150 ? `${text.slice(0, 150)}…` : text;
      out.push({
        id: lesson.id,
        text: snippet,
        tag: hasTrap ? NOTE_TAG_LABELS['bac-trap'] : NOTE_TAG_LABELS['key-rule'],
      });
    }
    return out;
  }, [activeLesson, lessons, subjectKey]);

  const unitTitle = activeLesson?.unit ?? session?.unitId;
  const lessonTitle = activeLesson?.title;
  const masteryCount = activeLesson ? getLessonCompletedCount(activeLesson) : undefined;
  const mappedActivity = mapSessionActivity(session?.activity);

  const sessionKey = `${subjectKey ?? 'none'}-${activeLesson?.id ?? 'none'}-${mappedActivity ?? 'none'}-${masteryCount ?? 'x'}`;

  const rawCandidates = useMemo<StudyReminder[]>(() => {
    const base = getContextualReminders({
      subjectId: subjectKey,
      unitTitle,
      lessonTitle,
      activity: mappedActivity,
      masteryCount,
      userTaggedNotes,
      customReminders,
      allowedCategories: settings.categories,
    });
    // Place exact-lesson mistake reminders right after top priority rule/note
    if (mistakeReminders.length === 0) return base;
    const merged: StudyReminder[] = [...base];
    const insertAt = Math.min(1, merged.length);
    const seen = new Set(merged.map((m) => m.id));
    const uniqueMistakes = mistakeReminders.filter((m) => !seen.has(m.id));
    merged.splice(insertAt, 0, ...uniqueMistakes);
    return merged;
  }, [
    subjectKey,
    unitTitle,
    lessonTitle,
    mappedActivity,
    masteryCount,
    userTaggedNotes,
    customReminders,
    settings.categories,
    mistakeReminders,
  ]);

  const candidates = useMemo(() => {
    const filtered = rawCandidates.filter((r) => {
      if (filter === 'all') return true;
      if (filter === 'rule') return r.category === 'rule';
      if (filter === 'exam-trap') return r.category === 'exam-trap';
      if (filter === 'methodology') return r.category === 'methodology';
      if (filter === 'recall') return Boolean(r.answerAr) || r.category === 'study-tip';
      if (filter === 'notes') return r.sourceType === 'personal-note' || Boolean(r.isCustom);
      return true;
    });
    const list = filtered.length > 0 ? filtered : rawCandidates;
    // Push snoozed items to the back of the queue
    if (snoozedIds.length === 0) return list;
    const active = list.filter((item) => !snoozedIds.includes(item.id));
    const snoozed = list.filter((item) => snoozedIds.includes(item.id));
    return [...active, ...snoozed];
  }, [rawCandidates, filter, snoozedIds]);

  useEffect(() => {
    if (candidates.length === 0) return;
    setCurrentId((prev) => {
      if (prev && candidates.some((c) => c.id === prev) && settings.manualOnly) return prev;
      return candidates[0].id;
    });
    setShowAnswer(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey, filter]);

  const current: StudyReminder | undefined = useMemo(() => {
    if (candidates.length === 0) return undefined;
    return candidates.find((c) => c.id === currentId) ?? candidates[0];
  }, [candidates, currentId]);

  const advanceReminder = (snoozeCurrent = false) => {
    if (candidates.length <= 1 || !current) return;
    interactionPauseUntilRef.current = Date.now() + 30_000;
    const nextSnoozed = snoozeCurrent
      ? [current.id, ...snoozedIds.filter((id) => id !== current.id)].slice(0, 8)
      : snoozedIds;
    if (snoozeCurrent) setSnoozedIds(nextSnoozed);

    const idx = candidates.findIndex((c) => c.id === current.id);
    const next = candidates[(idx + 1) % candidates.length];
    if (next) {
      setCurrentId(next.id);
      setShowAnswer(false);
    }
  };

  // Optional gentle auto-rotation (pauses on hover, typing, focus timer, or manualOnly)
  useEffect(() => {
    if (settings.manualOnly || timerRunning || hovered || addingCustom || showFilterRow || showAnswer) return;
    if (candidates.length <= 1) return;
    const id = window.setInterval(() => {
      if (Date.now() < interactionPauseUntilRef.current) return;
      setCurrentId((prev) => {
        const idx = candidates.findIndex((c) => c.id === prev);
        return candidates[(idx + 1) % candidates.length]?.id;
      });
    }, 28_000);
    return () => window.clearInterval(id);
  }, [settings.manualOnly, timerRunning, hovered, addingCustom, showFilterRow, showAnswer, candidates]);

  const handleCopy = async () => {
    if (!current) return;
    const payload = current.formula ? `${current.textAr}\n${current.formula}` : current.textAr;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure in restricted iframes
    }
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddCustomReminder || !customText.trim()) return;
    const reminder: StudyReminder = {
      id: `custom-rem-${Date.now()}`,
      subjectId: subjectKey ?? 'sciences',
      category: customCategory,
      textAr: customText.trim(),
      formula: customFormula.trim() || undefined,
      answerAr: customAnswer.trim() || undefined,
      priority: 100,
      sourceType: 'personal-note',
      verified: true,
      isCustom: true,
      lessonId: activeLesson?.id,
      createdAt: new Date().toISOString(),
    };
    onAddCustomReminder(reminder);
    setCurrentId(reminder.id);
    setCustomText('');
    setCustomFormula('');
    setCustomAnswer('');
    setAddingCustom(false);
    setShowAnswer(false);
  };

  if (!settings.enabled || !current) return null;
  if (settings.hideDuringFocus && timerRunning) return null;

  if (hidden) {
    return (
      <div className="flex justify-center px-4">
        <button
          type="button"
          onClick={() => setHidden(false)}
          className="min-h-[34px] px-3 med-pill border border-[var(--border-color)] bg-[var(--bg-surface)] text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-md"
        >
          <Lightbulb className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>إظهار التذكير الذكي</span>
        </button>
      </div>
    );
  }

  const appSubjectId = fromSubjectKey(current.subjectId);
  const subject = appSubjectId ? SUBJECT_BY_ID.get(appSubjectId) : undefined;
  const isSaved = bookmarkedReminders.some((b) => b.id === current.id);
  const badgeText = current.sourceMistakeId
    ? `من أخطائك • ${REMINDER_CATEGORY_LABELS[current.category]}`
    : current.sourceType === 'personal-note'
    ? `ملاحظتك • ${REMINDER_CATEGORY_LABELS[current.category]}`
    : subject
    ? `${subject.shortNameAr} • ${REMINDER_CATEGORY_LABELS[current.category]}`
    : REMINDER_CATEGORY_LABELS[current.category];

  return (
    <div
      role="region"
      aria-label="شريط التذكير الذكي"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`w-full max-w-[1560px] mx-auto px-3 sm:px-5 space-y-1.5 ${compact ? 'py-0' : ''}`}
    >
      {/* Optional Category Filter Strip */}
      {showFilterRow && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`min-h-[30px] px-3 med-pill border text-[11px] font-bold cursor-pointer backdrop-blur-md transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                    : 'bg-[var(--bg-surface)]/90 border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Quick Lesson-Bound Custom Reminder Form */}
      {addingCustom && onAddCustomReminder && (
        <form
          onSubmit={handleSaveCustom}
          className="glass-panel p-3.5 rounded-2xl border border-[var(--border-strong)] space-y-2.5 max-w-[820px] mx-auto"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[var(--text-primary)]">
              إضافة تذكير ذكي مرتبط بالدرس الحالي
            </span>
            <button
              type="button"
              onClick={() => setAddingCustom(false)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="نص القاعدة، الفخ، أو السؤال السريع..."
              className="med-input h-10 px-3 text-xs sm:col-span-2"
            />
            <input
              type="text"
              dir="ltr"
              value={customFormula}
              onChange={(e) => setCustomFormula(e.target.value)}
              placeholder="معادلة KaTeX اختيارية مثل: \tau = R C"
              className="med-input h-10 px-3 text-xs"
            />
            <input
              type="text"
              value={customAnswer}
              onChange={(e) => setCustomAnswer(e.target.value)}
              placeholder="الإجابة المخفية (اختياري للسؤال السريع)"
              className="med-input h-10 px-3 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['rule', 'exam-trap', 'methodology', 'study-tip'] as ReminderCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCustomCategory(cat)}
                  className={`min-h-[30px] px-2.5 med-pill border text-[11px] font-bold cursor-pointer ${
                    customCategory === cat
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {REMINDER_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="btn-glow-coral min-h-[36px] px-4 med-pill text-xs font-extrabold cursor-pointer"
            >
              حفظ التذكير
            </button>
          </div>
        </form>
      )}

      {/* Main Slim Pill */}
      <div
        className="glass-panel hud-glow-edge min-h-[50px] px-4 py-2 flex flex-wrap md:flex-nowrap items-center justify-between gap-3"
        style={{ borderRadius: 'var(--radius-pill)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-x-auto no-scrollbar">
          <span
            className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)' }}
          >
            <Lightbulb className="w-3.5 h-3.5 text-[var(--accent)]" />
          </span>
          <div className="text-xs sm:text-[13px] font-bold text-[var(--text-primary)] leading-snug flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <button
              type="button"
              onClick={() => setShowFilterRow((v) => !v)}
              title="تصفية التذكيرات حسب النوع"
              className="text-[var(--accent)] font-extrabold shrink-0 cursor-pointer hover:underline"
            >
              {badgeText}
            </button>
            <span className="text-[var(--text-muted)] shrink-0">—</span>
            <span className="font-semibold text-[var(--text-secondary)]">
              <MathText text={current.textAr} />
            </span>
            {current.formula && (
              <span
                dir="ltr"
                className="ltr-isolate inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-[var(--text-primary)] text-[12px] shrink-0"
              >
                <Formula expression={current.formula} />
              </span>
            )}
            {current.answerAr && showAnswer && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[var(--emerald-soft)] border border-[var(--emerald)]/40 text-[var(--emerald)] text-[11.5px] font-bold">
                <MathText text={current.answerAr} />
              </span>
            )}
          </div>
        </div>

        {/* Compact Labelled Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {current.answerAr && (
            <button
              type="button"
              onClick={() => {
                interactionPauseUntilRef.current = Date.now() + 30_000;
                setShowAnswer((v) => !v);
              }}
              className="min-h-[32px] px-2.5 med-pill bg-[var(--emerald-soft)] border border-[var(--emerald)]/40 text-[11px] font-bold text-[var(--emerald)] inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              <span>{showAnswer ? 'إخفاء الإجابة' : 'إظهار الإجابة'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => advanceReminder(true)}
            title="ذكّرني لاحقًا"
            aria-label="ذكّرني لاحقًا"
            className="min-h-[32px] px-2.5 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] hover:border-[var(--border-strong)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
          >
            <Clock className="w-3 h-3" />
            <span className="hidden lg:inline">لاحقًا</span>
          </button>

          <button
            type="button"
            onClick={() => advanceReminder(false)}
            title="التالي"
            aria-label="التذكير التالي"
            className="min-h-[32px] px-2.5 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] hover:border-[var(--border-strong)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span className="hidden sm:inline">التالي</span>
          </button>

          {onAddCustomReminder && (
            <button
              type="button"
              onClick={() => setAddingCustom((v) => !v)}
              title="إضافة تذكير للدرس"
              aria-label="إضافة تذكير مخصص"
              className="min-h-[32px] px-2.5 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] hover:border-[var(--accent)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span className="hidden xl:inline">تذكير</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleBookmark(current)}
            title={isSaved ? 'إزالة من المحفوظات' : 'حفظ التذكير'}
            aria-label={isSaved ? 'إزالة التذكير من المحفوظات' : 'حفظ التذكير'}
            className={`min-h-[32px] px-2.5 med-pill border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
              isSaved
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--bg-subtle)] border-[var(--border-color)] text-[var(--text-secondary)]'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-3 h-3" /> : <Bookmark className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="نسخ"
            aria-label="نسخ التذكير"
            className="min-h-[32px] px-2.5 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-[var(--emerald)]" /> : <Copy className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={() => setHidden(true)}
            title="إخفاء"
            aria-label="إخفاء شريط التذكير"
            className="min-h-[32px] px-2.5 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer"
          >
            <EyeOff className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
