import {
  AlertTriangle,
  ArrowUpLeft,
  BarChart3,
  Bell,
  BellOff,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Pin,
  RotateCcw,
  Search,
  StickyNote,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { LessonNoteDrawer } from '../components/LessonNoteDrawer';
import { Formula, MathText } from '../components/MathText';
import {
  NOTE_TAG_KEYS,
  NOTE_TAG_LABELS,
  STAGE_KEYS,
  STAGE_LABELS,
  SUBJECT_BY_ID,
  SUBJECTS,
  TRIMESTER_LABELS,
} from '../data/subjects';
import { Bookmark, Plus, Trash2 } from 'lucide-react';
import { fromSubjectKey, REMINDER_CATEGORY_LABELS } from '../data/studyReminders';
import type {
  DailyGoal,
  Lesson,
  NoteTag,
  ReminderCategory,
  StudyReminder,
  StudySessionRecord,
  ThemeId,
} from '../types';
import { computeUnitProgressList, getLessonStatus } from '../utils/metrics';
import { AnalyticsSubTab } from './AnalyticsSubTab';

export type ProgressSubTab = 'alerts' | 'ledger' | 'notes' | 'analytics';

interface ProgressCenterViewProps {
  theme: ThemeId;
  lessons: Lesson[];
  dailyGoals: DailyGoal[];
  sessionHistory?: StudySessionRecord[];
  bookmarkedReminders?: StudyReminder[];
  clearedAlertKeys?: string[];
  initialSubTab?: ProgressSubTab;
  onUpdateLesson: (lessonId: string, patch: Partial<Lesson>) => void;
  onAddCustomReminder?: (text: string, category: ReminderCategory, subjectId?: string) => void;
  onDeleteBookmarkedReminder?: (id: string) => void;
  onClearAllNotifications?: () => void;
  onRestoreAllNotifications?: () => void;
  onToggleAlertCleared?: (unitKey: string) => void;
  onJumpToLesson: (lesson: Lesson) => void;
  onPinToToday: (lesson: Lesson) => void;
}

function formatDateAr(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ar-DZ', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function ProgressCenterView({
  theme,
  lessons,
  dailyGoals,
  sessionHistory = [],
  bookmarkedReminders = [],
  clearedAlertKeys = [],
  initialSubTab = 'alerts',
  onUpdateLesson,
  onAddCustomReminder,
  onDeleteBookmarkedReminder,
  onClearAllNotifications,
  onRestoreAllNotifications,
  onToggleAlertCleared,
  onJumpToLesson,
  onPinToToday,
}: ProgressCenterViewProps) {
  const [subTab, setSubTab] = useState<ProgressSubTab>(initialSubTab);
  const [ledgerSubject, setLedgerSubject] = useState('all');
  const [ledgerStatus, setLedgerStatus] = useState<'all' | 'incomplete' | 'completed' | 'not-started'>('all');

  const [noteSearch, setNoteSearch] = useState('');
  const [noteSubject, setNoteSubject] = useState('all');
  const [noteTag, setNoteTag] = useState<'all' | NoteTag>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [newRemText, setNewRemText] = useState('');
  const [newRemCat, setNewRemCat] = useState<ReminderCategory>('rule');
  const [newRemSubj, setNewRemSubj] = useState<string>('snv');

  const units = useMemo(() => computeUnitProgressList(lessons), [lessons]);
  const unfinishedAlerts = useMemo(() => units.filter((u) => u.status === 'incomplete'), [units]);
  const clearedSet = useMemo(() => new Set(clearedAlertKeys), [clearedAlertKeys]);
  const unreadAlertsCount = useMemo(
    () => unfinishedAlerts.filter((u) => !clearedSet.has(u.key)).length,
    [unfinishedAlerts, clearedSet]
  );
  const completedUnitsCount = useMemo(() => units.filter((u) => u.status === 'completed').length, [units]);
  const masteredLessonsCount = useMemo(
    () => lessons.filter((l) => getLessonStatus(l) === 'mastered').length,
    [lessons]
  );
  const totalCheckmarksDone = useMemo(
    () => units.reduce((acc, u) => acc + u.checkmarksDone, 0),
    [units]
  );
  const totalCheckmarksAll = lessons.length * 3;

  const pinnedLessonIds = useMemo(
    () => new Set(dailyGoals.map((g) => g.lessonId).filter(Boolean) as string[]),
    [dailyGoals]
  );

  const filteredLedger = useMemo(() => {
    return units.filter((u) => {
      if (ledgerSubject !== 'all' && u.subject.id !== ledgerSubject) return false;
      if (ledgerStatus !== 'all' && u.status !== ledgerStatus) return false;
      return true;
    });
  }, [units, ledgerSubject, ledgerStatus]);

  const savedNoteLessons = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    return lessons
      .filter((l) => l.notes.trim().length > 0)
      .filter((l) => {
        if (noteSubject !== 'all' && l.subjectId !== noteSubject) return false;
        if (noteTag !== 'all' && !(l.noteTags ?? []).includes(noteTag)) return false;
        if (q) {
          return (
            l.title.toLowerCase().includes(q) ||
            l.unit.toLowerCase().includes(q) ||
            l.notes.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (b.noteUpdatedAt ?? b.updatedAt).localeCompare(a.noteUpdatedAt ?? a.updatedAt));
  }, [lessons, noteSearch, noteSubject, noteTag]);

  const totalNotesCount = useMemo(
    () => lessons.filter((l) => l.notes.trim().length > 0).length,
    [lessons]
  );

  const editingNoteLesson = useMemo(
    () => lessons.find((l) => l.id === editingNoteId) ?? null,
    [lessons, editingNoteId]
  );

  return (
    <div className="space-y-5 view-spring">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            {subTab === 'notes'
              ? 'دفتر الملاحظات'
              : subTab === 'analytics'
              ? 'التحليلات وسجل الجلسات'
              : 'التقدم والتنبيهات'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            {subTab === 'notes'
              ? 'جميع ملاحظات دروسك، القوانين المهمة، والأفخاخ المتوقعة في البكالوريا في مكان واحد.'
              : subTab === 'analytics'
              ? 'إحصائيات أسبوعك الدراسي وسجل جلساتك الحقيقية دون أي أرقام تجريبية.'
              : 'متابعة دقيقة لقاعدة الإتقان (3/3)، الوحدات غير المكتملة، ودفتر ملاحظاتك العلمية.'}
          </p>
        </div>

        {/* 3 Crisp Sub-Tab Switcher Pills */}
        <div
          role="tablist"
          aria-label="أقسام التقدم والتنبيهات"
          className="flex flex-wrap items-center gap-1 p-1 med-pill bg-[var(--bg-surface)] border border-[var(--border-color)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'alerts'}
            onClick={() => setSubTab('alerts')}
            className={`px-3.5 py-2 text-xs font-bold med-pill inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              subTab === 'alerts'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              التنبيهات ({unreadAlertsCount > 0 ? unreadAlertsCount : unfinishedAlerts.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'ledger'}
            onClick={() => setSubTab('ledger')}
            className={`px-3.5 py-2 text-xs font-bold med-pill inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              subTab === 'ledger'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>سجل التقدم</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'notes'}
            onClick={() => setSubTab('notes')}
            className={`px-3.5 py-2 text-xs font-bold med-pill inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              subTab === 'notes'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span>دفتر الملاحظات ({totalNotesCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'analytics'}
            onClick={() => setSubTab('analytics')}
            className={`px-3.5 py-2 text-xs font-bold med-pill inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              subTab === 'analytics'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>التحليلات والجلسات</span>
          </button>
        </div>
      </div>

      {/* ==================== A. DETAILED NOTIFICATION CENTER ==================== */}
      {subTab === 'alerts' && (
        <div className="space-y-4">
          {unfinishedAlerts.length === 0 ? (
            <div className="med-card p-12 text-center space-y-3">
              <div
                className="w-14 h-14 mx-auto med-pill flex items-center justify-center"
                style={{ backgroundColor: 'var(--emerald-soft)', color: 'var(--emerald)' }}
              >
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                ممتاز! لا توجد وحدات غير مكتملة حالياً
              </h2>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                كل وحدة بدأتها وصلت إلى إتقان كامل 3/3. ابدأ وحدة جديدة من متتبع الدروس لمواصلة التقدم.
              </p>
            </div>
          ) : (
            <>
              {/* Clear-All / Restore-All Toolbar (keeps every unit card in this tab) */}
              <div className="med-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-secondary)]">
                  {unreadAlertsCount > 0 ? (
                    <>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--coral)' }}
                      />
                      <span>
                        {unreadAlertsCount} إشعار نشط • {unfinishedAlerts.length} وحدة غير مكتملة محفوظة هنا
                      </span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                      <span>
                        تم مسح جميع الإشعارات — لا تزال {unfinishedAlerts.length} وحدات محفوظة داخل هذا التبويب
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {unreadAlertsCount > 0 && onClearAllNotifications && (
                    <button
                      type="button"
                      onClick={onClearAllNotifications}
                      className="min-h-[38px] px-3.5 med-pill border border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <BellOff className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>مسح الكل</span>
                    </button>
                  )}
                  {unreadAlertsCount < unfinishedAlerts.length && onRestoreAllNotifications && (
                    <button
                      type="button"
                      onClick={onRestoreAllNotifications}
                      className="min-h-[38px] px-3.5 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>إعادة التذكير بالكل</span>
                    </button>
                  )}
                </div>
              </div>

              {unfinishedAlerts.map((unit) => {
                const isCleared = clearedSet.has(unit.key);
                return (
                <section
                  key={unit.key}
                  className={`med-card overflow-hidden transition-opacity ${isCleared ? 'opacity-80' : ''}`}
                >
                  {/* Unit Alert Header */}
                  <div
                    className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)]"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                      <span
                        className="px-3 py-1 text-xs font-extrabold med-pill text-white whitespace-nowrap"
                        style={{ backgroundColor: theme === 'ghibli' ? '#c96f53' : unit.subject.color }}
                      >
                        {unit.subject.shortNameAr} ×{unit.subject.coefficient}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                          <bdi>{unit.unit}</bdi>
                        </h2>
                        <p className="text-[11px] font-bold text-[var(--text-muted)]">
                          {TRIMESTER_LABELS[unit.trimester]} · {unit.unfinishedLessons.length} دروس غير مكتملة
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isCleared ? (
                        <span
                          className="px-3 py-1 text-[11px] font-bold med-pill whitespace-nowrap border border-[var(--border-color)] text-[var(--text-muted)]"
                          style={{ backgroundColor: 'var(--bg-surface)' }}
                        >
                          تم مسح الإشعار
                        </span>
                      ) : (
                        <span
                          className="px-3 py-1 text-[11px] font-extrabold med-pill whitespace-nowrap"
                          style={{ backgroundColor: 'var(--coral-soft)', color: 'var(--coral)' }}
                        >
                          <AlertTriangle className="w-3 h-3 inline ml-1" />
                          وحدة غير مكتملة
                        </span>
                      )}
                      {onToggleAlertCleared && (
                        <button
                          type="button"
                          onClick={() => onToggleAlertCleared(unit.key)}
                          title={isCleared ? 'إعادة التذكير بهذه الوحدة' : 'مسح إشعار هذه الوحدة'}
                          aria-label={isCleared ? 'إعادة التذكير بهذه الوحدة' : 'مسح إشعار هذه الوحدة'}
                          className="w-8 h-8 med-pill border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          {isCleared ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                        </button>
                      )}
                      <span dir="ltr" className="text-xs font-extrabold text-[var(--text-primary)] num-theme">
                        {unit.percent}%
                      </span>
                    </div>
                  </div>

                {/* Unfinished Lessons Breakdown */}
                <ul className="divide-y divide-[var(--border-color)]">
                  {unit.unfinishedLessons.map((lesson) => {
                    const isPinned = pinnedLessonIds.has(lesson.id);
                    return (
                      <li
                        key={lesson.id}
                        className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[var(--bg-subtle)]/20 transition-colors"
                      >
                        <div className="space-y-2.5 min-w-0 flex-1">
                          <p className="text-sm font-extrabold text-[var(--text-primary)] leading-snug">
                            <bdi>{lesson.title}</bdi>
                          </p>
                          {/* Visual 3-Checkmark Breakdown */}
                          <div className="flex flex-wrap items-center gap-2">
                            {STAGE_KEYS.map((k) => {
                              const done = lesson.stages[k];
                              return (
                                <span
                                  key={k}
                                  className="px-2.5 py-1 text-[11px] font-bold med-pill inline-flex items-center gap-1 whitespace-nowrap"
                                  style={{
                                    backgroundColor: done ? 'var(--emerald-soft)' : 'var(--rose-soft)',
                                    color: done ? 'var(--emerald)' : 'var(--rose)',
                                  }}
                                >
                                  {done ? (
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  ) : (
                                    <X className="w-3 h-3 stroke-[3]" />
                                  )}
                                  <span>{STAGE_LABELS[k]}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onJumpToLesson(lesson)}
                            className="h-9 px-3.5 med-pill bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <span>إكمال الدرس الآن</span>
                            <ArrowUpLeft className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onPinToToday(lesson)}
                            disabled={isPinned}
                            className={`h-9 px-3.5 med-pill text-xs font-bold border inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                              isPinned
                                ? 'bg-[var(--emerald-soft)] text-[var(--emerald)] border-transparent cursor-default'
                                : 'bg-[var(--bg-canvas)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer'
                            }`}
                          >
                            {isPinned ? <Check className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                            <span>{isPinned ? 'في أهداف اليوم' : 'إضافة لأهداف اليوم'}</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
              );
              })}
            </>
          )}
        </div>
      )}

      {/* ==================== B. FULL PROGRESS LEDGER ==================== */}
      {subTab === 'ledger' && (
        <div className="space-y-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="med-card p-4 space-y-1">
              <p className="text-[11px] font-bold text-[var(--text-muted)]">الوحدات المكتملة</p>
              <p className="text-2xl font-extrabold text-[var(--emerald)] num-theme">
                {completedUnitsCount}
              </p>
            </div>
            <div className="med-card p-4 space-y-1">
              <p className="text-[11px] font-bold text-[var(--text-muted)]">وحدات قيد الإنجاز</p>
              <p className="text-2xl font-extrabold text-[var(--coral)] num-theme">
                {unfinishedAlerts.length}
              </p>
            </div>
            <div className="med-card p-4 space-y-1">
              <p className="text-[11px] font-bold text-[var(--text-muted)]">الدروس المتقنة (3/3)</p>
              <p className="text-2xl font-extrabold text-[var(--accent)] num-theme">
                <span dir="ltr" className="inline-block ltr-isolate">
                  {masteredLessonsCount} / {lessons.length}
                </span>
              </p>
            </div>
            <div className="med-card p-4 space-y-1">
              <p className="text-[11px] font-bold text-[var(--text-muted)]">مجموع العلامات المنجزة</p>
              <p className="text-2xl font-extrabold text-[var(--text-primary)] num-theme">
                <span dir="ltr" className="inline-block ltr-isolate">
                  {totalCheckmarksDone} / {totalCheckmarksAll}
                </span>
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="med-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="تصفية السجل حسب المادة"
                value={ledgerSubject}
                onChange={(e) => setLedgerSubject(e.target.value)}
                className="med-input h-9 px-3 text-xs font-bold"
              >
                <option value="all">كل المواد (9)</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortNameAr} (×{s.coefficient})
                  </option>
                ))}
              </select>
              <select
                aria-label="تصفية السجل حسب الحالة"
                value={ledgerStatus}
                onChange={(e) => setLedgerStatus(e.target.value as typeof ledgerStatus)}
                className="med-input h-9 px-3 text-xs font-bold"
              >
                <option value="all">كل الوحدات</option>
                <option value="completed">مكتملة ✓</option>
                <option value="incomplete">غير مكتملة</option>
                <option value="not-started">لم تبدأ</option>
              </select>
            </div>
            <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
              {filteredLedger.length} وحدة
            </span>
          </div>

          {/* Unit Progress Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredLedger.map((u) => (
              <article key={u.key} className="med-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 shrink-0"
                        style={{
                          backgroundColor: u.subject.color,
                          borderRadius: theme === '8bit' || theme === 'fuji8bit' ? '2px' : '999px',
                        }}
                      />
                      <span className="text-[11px] font-extrabold text-[var(--text-muted)]">
                        {u.subject.shortNameAr} · {TRIMESTER_LABELS[u.trimester]}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[var(--text-primary)] leading-snug">
                      <bdi>{u.unit}</bdi>
                    </h3>
                  </div>
                  <span
                    className="px-2.5 py-1 text-[10px] font-extrabold med-pill shrink-0 whitespace-nowrap"
                    style={{
                      backgroundColor:
                        u.status === 'completed'
                          ? 'var(--emerald-soft)'
                          : u.status === 'incomplete'
                          ? 'var(--coral-soft)'
                          : 'var(--bg-subtle)',
                      color:
                        u.status === 'completed'
                          ? 'var(--emerald)'
                          : u.status === 'incomplete'
                          ? 'var(--coral)'
                          : 'var(--text-muted)',
                    }}
                  >
                    {u.status === 'completed'
                      ? 'مكتملة ✓'
                      : u.status === 'incomplete'
                      ? 'غير مكتملة'
                      : 'لم تبدأ'}
                  </span>
                </div>

                {/* Bar */}
                <div className="flex items-center gap-3">
                  <div
                    className="flex-1 h-2.5 med-pill overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div
                      className="h-full med-pill progress-fill-segmented transition-all duration-500"
                      style={{
                        width: `${u.percent}%`,
                        background:
                          u.status === 'completed'
                            ? 'var(--emerald)'
                            : u.status === 'incomplete'
                            ? 'var(--kpi-2-bg)'
                            : 'var(--border-strong)',
                      }}
                    />
                  </div>
                  <span className="text-xs font-extrabold num-theme text-[var(--text-primary)] shrink-0">
                    {u.percent}%
                  </span>
                </div>

                {/* 3-Checkmark Breakdown */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div
                    className="p-2 text-center"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderRadius: 'var(--radius-inner)' }}
                  >
                    <p className="text-[10px] font-bold text-[var(--text-muted)]">دروس</p>
                    <p dir="ltr" className="text-xs font-extrabold text-[var(--text-primary)] num-theme mt-0.5 inline-block ltr-isolate">
                      {u.lessonDoneCount}/{u.totalLessons}
                    </p>
                  </div>
                  <div
                    className="p-2 text-center"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderRadius: 'var(--radius-inner)' }}
                  >
                    <p className="text-[10px] font-bold text-[var(--text-muted)]">قوانين</p>
                    <p dir="ltr" className="text-xs font-extrabold text-[var(--text-primary)] num-theme mt-0.5 inline-block ltr-isolate">
                      {u.rulesWrittenCount}/{u.totalLessons}
                    </p>
                  </div>
                  <div
                    className="p-2 text-center"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderRadius: 'var(--radius-inner)' }}
                  >
                    <p className="text-[10px] font-bold text-[var(--text-muted)]">تمارين</p>
                    <p dir="ltr" className="text-xs font-extrabold text-[var(--text-primary)] num-theme mt-0.5 inline-block ltr-isolate">
                      {u.exercisesDoneCount}/{u.totalLessons}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ==================== C. SAVED LESSON NOTES VAULT ==================== */}
      {subTab === 'notes' && (
        <div className="space-y-4">
          {/* Search & Tag Filters */}
          <div className="med-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="ابحث داخل ملاحظاتك..."
                className="med-input w-full h-10 pr-10 pl-3.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="تصفية الملاحظات حسب المادة"
                value={noteSubject}
                onChange={(e) => setNoteSubject(e.target.value)}
                className="med-input h-9 px-3 text-xs font-bold"
              >
                <option value="all">كل المواد</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortNameAr}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setNoteTag('all')}
                className={`h-9 px-3 med-pill text-xs font-bold border cursor-pointer ${
                  noteTag === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                    : 'bg-[var(--bg-canvas)] border-[var(--border-color)] text-[var(--text-secondary)]'
                }`}
              >
                الكل
              </button>
              {NOTE_TAG_KEYS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setNoteTag(noteTag === tag ? 'all' : tag)}
                  className={`h-9 px-3 med-pill text-xs font-bold border cursor-pointer whitespace-nowrap ${
                    noteTag === tag
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-color)] text-[var(--text-secondary)]'
                  }`}
                >
                  {NOTE_TAG_LABELS[tag]}
                </button>
              ))}
            </div>
          </div>

          {savedNoteLessons.length === 0 ? (
            <div className="med-card p-12 text-center space-y-2">
              <StickyNote className="w-8 h-8 mx-auto text-[var(--text-muted)]" />
              <p className="text-sm font-bold text-[var(--text-primary)]">
                لا توجد ملاحظات مطابقة للبحث
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                اضغط على أيقونة الملاحظة بجانب أي درس في متتبع الدروس لإضافة قوانين أو تنبيهات مهمة.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedNoteLessons.map((lesson) => {
                const subj = SUBJECT_BY_ID.get(lesson.subjectId);
                return (
                  <article key={lesson.id} className="med-card p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="px-2.5 py-0.5 text-[10px] font-extrabold med-pill text-white"
                          style={{ backgroundColor: subj?.color ?? 'var(--accent)' }}
                        >
                          {subj?.shortNameAr}
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--text-muted)] inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{formatDateAr(lesson.noteUpdatedAt ?? lesson.updatedAt)}</span>
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-[var(--text-primary)] leading-snug">
                          <bdi>{lesson.title}</bdi>
                        </h3>
                        <p className="text-[11px] font-bold text-[var(--text-muted)] mt-0.5">
                          <bdi>{lesson.unit}</bdi> · {TRIMESTER_LABELS[lesson.trimester]}
                        </p>
                      </div>

                      <div
                        className="p-3 text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderRadius: 'var(--radius-inner)',
                        }}
                      >
                        <MathText text={lesson.notes} />
                      </div>

                      {(lesson.noteTags ?? []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {(lesson.noteTags ?? []).map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 text-[10px] font-bold med-pill"
                              style={{
                                backgroundColor:
                                  t === 'bac-trap'
                                    ? 'var(--coral-soft)'
                                    : t === 'key-rule'
                                    ? 'var(--amber-soft)'
                                    : 'var(--accent-soft)',
                                color:
                                  t === 'bac-trap'
                                    ? 'var(--coral)'
                                    : t === 'key-rule'
                                    ? 'var(--amber)'
                                    : 'var(--accent)',
                              }}
                            >
                              {NOTE_TAG_LABELS[t]}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-color)]">
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(lesson.id)}
                        className="flex-1 h-9 px-3 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <StickyNote className="w-3.5 h-3.5" />
                        <span>تعديل الملاحظة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onJumpToLesson(lesson)}
                        className="flex-1 h-9 px-3 med-pill border border-[var(--border-color)] bg-[var(--bg-canvas)] text-xs font-bold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>فتح الدرس</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {/* Saved & Custom Smart Reminders Section */}
          <section className="med-card p-5 space-y-4 mt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[var(--accent)]" />
                <h2 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                  التذكيرات والقوانين المحفوظة ({bookmarkedReminders.length})
                </h2>
              </div>
            </div>

            {onAddCustomReminder && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const txt = newRemText.trim();
                  if (!txt) return;
                  onAddCustomReminder(txt, newRemCat, newRemSubj || undefined);
                  setNewRemText('');
                }}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2"
              >
                <input
                  type="text"
                  value={newRemText}
                  onChange={(e) => setNewRemText(e.target.value)}
                  placeholder="أضف قانوناً أو فخاً ليظهر في شريط التذكير الذكي..."
                  className="med-input sm:col-span-6 h-10 px-3 text-xs"
                />
                <select
                  aria-label="مادة التذكير"
                  value={newRemSubj}
                  onChange={(e) => setNewRemSubj(e.target.value)}
                  className="med-input sm:col-span-2 h-10 px-2 text-xs font-bold"
                >
                  <option value="">عام</option>
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>{s.shortNameAr}</option>
                  ))}
                </select>
                <select
                  aria-label="تصنيف التذكير"
                  value={newRemCat}
                  onChange={(e) => setNewRemCat(e.target.value as ReminderCategory)}
                  className="med-input sm:col-span-2 h-10 px-2 text-xs font-bold"
                >
                  {(['rule', 'exam-trap', 'methodology', 'study-tip'] as ReminderCategory[]).map((c) => (
                    <option key={c} value={c}>{REMINDER_CATEGORY_LABELS[c]}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 h-10 px-3 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة</span>
                </button>
              </form>
            )}

            {bookmarkedReminders.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] text-center py-2">
                يمكنك حفظ أي تذكير من الشريط السفلي أو إضافة قوانينك الخاصة هنا.
              </p>
            ) : (
              <div className="space-y-2">
                {bookmarkedReminders.map((rem) => {
                  const appSubj = fromSubjectKey(rem.subjectId);
                  const s = appSubj ? SUBJECT_BY_ID.get(appSubj) : undefined;
                  return (
                    <div
                      key={rem.id}
                      className="p-3 border border-[var(--border-color)] bg-[var(--bg-subtle)] flex items-start justify-between gap-3"
                      style={{ borderRadius: 'var(--radius-inner)' }}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[10.5px] font-bold">
                          <span className="text-[var(--accent)]">{REMINDER_CATEGORY_LABELS[rem.category]}</span>
                          {s && <span className="text-[var(--text-muted)]">• {s.shortNameAr}</span>}
                        </div>
                        <div className="text-xs text-[var(--text-primary)] leading-relaxed">
                          <MathText text={rem.textAr} />
                        </div>
                        {rem.formula && (
                          <div className="pt-0.5">
                            <span
                              dir="ltr"
                              className="ltr-isolate inline-flex items-center px-2.5 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            >
                              <Formula expression={rem.formula} />
                            </span>
                          </div>
                        )}
                      </div>
                      {onDeleteBookmarkedReminder && (
                        <button
                          type="button"
                          onClick={() => onDeleteBookmarkedReminder(rem.id)}
                          aria-label="حذف التذكير"
                          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--rose)] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {subTab === 'analytics' && (
        <AnalyticsSubTab sessionHistory={sessionHistory} lessons={lessons} />
      )}

      {/* In-Place Note Editor Drawer */}
      <LessonNoteDrawer
        lesson={editingNoteLesson}
        theme={theme}
        onClose={() => setEditingNoteId(null)}
        onUpdateLesson={onUpdateLesson}
      />
    </div>
  );
}
