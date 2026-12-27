import { AlertTriangle, CheckCircle2, Edit3, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MathText } from '../components/MathText';
import { Modal } from '../components/Modal';
import { SUBJECT_BY_ID, SUBJECTS } from '../data/subjects';
import type { Flashcard, Lesson } from '../types';
import { formatIntervalAr, isCardDue, previewSm2, type Sm2Rating } from '../utils/sm2';

interface FlashcardsViewProps {
  flashcards: Flashcard[];
  lessons: Lesson[];
  initialSubject: string;
  initialUnit: string;
  initialDueOnly: boolean;
  onRateCard: (cardId: string, rating: Sm2Rating) => void;
  onAddCard: (input: { subjectId: string; unit: string; front: string; back: string; weakSpot?: boolean }) => void;
  onUpdateCard: (cardId: string, patch: { subjectId: string; unit: string; front: string; back: string; weakSpot?: boolean }) => void;
  onDeleteCard: (cardId: string) => void;
  onResetDue: (subjectId: string) => void;
}

const RATINGS: { rating: Sm2Rating; label: string; key: string; bg: string; color: string }[] = [
  { rating: 0, label: 'إعادة', key: '1', bg: 'var(--rose-soft)', color: 'var(--rose)' },
  { rating: 3, label: 'صعب', key: '2', bg: 'var(--coral-soft)', color: 'var(--coral)' },
  { rating: 4, label: 'جيد', key: '3', bg: 'var(--accent-soft)', color: 'var(--accent)' },
  { rating: 5, label: 'سهل', key: '4', bg: 'var(--emerald-soft)', color: 'var(--emerald)' },
];

export function FlashcardsView({
  flashcards,
  lessons,
  initialSubject,
  initialUnit,
  initialDueOnly,
  onRateCard,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
  onResetDue,
}: FlashcardsViewProps) {
  const [mode, setMode] = useState<'study' | 'deck'>('study');
  const [subjectFilter, setSubjectFilter] = useState(initialSubject);
  const [unitFilter, setUnitFilter] = useState(initialUnit);
  const [dueOnly, setDueOnly] = useState(initialDueOnly);
  const [weakOnly, setWeakOnly] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [freeIdx, setFreeIdx] = useState(0);
  const [search, setSearch] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Flashcard | null>(null);
  const [fSubject, setFSubject] = useState(SUBJECTS[0].id);
  const [fUnit, setFUnit] = useState('');
  const [fFront, setFFront] = useState('');
  const [fBack, setFBack] = useState('');
  const [fWeak, setFWeak] = useState(false);

  useEffect(() => {
    setSubjectFilter(initialSubject);
    setUnitFilter(initialUnit);
    setDueOnly(initialDueOnly);
    setFreeIdx(0);
    setFlipped(false);
  }, [initialSubject, initialUnit, initialDueOnly]);

  const units = useMemo(() => {
    const s = new Set<string>();
    flashcards.filter((c) => subjectFilter === 'all' || c.subjectId === subjectFilter).forEach((c) => c.unit && s.add(c.unit));
    if (subjectFilter !== 'all') {
      lessons.filter((l) => l.subjectId === subjectFilter).forEach((l) => s.add(l.unit));
    }
    return Array.from(s);
  }, [flashcards, lessons, subjectFilter]);

  const deck = useMemo(
    () =>
      flashcards
        .filter((c) => {
          if (subjectFilter !== 'all' && c.subjectId !== subjectFilter) return false;
          if (unitFilter !== 'all' && c.unit !== unitFilter) return false;
          if (weakOnly && !c.weakSpot) return false;
          return true;
        })
        .sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt)),
    [flashcards, subjectFilter, unitFilter, weakOnly]
  );

  const dueDeck = useMemo(() => deck.filter((c) => isCardDue(c)), [deck]);
  const queue = dueOnly ? dueDeck : deck;
  const activeCard = queue.length > 0 ? (dueOnly ? queue[0] : queue[freeIdx % queue.length]) : null;
  const previews = activeCard ? previewSm2(activeCard) : null;

  const manageList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return deck;
    return deck.filter((c) => c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q));
  }, [deck, search]);

  useEffect(() => {
    setFlipped(false);
  }, [activeCard?.id, subjectFilter, unitFilter, dueOnly, weakOnly]);

  const handleRate = useCallback(
    (rating: Sm2Rating) => {
      if (!activeCard) return;
      onRateCard(activeCard.id, rating);
      setReviewed((n) => n + 1);
      setFlipped(false);
      if (!dueOnly) setFreeIdx((i) => (i + 1) % Math.max(1, queue.length));
    },
    [activeCard, onRateCard, dueOnly, queue.length]
  );

  useEffect(() => {
    if (mode !== 'study' || !activeCard || modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((p) => !p);
      } else if (flipped) {
        if (e.key === '1') handleRate(0);
        if (e.key === '2') handleRate(3);
        if (e.key === '3') handleRate(4);
        if (e.key === '4') handleRate(5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, activeCard, flipped, modalOpen, handleRate]);

  const openAdd = () => {
    setEditing(null);
    const subj = subjectFilter === 'all' ? SUBJECTS[0].id : subjectFilter;
    setFSubject(subj);
    setFUnit(unitFilter !== 'all' ? unitFilter : lessons.find((l) => l.subjectId === subj)?.unit ?? '');
    setFFront('');
    setFBack('');
    setFWeak(false);
    setModalOpen(true);
  };

  const openEdit = (card: Flashcard) => {
    setEditing(card);
    setFSubject(card.subjectId);
    setFUnit(card.unit);
    setFFront(card.front);
    setFBack(card.back);
    setFWeak(Boolean(card.weakSpot));
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fFront.trim() || !fBack.trim()) return;
    const payload = { subjectId: fSubject, unit: fUnit.trim() || 'مفاهيم عامة', front: fFront.trim(), back: fBack.trim(), weakSpot: fWeak };
    if (editing) onUpdateCard(editing.id, payload);
    else onAddCard(payload);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5 view-spring">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">استوديو البطاقات التعليمية (SM-2)</h1>
          <p className="text-sm text-[var(--text-secondary)]">استرجاع نشط بمعادلات KaTeX — استخدم Space للقلب والأرقام 1–4 للتقييم.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 med-pill bg-[var(--bg-surface)] border border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => setMode('study')}
              className={`px-3.5 py-1.5 text-xs font-bold med-pill cursor-pointer ${
                mode === 'study' ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              الدراسة ({queue.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('deck')}
              className={`px-3.5 py-1.5 text-xs font-bold med-pill cursor-pointer ${
                mode === 'deck' ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              المجموعة ({deck.length})
            </button>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="h-10 px-4 med-pill bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>بطاقة جديدة</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="med-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="المادة"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setUnitFilter('all');
              setFreeIdx(0);
            }}
            className="med-input h-10 px-3 text-xs font-bold"
          >
            <option value="all">كل المواد</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>{s.shortNameAr}</option>
            ))}
          </select>

          <select
            aria-label="الوحدة"
            value={unitFilter}
            onChange={(e) => {
              setUnitFilter(e.target.value);
              setFreeIdx(0);
            }}
            className="med-input h-10 px-3 text-xs font-bold max-w-[260px]"
          >
            <option value="all">كل الوحدات</option>
            {units.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setDueOnly((p) => !p)}
            className={`h-10 px-3.5 med-pill text-xs font-bold border cursor-pointer ${
              dueOnly ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]' : 'border-[var(--border-color)] text-[var(--text-secondary)]'
            }`}
          >
            المستحقة اليوم ({dueDeck.length})
          </button>

          <button
            type="button"
            onClick={() => setWeakOnly((p) => !p)}
            className={`h-10 px-3.5 med-pill text-xs font-bold border inline-flex items-center gap-1 cursor-pointer ${
              weakOnly ? 'bg-[var(--coral-soft)] text-[var(--coral)] border-[var(--coral)]' : 'border-[var(--border-color)] text-[var(--text-secondary)]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>نقاط ضعف</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetDue(subjectFilter);
            setDueOnly(true);
            setReviewed(0);
            setFreeIdx(0);
          }}
          className="h-9 px-3 med-pill text-xs font-bold text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>إعادة جدولة اليوم</span>
        </button>
      </div>

      {mode === 'study' ? (
        <div className="max-w-3xl mx-auto space-y-5">
          {activeCard ? (
            <>
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] tabular-nums">
                <span>
                  {SUBJECT_BY_ID.get(activeCard.subjectId)?.shortNameAr} · <bdi>{activeCard.unit}</bdi>
                </span>
                <span>أُنجز {reviewed} · متبقي {queue.length}</span>
              </div>

              <div className="flip-stage">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setFlipped((p) => !p)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setFlipped((p) => !p);
                    }
                  }}
                  className={`flip-inner min-h-[290px] sm:min-h-[320px] cursor-pointer ${flipped ? 'is-flipped' : ''}`}
                >
                  <div className="flip-face med-card absolute inset-0 p-7 sm:p-10 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
                      <span>السؤال / المفهوم</span>
                      {activeCard.weakSpot && <span className="text-[var(--coral)]">نقطة ضعف</span>}
                    </div>
                    <div className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-relaxed text-center my-auto py-3 whitespace-pre-line">
                      <MathText text={activeCard.front} />
                    </div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)] text-center">
                      اضغط على البطاقة أو Space لإظهار الإجابة
                    </p>
                  </div>

                  <div className="flip-face flip-back med-card absolute inset-0 p-7 sm:p-10 flex flex-col justify-between overflow-y-auto">
                    <span className="text-xs font-bold text-[var(--accent)]">الإجابة / القاعدة العلمية</span>
                    <div className="text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-relaxed text-right my-auto py-3 whitespace-pre-line">
                      <MathText text={activeCard.back} />
                    </div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)] text-center">
                      قيّم تذكّرك بالأسفل (1–4)
                    </p>
                  </div>
                </div>
              </div>

              {!flipped ? (
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="w-full h-12 med-pill bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-sm font-extrabold cursor-pointer"
                >
                  إظهار الإجابة (Space)
                </button>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {RATINGS.map((r) => (
                    <button
                      key={r.rating}
                      type="button"
                      onClick={() => handleRate(r.rating)}
                      className="h-16 flex flex-col items-center justify-center gap-0.5 font-extrabold transition-transform hover:-translate-y-0.5 cursor-pointer"
                      style={{ backgroundColor: r.bg, color: r.color, borderRadius: 'var(--radius-inner)' }}
                    >
                      <span className="text-sm">{r.label}</span>
                      <span className="text-[11px] opacity-85 num-theme">
                        {previews?.[r.rating]} ({r.key})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="med-card p-10 text-center space-y-3">
              <CheckCircle2 className="w-11 h-11 mx-auto" style={{ color: 'var(--emerald)' }} />
              <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
                {deck.length === 0 ? 'لا توجد بطاقات مطابقة' : 'أنهيت جميع البطاقات المستحقة الآن!'}
              </h2>
              <div className="flex justify-center gap-2.5 pt-2">
                {deck.length > 0 && dueOnly && (
                  <button
                    type="button"
                    onClick={() => setDueOnly(false)}
                    className="h-10 px-5 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold cursor-pointer"
                  >
                    مراجعة حرة ({deck.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={openAdd}
                  className="h-10 px-5 med-pill border border-[var(--border-color)] text-xs font-bold cursor-pointer"
                >
                  إضافة بطاقة
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <section className="med-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">إدارة المجموعة ({manageList.length})</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث..."
                className="med-input w-full h-9 pr-9 pl-3 text-xs"
              />
            </div>
          </div>
          <ul className="divide-y divide-[var(--border-color)]">
            {manageList.map((c) => {
              const due = isCardDue(c);
              return (
                <li key={c.id} className="p-4 sm:px-5 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[var(--text-muted)]">
                      <span className="text-[var(--accent)]">{SUBJECT_BY_ID.get(c.subjectId)?.shortNameAr}</span>
                      <span>·</span>
                      <span><bdi>{c.unit}</bdi></span>
                      <span>·</span>
                      <span style={{ color: due ? 'var(--coral)' : 'var(--emerald)' }}>
                        {due ? 'مستحقة الآن' : `بعد ${formatIntervalAr(c.intervalDays)}`}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[var(--text-primary)]"><MathText text={c.front} /></p>
                    <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line"><MathText text={c.back} /></p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openEdit(c)} aria-label="تعديل" className="w-8 h-8 med-pill inline-flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => onDeleteCard(c.id)} aria-label="حذف" className="w-8 h-8 med-pill inline-flex items-center justify-center hover:bg-[var(--rose-soft)] hover:text-[var(--rose)] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Deck Builder Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل البطاقة' : 'بطاقة تعليمية جديدة'} maxWidthClass="max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-secondary)]">المادة</span>
              <select value={fSubject} onChange={(e) => setFSubject(e.target.value)} className="med-input w-full h-10 px-3 text-sm">
                {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-secondary)]">الوحدة</span>
              <input type="text" value={fUnit} onChange={(e) => setFUnit(e.target.value)} className="med-input w-full h-10 px-3 text-sm" />
            </label>
          </div>
          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[var(--text-secondary)]">السؤال (يدعم $...$ و $$...$$)</span>
            <textarea rows={3} value={fFront} onChange={(e) => setFFront(e.target.value)} required className="med-input w-full p-3 text-sm" />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[var(--text-secondary)]">الإجابة</span>
            <textarea rows={4} value={fBack} onChange={(e) => setFBack(e.target.value)} required className="med-input w-full p-3 text-sm" />
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] cursor-pointer">
            <input type="checkbox" checked={fWeak} onChange={(e) => setFWeak(e.target.checked)} className="accent-[var(--coral)]" />
            <span>وسم البطاقة كنقطة ضعف</span>
          </label>
          {(fFront.includes('$') || fBack.includes('$')) && (
            <div className="p-3.5 bg-[var(--bg-subtle)] space-y-1.5" style={{ borderRadius: 'var(--radius-inner)' }}>
              <p className="text-[11px] font-bold text-[var(--text-muted)]">معاينة KaTeX</p>
              {fFront && <p className="text-sm font-bold"><MathText text={fFront} /></p>}
              {fBack && <p className="text-xs text-[var(--text-secondary)]"><MathText text={fBack} /></p>}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="h-10 px-4 med-pill border border-[var(--border-color)] text-sm font-bold cursor-pointer">إلغاء</button>
            <button type="submit" className="h-10 px-5 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-bold cursor-pointer">{editing ? 'حفظ' : 'إضافة'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
