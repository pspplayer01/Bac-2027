import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FilePlus2,
  Layers,
  Lightbulb,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { toSubjectKey } from '../data/studyReminders';
import { SUBJECT_BY_ID, SUBJECTS } from '../data/subjects';
import type {
  BacDifficulty,
  BacPaperAttempt,
  Lesson,
  MistakeEntry,
  MistakeErrorType,
  StudyReminder,
} from '../types';
import {
  computeBacPaperStats,
  computeMistakeSummary,
  MISTAKE_ERROR_LABELS,
  MISTAKE_ERROR_TYPES,
} from '../utils/analytics';

export type TrainingSubTab = 'mistakes' | 'papers';

interface TrainingViewProps {
  lessons: Lesson[];
  mistakes: MistakeEntry[];
  bacPapers: BacPaperAttempt[];
  subTab: TrainingSubTab;
  onChangeSubTab: (sub: TrainingSubTab) => void;
  onAddMistake: (entry: MistakeEntry) => void;
  onUpdateMistake: (id: string, patch: Partial<MistakeEntry>) => void;
  onDeleteMistake: (id: string) => void;
  onConvertMistakeToFlashcard: (entry: MistakeEntry) => void;
  onSaveMistakeAsReminder: (reminder: StudyReminder) => void;
  onAddBacPaper: (attempt: BacPaperAttempt) => void;
  onUpdateBacPaper: (id: string, patch: Partial<BacPaperAttempt>) => void;
  onDeleteBacPaper: (id: string) => void;
  onJumpToLesson: (lesson: Lesson) => void;
}

const DIFFICULTY_LABELS: Record<BacDifficulty, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
};

const BAC_YEARS = Array.from({ length: 19 }, (_, idx) => 2026 - idx);

export function TrainingView({
  lessons,
  mistakes,
  bacPapers,
  subTab,
  onChangeSubTab,
  onAddMistake,
  onUpdateMistake,
  onDeleteMistake,
  onConvertMistakeToFlashcard,
  onSaveMistakeAsReminder,
  onAddBacPaper,
  onUpdateBacPaper,
  onDeleteBacPaper,
  onJumpToLesson,
}: TrainingViewProps) {
  // ---------------- Mistakes State ----------------
  const [mistakeSearch, setMistakeSearch] = useState('');
  const [mistakeSubjectFilter, setMistakeSubjectFilter] = useState('all');
  const [mistakeErrorFilter, setMistakeErrorFilter] = useState<'all' | MistakeErrorType>('all');
  const [mistakeStatusFilter, setMistakeStatusFilter] = useState<'all' | 'open' | 'corrected'>('all');

  const [mistakeModalOpen, setMistakeModalOpen] = useState(false);
  const [editingMistake, setEditingMistake] = useState<MistakeEntry | null>(null);
  const [deleteMistakeTarget, setDeleteMistakeTarget] = useState<MistakeEntry | null>(null);

  const [mSubjectId, setMSubjectId] = useState(SUBJECTS[0].id);
  const [mLessonId, setMLessonId] = useState('');
  const [mSourceRef, setMSourceRef] = useState('');
  const [mQuestionRef, setMQuestionRef] = useState('');
  const [mWrongAnswer, setMWrongAnswer] = useState('');
  const [mCorrectReasoning, setMCorrectReasoning] = useState('');
  const [mErrorType, setMErrorType] = useState<MistakeErrorType>('understanding');
  const [mNote, setMNote] = useState('');
  const [mFormError, setMFormError] = useState<string | null>(null);

  // ---------------- BAC Papers State ----------------
  const [paperSubjectFilter, setPaperSubjectFilter] = useState('all');
  const [paperYearFilter, setPaperYearFilter] = useState<'all' | number>('all');

  const [paperModalOpen, setPaperModalOpen] = useState(false);
  const [editingPaper, setEditingPaper] = useState<BacPaperAttempt | null>(null);
  const [deletePaperTarget, setDeletePaperTarget] = useState<BacPaperAttempt | null>(null);

  const [pSubjectId, setPSubjectId] = useState(SUBJECTS[0].id);
  const [pYear, setPYear] = useState(2025);
  const [pTopic, setPTopic] = useState<1 | 2>(1);
  const [pScore, setPScore] = useState('');
  const [pDuration, setPDuration] = useState('180');
  const [pDifficulty, setPDifficulty] = useState<BacDifficulty>('medium');
  const [pIsCorrected, setPIsCorrected] = useState(true);
  const [pNotes, setPNotes] = useState('');
  const [pFormError, setPFormError] = useState<string | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2600);
  };

  // ---------------- Derived Data ----------------
  const mistakeSummary = useMemo(() => computeMistakeSummary(mistakes), [mistakes]);
  const bacStats = useMemo(() => computeBacPaperStats(bacPapers), [bacPapers]);

  const lessonsForMistakeSubject = useMemo(
    () => lessons.filter((l) => l.subjectId === mSubjectId).sort((a, b) => a.order - b.order),
    [lessons, mSubjectId]
  );

  const filteredMistakes = useMemo(() => {
    const q = mistakeSearch.trim().toLowerCase();
    return mistakes
      .filter((m) => {
        if (mistakeSubjectFilter !== 'all' && m.subjectId !== mistakeSubjectFilter) return false;
        if (mistakeErrorFilter !== 'all' && m.errorType !== mistakeErrorFilter) return false;
        if (mistakeStatusFilter === 'open' && m.isCorrected) return false;
        if (mistakeStatusFilter === 'corrected' && !m.isCorrected) return false;
        if (!q) return true;
        const subj = SUBJECT_BY_ID.get(m.subjectId)?.nameAr ?? '';
        const lesson = lessons.find((l) => l.id === m.lessonId)?.title ?? '';
        const blob = `${m.sourceRef} ${m.questionRef} ${m.wrongAnswer} ${m.correctReasoning} ${m.note} ${subj} ${lesson}`.toLowerCase();
        return blob.includes(q);
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [mistakes, mistakeSearch, mistakeSubjectFilter, mistakeErrorFilter, mistakeStatusFilter, lessons]);

  const filteredPapers = useMemo(() => {
    return bacPapers
      .filter((p) => {
        if (paperSubjectFilter !== 'all' && p.subjectId !== paperSubjectFilter) return false;
        if (paperYearFilter !== 'all' && p.year !== paperYearFilter) return false;
        return true;
      })
      .sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt));
  }, [bacPapers, paperSubjectFilter, paperYearFilter]);

  const availablePaperYears = useMemo(() => {
    const set = new Set<number>(bacPapers.map((p) => p.year));
    return Array.from(set).sort((a, b) => b - a);
  }, [bacPapers]);

  // ---------------- Handlers: Mistakes ----------------
  const openNewMistakeModal = (prefill?: { subjectId?: string; sourceRef?: string }) => {
    setEditingMistake(null);
    const subj = prefill?.subjectId ?? SUBJECTS[0].id;
    setMSubjectId(subj);
    setMLessonId('');
    setMSourceRef(prefill?.sourceRef ?? '');
    setMQuestionRef('');
    setMWrongAnswer('');
    setMCorrectReasoning('');
    setMErrorType('understanding');
    setMNote('');
    setMFormError(null);
    setMistakeModalOpen(true);
  };

  const openEditMistakeModal = (m: MistakeEntry) => {
    setEditingMistake(m);
    setMSubjectId(m.subjectId);
    setMLessonId(m.lessonId);
    setMSourceRef(m.sourceRef);
    setMQuestionRef(m.questionRef);
    setMWrongAnswer(m.wrongAnswer);
    setMCorrectReasoning(m.correctReasoning);
    setMErrorType(m.errorType);
    setMNote(m.note);
    setMFormError(null);
    setMistakeModalOpen(true);
  };

  const handleSaveMistake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mQuestionRef.trim() && !mWrongAnswer.trim() && !mCorrectReasoning.trim()) {
      setMFormError('يرجى إدخال وصف الخطأ أو التصحيح على الأقل.');
      return;
    }
    const chosenLesson = lessons.find((l) => l.id === mLessonId);
    if (editingMistake) {
      onUpdateMistake(editingMistake.id, {
        subjectId: mSubjectId,
        unitId: chosenLesson?.unit ?? '',
        lessonId: mLessonId,
        sourceRef: mSourceRef.trim(),
        questionRef: mQuestionRef.trim(),
        wrongAnswer: mWrongAnswer.trim(),
        correctReasoning: mCorrectReasoning.trim(),
        errorType: mErrorType,
        note: mNote.trim(),
      });
      showToast('تم تحديث الخطأ بنجاح.');
    } else {
      onAddMistake({
        id: `mst-${Date.now()}`,
        subjectId: mSubjectId,
        unitId: chosenLesson?.unit ?? '',
        lessonId: mLessonId,
        sourceRef: mSourceRef.trim(),
        questionRef: mQuestionRef.trim(),
        wrongAnswer: mWrongAnswer.trim(),
        correctReasoning: mCorrectReasoning.trim(),
        errorType: mErrorType,
        createdAt: new Date().toISOString(),
        note: mNote.trim(),
        isCorrected: false,
        repeatCount: 1,
      });
      showToast('تم تسجيل الخطأ في دفتر نقاطك الضائعة.');
    }
    setMistakeModalOpen(false);
  };

  const handleSaveAsReminder = (m: MistakeEntry) => {
    const reminder: StudyReminder = {
      id: `rem-mst-${m.id}`,
      subjectId: toSubjectKey(m.subjectId) ?? 'sciences',
      category: 'exam-trap',
      textAr: `${MISTAKE_ERROR_LABELS[m.errorType]}: ${m.questionRef || m.wrongAnswer || m.note}`,
      answerAr: m.correctReasoning || undefined,
      priority: 99,
      sourceType: 'personal-note',
      verified: true,
      isCustom: true,
      lessonId: m.lessonId || undefined,
      sourceMistakeId: m.id,
      createdAt: new Date().toISOString(),
    };
    onSaveMistakeAsReminder(reminder);
    showToast('تم حفظ الخطأ كتذكير ذكي مرتبط بالدرس ✓');
  };

  // ---------------- Handlers: BAC Papers ----------------
  const openNewPaperModal = () => {
    setEditingPaper(null);
    setPSubjectId(SUBJECTS[0].id);
    setPYear(2025);
    setPTopic(1);
    setPScore('');
    setPDuration('180');
    setPDifficulty('medium');
    setPIsCorrected(true);
    setPNotes('');
    setPFormError(null);
    setPaperModalOpen(true);
  };

  const openEditPaperModal = (p: BacPaperAttempt) => {
    setEditingPaper(p);
    setPSubjectId(p.subjectId);
    setPYear(p.year);
    setPTopic(p.topicNumber);
    setPScore(String(p.score));
    setPDuration(String(p.durationMinutes));
    setPDifficulty(p.difficulty);
    setPIsCorrected(p.isCorrected);
    setPNotes(p.notes);
    setPFormError(null);
    setPaperModalOpen(true);
  };

  const handleSavePaper = (e: React.FormEvent) => {
    e.preventDefault();
    const scoreNum = Number(pScore);
    const durNum = Number(pDuration);
    if (!Number.isFinite(scoreNum) || pScore.trim() === '' || scoreNum < 0 || scoreNum > 20) {
      setPFormError('العلامة يجب أن تكون رقمًا بين 0 و 20.');
      return;
    }
    if (!Number.isFinite(durNum) || durNum <= 0) {
      setPFormError('المدة الزمنية يجب أن تكون أكبر من 0 دقيقة.');
      return;
    }

    if (editingPaper) {
      onUpdateBacPaper(editingPaper.id, {
        subjectId: pSubjectId,
        year: pYear,
        topicNumber: pTopic,
        score: Math.round(scoreNum * 100) / 100,
        durationMinutes: Math.round(durNum),
        difficulty: pDifficulty,
        isCorrected: pIsCorrected,
        notes: pNotes.trim(),
      });
      showToast('تم تحديث محاولة البكالوريا.');
    } else {
      onAddBacPaper({
        id: `bacp-${Date.now()}`,
        subjectId: pSubjectId,
        year: pYear,
        topicNumber: pTopic,
        attemptedAt: new Date().toISOString(),
        score: Math.round(scoreNum * 100) / 100,
        durationMinutes: Math.round(durNum),
        difficulty: pDifficulty,
        unitIds: [],
        isCorrected: pIsCorrected,
        linkedMistakeIds: [],
        notes: pNotes.trim(),
      });
      showToast('تم تسجيل موضوع البكالوريا بنجاح.');
    }
    setPaperModalOpen(false);
  };

  return (
    <div className="view-spring space-y-4">
      {/* Header + Sub-tabs */}
      <div className="glass-panel hud-glow-edge p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] inline-flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-[var(--accent)]" />
            <span>{subTab === 'mistakes' ? 'دفتر الأخطاء — بنك نقاطي الضائعة' : 'بنك مواضيع البكالوريا'}</span>
          </h1>
          <p className="text-xs font-semibold text-[var(--text-muted)]">
            {subTab === 'mistakes'
              ? 'سجّل أخطاءك الحقيقية وحوّلها بضغطة واحدة إلى بطاقات مراجعة SM-2 أو تذكيرات ذكية مرتبطة بالدرس.'
              : 'تتبّع محاولاتك في حوليات البكالوريا الرسمية وقارن تطورك بين المحاولة الأولى والإعادة.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex p-1 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => onChangeSubTab('mistakes')}
              className={`min-h-[40px] px-4 med-pill text-xs font-extrabold cursor-pointer transition-colors ${
                subTab === 'mistakes'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              دفتر الأخطاء ({mistakes.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeSubTab('papers')}
              className={`min-h-[40px] px-4 med-pill text-xs font-extrabold cursor-pointer transition-colors ${
                subTab === 'papers'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              بنك البكالوريا ({bacPapers.length})
            </button>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="px-4 py-2.5 med-pill bg-[var(--emerald-soft)] border border-[var(--emerald)]/40 text-xs font-extrabold text-[var(--emerald)] text-center"
        >
          {toastMsg}
        </div>
      )}

      {/* ==================== SUB-TAB A: MISTAKE NOTEBOOK ==================== */}
      {subTab === 'mistakes' && (
        <div className="space-y-4">
          {/* Summary Strip (real data only) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="glass-panel p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)]">إجمالي الأخطاء المسجلة</span>
              <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--text-primary)]">
                {mistakeSummary.total}
              </p>
            </div>
            <div className="glass-panel p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)]">بانتظار التصحيح</span>
              <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--rose)]">
                {mistakeSummary.unresolved}
              </p>
            </div>
            <div className="glass-panel p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)]">تم تصحيحها</span>
              <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--emerald)]">
                {mistakeSummary.corrected}
              </p>
            </div>
            <div className="glass-panel p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)]">الأكثر تكرارًا</span>
              <p className="text-xs font-extrabold text-[var(--accent)] truncate">
                {mistakeSummary.mostFrequentErrorType
                  ? `${mistakeSummary.mostFrequentErrorType.label} (${mistakeSummary.mostFrequentErrorType.count})`
                  : 'لا توجد بيانات بعد'}
              </p>
            </div>
          </div>

          {/* Search + Filters + Add Button */}
          <div className="glass-panel p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={mistakeSearch}
                  onChange={(e) => setMistakeSearch(e.target.value)}
                  placeholder="ابحث في الأخطاء أو الدروس أو المصادر..."
                  className="med-input w-full h-11 pr-9 pl-3 text-xs"
                />
              </div>

              <select
                value={mistakeSubjectFilter}
                onChange={(e) => setMistakeSubjectFilter(e.target.value)}
                aria-label="تصفية حسب المادة"
                className="med-input h-11 px-3 text-xs font-bold"
              >
                <option value="all">كل المواد</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.shortNameAr}</option>
                ))}
              </select>

              <select
                value={mistakeErrorFilter}
                onChange={(e) => setMistakeErrorFilter(e.target.value as 'all' | MistakeErrorType)}
                aria-label="تصفية حسب نوع الخطأ"
                className="med-input h-11 px-3 text-xs font-bold"
              >
                <option value="all">كل أنواع الأخطاء</option>
                {MISTAKE_ERROR_TYPES.map((t) => (
                  <option key={t} value={t}>{MISTAKE_ERROR_LABELS[t]}</option>
                ))}
              </select>

              <select
                value={mistakeStatusFilter}
                onChange={(e) => setMistakeStatusFilter(e.target.value as 'all' | 'open' | 'corrected')}
                aria-label="تصفية حسب الحالة"
                className="med-input h-11 px-3 text-xs font-bold"
              >
                <option value="all">الكل</option>
                <option value="open">غير مصحح</option>
                <option value="corrected">مصحح</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => openNewMistakeModal()}
              className="btn-glow-coral min-h-[44px] px-5 med-pill text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل خطأ جديد</span>
            </button>
          </div>

          {/* Mistake List or Honest Empty State */}
          {filteredMistakes.length === 0 ? (
            <div className="glass-panel p-8 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-[var(--accent)] mx-auto opacity-80" />
              <p className="text-sm font-extrabold text-[var(--text-primary)]">
                {mistakes.length === 0
                  ? 'دفتر الأخطاء فارغ حاليًا'
                  : 'لا توجد أخطاء مطابقة للتصفية الحالية'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {mistakes.length === 0
                  ? 'سجّل أول خطأ ترتكبه في التمارين أو مواضيع الباك ليظهر تلقائيًا في التذكيرات الذكية وتمنع تكراره.'
                  : 'جرّب مسح نص البحث أو تغيير المادة.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {filteredMistakes.map((m) => {
                const subj = SUBJECT_BY_ID.get(m.subjectId);
                const linkedLesson = lessons.find((l) => l.id === m.lessonId);
                return (
                  <article
                    key={m.id}
                    className={`glass-panel p-4 space-y-3 border ${
                      m.isCorrected ? 'border-[var(--emerald)]/35' : 'border-[var(--border-color)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {subj && (
                          <span
                            className="px-2.5 py-0.5 med-pill text-[11px] font-extrabold"
                            style={{ backgroundColor: `${subj.color}25`, color: subj.color }}
                          >
                            {subj.shortNameAr}
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 med-pill text-[11px] font-bold bg-[var(--rose-soft)] text-[var(--rose)]">
                          {MISTAKE_ERROR_LABELS[m.errorType]}
                        </span>
                        {m.repeatCount > 1 && (
                          <span dir="ltr" className="ltr-isolate tabular-nums px-2 py-0.5 med-pill text-[11px] font-extrabold bg-[var(--amber-soft)] text-[var(--amber)]">
                            ×{m.repeatCount}
                          </span>
                        )}
                        {m.isCorrected && (
                          <span className="px-2 py-0.5 med-pill text-[11px] font-bold bg-[var(--emerald-soft)] text-[var(--emerald)] inline-flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>تم التصحيح</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditMistakeModal(m)}
                          aria-label="تعديل الخطأ"
                          className="w-8 h-8 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteMistakeTarget(m)}
                          aria-label="حذف الخطأ"
                          className="w-8 h-8 rounded-lg hover:bg-[var(--rose-soft)] text-[var(--text-muted)] hover:text-[var(--rose)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {(m.sourceRef || m.questionRef) && (
                      <div className="space-y-0.5">
                        {m.sourceRef && (
                          <p className="text-[11px] font-bold text-[var(--text-muted)]">{m.sourceRef}</p>
                        )}
                        {m.questionRef && (
                          <p className="text-sm font-extrabold text-[var(--text-primary)]">{m.questionRef}</p>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {m.wrongAnswer && (
                        <div className="p-2.5 rounded-xl bg-[var(--rose-soft)]/30 border border-[var(--rose)]/25">
                          <span className="text-[10.5px] font-extrabold text-[var(--rose)] block mb-0.5">
                            الخطأ / ما فعلته
                          </span>
                          <p className="font-semibold text-[var(--text-primary)] leading-relaxed">{m.wrongAnswer}</p>
                        </div>
                      )}
                      {m.correctReasoning && (
                        <div className="p-2.5 rounded-xl bg-[var(--emerald-soft)]/30 border border-[var(--emerald)]/25">
                          <span className="text-[10.5px] font-extrabold text-[var(--emerald)] block mb-0.5">
                            التعليل / الحل الصحيح
                          </span>
                          <p className="font-semibold text-[var(--text-primary)] leading-relaxed">{m.correctReasoning}</p>
                        </div>
                      )}
                    </div>

                    {m.note && (
                      <p className="text-[11.5px] text-[var(--text-secondary)] italic">{m.note}</p>
                    )}

                    {/* Action Row */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-color)]">
                      <button
                        type="button"
                        onClick={() => onUpdateMistake(m.id, { repeatCount: m.repeatCount + 1, isCorrected: false })}
                        className="min-h-[34px] px-2.5 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--amber)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3 text-[var(--amber)]" />
                        <span>+1 تكرار</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdateMistake(m.id, { isCorrected: !m.isCorrected })}
                        className={`min-h-[34px] px-2.5 med-pill border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                          m.isCorrected
                            ? 'border-[var(--emerald)] bg-[var(--emerald-soft)] text-[var(--emerald)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--emerald)]'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{m.isCorrected ? 'مصحح ✓' : 'تم التصحيح'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onConvertMistakeToFlashcard(m);
                          showToast('تم تحويل الخطأ إلى بطاقة مراجعة SM-2 بنجاح ✓');
                        }}
                        className="min-h-[34px] px-2.5 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Layers className="w-3 h-3 text-[var(--accent)]" />
                        <span>تحويل لبطاقة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveAsReminder(m)}
                        className="min-h-[34px] px-2.5 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--teal)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Lightbulb className="w-3 h-3 text-[var(--teal)]" />
                        <span>حفظ كتذكير</span>
                      </button>

                      {linkedLesson && (
                        <button
                          type="button"
                          onClick={() => onJumpToLesson(linkedLesson)}
                          className="min-h-[34px] px-2.5 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--lavender)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer mr-auto"
                        >
                          <BookOpen className="w-3 h-3 text-[var(--lavender)]" />
                          <span>فتح الدرس</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== SUB-TAB B: PAST BAC PAPERS ==================== */}
      {subTab === 'papers' && (
        <div className="space-y-4">
          {/* Real Stats Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="glass-panel p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)]">عدد المحاولات المسجلة</span>
              <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--text-primary)]">
                {bacStats.totalAttempts}
              </p>
            </div>
            <div className="glass-panel p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)]">المعدل الحقيقي</span>
              <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--accent)]">
                {bacStats.averageScore !== null ? `${bacStats.averageScore}/20` : '—'}
              </p>
            </div>
            <div className="glass-panel p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)]">أفضل علامة شخصية</span>
              <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--emerald)]">
                {bacStats.bestScore !== null ? `${bacStats.bestScore}/20` : '—'}
              </p>
            </div>
            <div className="glass-panel p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)]">مواضيع أُعيد حلّها</span>
              <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--teal)]">
                {bacStats.retriedGroups.length}
              </p>
            </div>
          </div>

          {/* Retry Progress Highlights */}
          {bacStats.retriedGroups.length > 0 && (
            <div className="glass-panel p-4 space-y-2">
              <h2 className="text-xs font-extrabold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[var(--emerald)]" />
                <span>مقارنة المحاولة الأولى مع الإعادة</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                {bacStats.retriedGroups.map((g) => {
                  const subj = SUBJECT_BY_ID.get(g.subjectId);
                  const positive = (g.delta ?? 0) >= 0;
                  return (
                    <div
                      key={g.key}
                      className="px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-color)] text-xs font-bold inline-flex items-center gap-2"
                    >
                      <span>{subj?.shortNameAr} {g.year} (م{g.topicNumber})</span>
                      <span dir="ltr" className="ltr-isolate tabular-nums text-[var(--text-secondary)]">
                        {g.firstScore} → {g.latestScore}
                      </span>
                      <span
                        dir="ltr"
                        className="ltr-isolate tabular-nums font-extrabold"
                        style={{ color: positive ? 'var(--emerald)' : 'var(--rose)' }}
                      >
                        ({positive ? '+' : ''}{g.delta})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Filters + Add Button */}
          <div className="glass-panel p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={paperSubjectFilter}
                onChange={(e) => setPaperSubjectFilter(e.target.value)}
                aria-label="تصفية المواضيع حسب المادة"
                className="med-input h-11 px-3 text-xs font-bold"
              >
                <option value="all">كل المواد</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.shortNameAr}</option>
                ))}
              </select>
              <select
                value={String(paperYearFilter)}
                onChange={(e) => setPaperYearFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                aria-label="تصفية المواضيع حسب السنة"
                className="med-input h-11 px-3 text-xs font-bold"
              >
                <option value="all">كل السنوات</option>
                {availablePaperYears.map((y) => (
                  <option key={y} value={String(y)}>بكالوريا {y}</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={openNewPaperModal}
              className="btn-glow-coral min-h-[44px] px-5 med-pill text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>تسجيل موضوع باك</span>
            </button>
          </div>

          {filteredPapers.length === 0 ? (
            <div className="glass-panel p-8 text-center space-y-2">
              <FilePlus2 className="w-8 h-8 text-[var(--accent)] mx-auto opacity-80" />
              <p className="text-sm font-extrabold text-[var(--text-primary)]">
                {bacPapers.length === 0
                  ? 'لم تسجّل أي موضوع بكالوريا بعد'
                  : 'لا توجد محاولات مطابقة للتصفية'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                سجّل علامتك الحقيقية ومدة الحل لتتبع تحسنك الفعلي دون أي أرقام تجريبية.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredPapers.map((p) => {
                const subj = SUBJECT_BY_ID.get(p.subjectId);
                const comp = bacStats.comparisonByAttemptId.get(p.id);
                return (
                  <article key={p.id} className="glass-panel p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {subj && (
                            <span
                              className="px-2.5 py-0.5 med-pill text-[11px] font-extrabold"
                              style={{ backgroundColor: `${subj.color}25`, color: subj.color }}
                            >
                              {subj.shortNameAr}
                            </span>
                          )}
                          <span className="text-xs font-extrabold text-[var(--text-primary)]">
                            بكالوريا {p.year} • الموضوع {p.topicNumber}
                          </span>
                          <span className="px-2 py-0.5 med-pill text-[10.5px] font-bold bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                            {DIFFICULTY_LABELS[p.difficulty]}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                          المدة: {p.durationMinutes} دقيقة • {p.isCorrected ? 'مصحح' : 'لم يُصحح بعد'}
                        </p>
                      </div>

                      <div className="text-left shrink-0">
                        <p dir="ltr" className="ltr-isolate tabular-nums text-xl font-extrabold text-[var(--accent)] leading-none">
                          {p.score}/20
                        </p>
                        {comp && (
                          <p
                            dir="ltr"
                            className="ltr-isolate tabular-nums text-[10.5px] font-extrabold mt-1"
                            style={{ color: comp.delta >= 0 ? 'var(--emerald)' : 'var(--rose)' }}
                          >
                            {comp.delta >= 0 ? '+' : ''}{comp.delta} عن السابقة
                          </p>
                        )}
                      </div>
                    </div>

                    {p.notes && <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{p.notes}</p>}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]">
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSubTab('mistakes');
                          openNewMistakeModal({
                            subjectId: p.subjectId,
                            sourceRef: `بكالوريا ${p.year} — الموضوع ${p.topicNumber}`,
                          });
                        }}
                        className="min-h-[34px] px-3 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--rose)] text-[11px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <AlertCircle className="w-3 h-3 text-[var(--rose)]" />
                        <span>تسجيل خطأ من هذا الموضوع</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditPaperModal(p)}
                          aria-label="تعديل المحاولة"
                          className="w-8 h-8 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletePaperTarget(p)}
                          aria-label="حذف المحاولة"
                          className="w-8 h-8 rounded-lg hover:bg-[var(--rose-soft)] text-[var(--text-muted)] hover:text-[var(--rose)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODALS ==================== */}
      <Modal
        open={mistakeModalOpen}
        onClose={() => setMistakeModalOpen(false)}
        title={editingMistake ? 'تعديل الخطأ' : 'تسجيل خطأ جديد'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveMistake} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)]">المادة</span>
              <select
                value={mSubjectId}
                onChange={(e) => {
                  setMSubjectId(e.target.value);
                  setMLessonId('');
                }}
                className="med-input w-full h-11 px-3 text-xs font-bold"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.nameAr}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)]">الدرس (اختياري)</span>
              <select
                value={mLessonId}
                onChange={(e) => setMLessonId(e.target.value)}
                className="med-input w-full h-11 px-3 text-xs font-bold"
              >
                <option value="">غير محدد</option>
                {lessonsForMistakeSubject.map((l) => (
                  <option key={l.id} value={l.id}>{l.title}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-1">
            <span className="text-xs font-bold text-[var(--text-muted)] block">نوع الخطأ</span>
            <div className="flex flex-wrap gap-1.5">
              {MISTAKE_ERROR_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMErrorType(t)}
                  className={`min-h-[34px] px-2.5 med-pill border text-[11px] font-bold cursor-pointer ${
                    mErrorType === t
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {MISTAKE_ERROR_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={mSourceRef}
            onChange={(e) => setMSourceRef(e.target.value)}
            placeholder="المصدر (مثال: بكالوريا 2024 موضوع 1 / سلسلة تمارين)"
            className="med-input w-full h-10 px-3 text-xs"
          />

          <input
            type="text"
            value={mQuestionRef}
            onChange={(e) => setMQuestionRef(e.target.value)}
            placeholder="ملخص السؤال أو الفكرة التي أخطأت فيها"
            className="med-input w-full h-10 px-3 text-xs"
          />

          <textarea
            value={mWrongAnswer}
            onChange={(e) => setMWrongAnswer(e.target.value)}
            placeholder="ماذا كتبت / ما هو الخطأ؟"
            rows={2}
            className="med-input w-full p-2.5 text-xs resize-none"
          />

          <textarea
            value={mCorrectReasoning}
            onChange={(e) => setMCorrectReasoning(e.target.value)}
            placeholder="الحل والتعليل الصحيح الذي يجب تذكره"
            rows={2}
            className="med-input w-full p-2.5 text-xs resize-none"
          />

          <input
            type="text"
            value={mNote}
            onChange={(e) => setMNote(e.target.value)}
            placeholder="ملاحظة إضافية (اختياري)"
            className="med-input w-full h-10 px-3 text-xs"
          />

          {mFormError && (
            <p className="text-xs font-bold text-[var(--rose)]">{mFormError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMistakeModalOpen(false)}
              className="min-h-[42px] px-4 med-pill border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="btn-glow-coral min-h-[42px] px-5 med-pill text-xs font-extrabold cursor-pointer"
            >
              حفظ الخطأ
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteMistakeTarget)}
        onClose={() => setDeleteMistakeTarget(null)}
        title="تأكيد حذف الخطأ"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            هل أنت متأكد من حذف هذا الخطأ نهائيًا من دفترك؟
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteMistakeTarget(null)}
              className="min-h-[38px] px-4 med-pill border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteMistakeTarget) onDeleteMistake(deleteMistakeTarget.id);
                setDeleteMistakeTarget(null);
              }}
              className="min-h-[38px] px-4 med-pill bg-[var(--rose)] text-white text-xs font-extrabold cursor-pointer"
            >
              حذف نهائي
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={paperModalOpen}
        onClose={() => setPaperModalOpen(false)}
        title={editingPaper ? 'تعديل محاولة بكالوريا' : 'تسجيل موضوع بكالوريا'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSavePaper} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 col-span-2">
              <span className="text-xs font-bold text-[var(--text-muted)]">المادة</span>
              <select
                value={pSubjectId}
                onChange={(e) => setPSubjectId(e.target.value)}
                className="med-input w-full h-11 px-3 text-xs font-bold"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.nameAr}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)]">السنة</span>
              <select
                value={String(pYear)}
                onChange={(e) => setPYear(Number(e.target.value))}
                className="med-input w-full h-11 px-3 text-xs font-bold"
              >
                {BAC_YEARS.map((y) => (
                  <option key={y} value={String(y)}>{y}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)]">الموضوع</span>
              <select
                value={String(pTopic)}
                onChange={(e) => setPTopic(Number(e.target.value) === 2 ? 2 : 1)}
                className="med-input w-full h-11 px-3 text-xs font-bold"
              >
                <option value="1">الموضوع 1</option>
                <option value="2">الموضوع 2</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)]">العلامة (0 - 20)</span>
              <input
                type="number"
                dir="ltr"
                step="0.25"
                min="0"
                max="20"
                required
                value={pScore}
                onChange={(e) => setPScore(e.target.value)}
                placeholder="16.5"
                className="med-input w-full h-11 px-3 text-xs tabular-nums"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)]">المدة (دقيقة)</span>
              <input
                type="number"
                dir="ltr"
                min="1"
                required
                value={pDuration}
                onChange={(e) => setPDuration(e.target.value)}
                className="med-input w-full h-11 px-3 text-xs tabular-nums"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(['easy', 'medium', 'hard'] as BacDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPDifficulty(d)}
                  className={`min-h-[34px] px-3 med-pill border text-xs font-bold cursor-pointer ${
                    pDifficulty === d
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {DIFFICULTY_LABELS[d]}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={pIsCorrected}
                onChange={(e) => setPIsCorrected(e.target.checked)}
                className="accent-[var(--emerald)] w-4 h-4"
              />
              <span>مصحح</span>
            </label>
          </div>

          <textarea
            value={pNotes}
            onChange={(e) => setPNotes(e.target.value)}
            placeholder="ملاحظات عن الموضوع أو النقاط التي ضاعت..."
            rows={2}
            className="med-input w-full p-2.5 text-xs resize-none"
          />

          {pFormError && (
            <p className="text-xs font-bold text-[var(--rose)]">{pFormError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPaperModalOpen(false)}
              className="min-h-[42px] px-4 med-pill border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="btn-glow-coral min-h-[42px] px-5 med-pill text-xs font-extrabold cursor-pointer"
            >
              حفظ المحاولة
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deletePaperTarget)}
        onClose={() => setDeletePaperTarget(null)}
        title="تأكيد حذف المحاولة"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            هل أنت متأكد من حذف محاولة البكالوريا هذه؟
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletePaperTarget(null)}
              className="min-h-[38px] px-4 med-pill border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletePaperTarget) onDeleteBacPaper(deletePaperTarget.id);
                setDeletePaperTarget(null);
              }}
              className="min-h-[38px] px-4 med-pill bg-[var(--rose)] text-white text-xs font-extrabold cursor-pointer"
            >
              حذف نهائي
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
