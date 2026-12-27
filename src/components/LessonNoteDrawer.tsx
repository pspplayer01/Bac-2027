import { Check, Clock, Eye, List, PenLine, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { NOTE_TAG_KEYS, NOTE_TAG_LABELS, SUBJECT_BY_ID, TRIMESTER_LABELS } from '../data/subjects';
import type { Lesson, NoteTag, ThemeId } from '../types';
import { MathText } from './MathText';
import { SlideDrawer } from './SlideDrawer';

interface LessonNoteDrawerProps {
  lesson: Lesson | null;
  theme: ThemeId;
  onClose: () => void;
  onUpdateLesson: (lessonId: string, patch: Partial<Lesson>) => void;
  onOpenFullDetails?: (lessonId: string) => void;
}

function formatSavedTime(iso?: string): string {
  if (!iso) return 'لم تُحفظ ملاحظة بعد';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'تم الحفظ تلقائياً';
  return d.toLocaleString('ar-DZ', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function LessonNoteDrawer({
  lesson,
  theme,
  onClose,
  onUpdateLesson,
  onOpenFullDetails,
}: LessonNoteDrawerProps) {
  const [previewMode, setPreviewMode] = useState(false);

  const subject = lesson ? SUBJECT_BY_ID.get(lesson.subjectId) : undefined;
  const tags = lesson?.noteTags ?? [];

  const handleToggleTag = (tag: NoteTag) => {
    if (!lesson) return;
    const next = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag];
    onUpdateLesson(lesson.id, {
      noteTags: next,
      noteUpdatedAt: new Date().toISOString(),
    });
  };

  const handleInsertBullet = () => {
    if (!lesson) return;
    const prefix = lesson.notes.length > 0 && !lesson.notes.endsWith('\n') ? '\n• ' : '• ';
    onUpdateLesson(lesson.id, {
      notes: `${lesson.notes}${prefix}`,
      noteUpdatedAt: new Date().toISOString(),
    });
    setPreviewMode(false);
  };

  return (
    <SlideDrawer
      open={lesson !== null}
      onClose={onClose}
      title={lesson?.title ?? ''}
      subtitle={
        lesson
          ? `ملاحظات الدرس · ${subject?.shortNameAr ?? ''} · ${TRIMESTER_LABELS[lesson.trimester]}`
          : ''
      }
    >
      {lesson && (
        <div className="space-y-5">
          {/* Quick Tag Chips */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold text-[var(--text-muted)]">تصنيفات سريعة</p>
            <div className="flex flex-wrap gap-2">
              {NOTE_TAG_KEYS.map((tag) => {
                const active = tags.includes(tag);
                const chipBg = active
                  ? tag === 'bac-trap'
                    ? 'var(--coral)'
                    : tag === 'key-rule'
                    ? theme === 'ghibli'
                      ? '#d99b38'
                      : 'var(--amber)'
                    : 'var(--accent)'
                  : 'var(--bg-subtle)';
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleTag(tag)}
                    className="h-8 px-3 med-pill text-xs font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer"
                    style={{
                      backgroundColor: chipBg,
                      color: active ? '#fff' : 'var(--text-secondary)',
                      borderColor: active ? 'transparent' : 'var(--border-color)',
                    }}
                  >
                    {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    <span>{NOTE_TAG_LABELS[tag]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toolbar: Edit / KaTeX Preview / Bullet */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => setPreviewMode(false)}
                  className={`px-3 py-1 text-xs font-bold med-pill inline-flex items-center gap-1 cursor-pointer ${
                    !previewMode
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <PenLine className="w-3.5 h-3.5" />
                  <span>تحرير</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode(true)}
                  className={`px-3 py-1 text-xs font-bold med-pill inline-flex items-center gap-1 cursor-pointer ${
                    previewMode
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>معاينة</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleInsertBullet}
                className="h-8 px-2.5 med-pill border border-[var(--border-color)] bg-[var(--bg-canvas)] text-[11px] font-bold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] inline-flex items-center gap-1 cursor-pointer"
              >
                <List className="w-3.5 h-3.5" />
                <span>نقطة جديدة</span>
              </button>
            </div>

            {previewMode ? (
              <div
                className="min-h-[200px] p-4 border border-[var(--border-color)] text-sm leading-relaxed whitespace-pre-wrap"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderRadius: 'var(--radius-inner)',
                }}
              >
                {lesson.notes.trim().length > 0 ? (
                  <MathText text={lesson.notes} />
                ) : (
                  <span className="text-[var(--text-muted)] text-xs">
                    لا توجد ملاحظة مكتوبة للمعاينة بعد.
                  </span>
                )}
              </div>
            ) : (
              <textarea
                rows={8}
                autoFocus
                value={lesson.notes}
                onChange={(e) =>
                  onUpdateLesson(lesson.id, {
                    notes: e.target.value,
                    noteUpdatedAt: new Date().toISOString(),
                  })
                }
                placeholder="ملاحظاتي للعودة إليها لاحقاً... يمكنك كتابة معادلات مثل $E = \Delta m \cdot c^2$"
                className="med-input w-full p-4 text-sm leading-relaxed resize-y"
              />
            )}

            {/* Auto-save timestamp + Clear button */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Clock className="w-3.5 h-3.5 text-[var(--emerald)]" />
                <span>آخر حفظ: {formatSavedTime(lesson.noteUpdatedAt)}</span>
              </span>
              {lesson.notes.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLesson(lesson.id, { notes: '', noteTags: [], noteUpdatedAt: undefined })
                  }
                  className="inline-flex items-center gap-1 font-bold text-[var(--text-muted)] hover:text-[var(--rose)] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>مسح الملاحظة</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed p-3 bg-[var(--bg-subtle)]/70 rounded-xl">
            يدعم المحرر المعادلات العلمية بصيغة <span dir="ltr" className="inline-block ltr-isolate font-mono">$...$</span> ويتم حفظها تلقائياً داخل جهازك وضمن النسخة الاحتياطية JSON.
          </p>

          {onOpenFullDetails && (
            <button
              type="button"
              onClick={() => {
                const id = lesson.id;
                onClose();
                onOpenFullDetails(id);
              }}
              className="w-full h-10 px-4 med-pill border border-[var(--border-color)] bg-[var(--bg-canvas)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
            >
              فتح سجل الأخطاء المتكررة والبطاقات المرتبطة ←
            </button>
          )}
        </div>
      )}
    </SlideDrawer>
  );
}
