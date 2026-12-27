import {
  Bell,
  BookOpen,
  ClipboardList,
  CornerDownLeft,
  FilePlus2,
  FileText,
  Layers,
  Maximize2,
  Palette,
  Play,
  Search,
  Timer,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SUBJECT_BY_ID } from '../data/subjects';
import type { Lesson, MedHubState, NavModule, ThemeId } from '../types';

interface CommandItem {
  id: string;
  group: 'actions' | 'lessons';
  title: string;
  subtitle: string;
  keywords: string;
  icon: typeof Search;
  accent?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  state: MedHubState;
  onNavigate: (mod: NavModule) => void;
  onResumeLast: () => void;
  onOpenLauncher: () => void;
  onOpenDeskMode: () => void;
  onOpenNoteForActive: () => void;
  onJumpToLesson: (lesson: Lesson) => void;
  onOpenTrainingSubTab: (sub: 'mistakes' | 'papers') => void;
  onChangeTheme: (theme: ThemeId) => void;
}

const THEME_CYCLE: ThemeId[] = ['pastel', 'ghibli', '8bit', 'fuji8bit'];

function fuzzyMatch(haystack: string, needle: string): boolean {
  if (!needle) return true;
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase().trim();
  if (h.includes(n)) return true;
  const tokens = n.split(/\s+/).filter(Boolean);
  return tokens.every((t) => h.includes(t));
}

export function CommandPalette({
  open,
  onClose,
  state,
  onNavigate,
  onResumeLast,
  onOpenLauncher,
  onOpenDeskMode,
  onOpenNoteForActive,
  onJumpToLesson,
  onOpenTrainingSubTab,
  onChangeTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else if (previousFocusRef.current) {
      const el = previousFocusRef.current;
      previousFocusRef.current = null;
      window.setTimeout(() => el.focus?.(), 20);
    }
  }, [open]);

  const actions = useMemo<CommandItem[]>(() => {
    const nextTheme = THEME_CYCLE[(THEME_CYCLE.indexOf(state.settings.theme) + 1) % THEME_CYCLE.length];
    const nextThemeLabel =
      nextTheme === 'pastel' ? 'باستيل هادئ' : nextTheme === 'ghibli' ? 'غيبلي' : 'بكسل 8-Bit';
    return [
      {
        id: 'act-curriculum',
        group: 'actions',
        title: 'فتح متتبع الدروس',
        subtitle: 'كل المواد والوحدات الرسمية 2026/2027',
        keywords: 'متتبع الدروس المنهاج المواد وحدات curriculum',
        icon: BookOpen,
        run: () => onNavigate('curriculum'),
      },
      {
        id: 'act-resume',
        group: 'actions',
        title: 'متابعة آخر درس',
        subtitle: 'العودة مباشرة لآخر حصة دراسية نشطة',
        keywords: 'متابعة استئناف آخر درس resume',
        icon: Play,
        run: onResumeLast,
      },
      {
        id: 'act-focus-start',
        group: 'actions',
        title: 'بدء جلسة تركيز',
        subtitle: 'فتح مُطلق الجلسة واختيار المدة والمادة',
        keywords: 'بدء جلسة تركيز مؤقت بومودورو focus',
        icon: Timer,
        run: onOpenLauncher,
      },
      {
        id: 'act-desk',
        group: 'actions',
        title: 'فتح وضع الطاولة',
        subtitle: 'شاشة المكتب الكاملة (تركيز / متابعة / هدوء)',
        keywords: 'وضع الطاولة زن هدوء desk',
        icon: Maximize2,
        run: onOpenDeskMode,
      },
      {
        id: 'act-flashcards',
        group: 'actions',
        title: 'مراجعة البطاقات المستحقة',
        subtitle: 'نظام التكرار المتباعد SM-2',
        keywords: 'البطاقات مراجعة حفظ sm2 flashcards',
        icon: Layers,
        run: () => onNavigate('flashcards'),
      },
      {
        id: 'act-note',
        group: 'actions',
        title: 'إضافة ملاحظة',
        subtitle: 'فتح دفتر ملاحظات الدرس الحالي',
        keywords: 'ملاحظة إضافة تدوين قانون note',
        icon: FileText,
        run: onOpenNoteForActive,
      },
      {
        id: 'act-incomplete',
        group: 'actions',
        title: 'عرض الوحدات غير المكتملة',
        subtitle: 'فتح مركز التنبيهات والتقدم',
        keywords: 'الوحدات غير المكتملة تنبيهات تقدم notifications',
        icon: Bell,
        run: () => onNavigate('notifications'),
      },
      {
        id: 'act-theme',
        group: 'actions',
        title: `تغيير السمة إلى ${nextThemeLabel}`,
        subtitle: 'تبديل المظهر والجو البصري فورًا',
        keywords: 'سمة مظهر ثيم خلفية ألوان theme',
        icon: Palette,
        run: () => onChangeTheme(nextTheme),
      },
      {
        id: 'act-mistakes',
        group: 'actions',
        title: 'فتح دفتر الأخطاء',
        subtitle: 'بنك نقاطي الضائعة وتحويل الأخطاء لبطاقات',
        keywords: 'دفتر الأخطاء خطأ تصحيح تدريب mistakes',
        icon: ClipboardList,
        run: () => onOpenTrainingSubTab('mistakes'),
      },
      {
        id: 'act-bac-paper',
        group: 'actions',
        title: 'إضافة موضوع باك',
        subtitle: 'تسجيل محاولة جديدة في بنك مواضيع البكالوريا',
        keywords: 'موضوع باك بكالوريا حوليات إضافة paper',
        icon: FilePlus2,
        run: () => onOpenTrainingSubTab('papers'),
      },
    ];
  }, [
    state.settings.theme,
    onNavigate,
    onResumeLast,
    onOpenLauncher,
    onOpenDeskMode,
    onOpenNoteForActive,
    onOpenTrainingSubTab,
    onChangeTheme,
  ]);

  const results = useMemo<CommandItem[]>(() => {
    const q = query.trim();
    const matchedActions = actions.filter((a) => fuzzyMatch(`${a.title} ${a.subtitle} ${a.keywords}`, q));
    if (!q) return matchedActions;

    const matchedLessons: CommandItem[] = state.lessons
      .filter((l) => {
        const subj = SUBJECT_BY_ID.get(l.subjectId);
        return fuzzyMatch(`${l.title} ${l.unit} ${subj?.nameAr ?? ''} ${subj?.shortNameAr ?? ''}`, q);
      })
      .slice(0, 12)
      .map((l) => {
        const subj = SUBJECT_BY_ID.get(l.subjectId);
        return {
          id: `lesson-${l.id}`,
          group: 'lessons',
          title: l.title,
          subtitle: `${subj?.shortNameAr ?? ''} • ${l.unit}`,
          keywords: '',
          icon: BookOpen,
          accent: subj?.color,
          run: () => onJumpToLesson(l),
        };
      });

    return [...matchedActions, ...matchedLessons];
  }, [actions, query, state.lessons, onJumpToLesson]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const executeItem = (item: CommandItem | undefined) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeItem(results[activeIdx]);
    }
  };

  const actionResults = results.filter((r) => r.group === 'actions');
  const lessonResults = results.filter((r) => r.group === 'lessons');

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center pt-[10vh] px-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="لوحة الأوامر السريعة"
      onClick={onClose}
    >
      <div
        className="med-modal-surface w-full max-w-[640px] overflow-hidden flex flex-col max-h-[76vh]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-color)]">
          <Search className="w-5 h-5 text-[var(--accent)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن درس، وحدة، أو أمر سريع..."
            className="flex-1 bg-transparent text-sm font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd
            dir="ltr"
            className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-md bg-[var(--bg-subtle)] border border-[var(--border-color)] text-[var(--text-muted)]"
          >
            Esc
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="w-8 h-8 med-pill hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="overflow-y-auto p-2 space-y-3">
          {results.length === 0 ? (
            <p className="text-xs font-bold text-[var(--text-muted)] text-center py-8">
              لا توجد نتائج مطابقة لـ «{query}».
            </p>
          ) : (
            <>
              {actionResults.length > 0 && (
                <div className="space-y-1">
                  <p className="px-3 py-1 text-[10.5px] font-extrabold text-[var(--text-muted)]">
                    إجراءات سريعة
                  </p>
                  {actionResults.map((item) => {
                    const globalIdx = results.indexOf(item);
                    const active = globalIdx === activeIdx;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIdx(globalIdx)}
                        onClick={() => executeItem(item)}
                        className={`w-full min-h-[46px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-right cursor-pointer transition-colors ${
                          active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-color)] inline-flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 text-[var(--accent)]" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] font-semibold text-[var(--text-muted)] truncate">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>
                        {active && <CornerDownLeft className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {lessonResults.length > 0 && (
                <div className="space-y-1">
                  <p className="px-3 py-1 text-[10.5px] font-extrabold text-[var(--text-muted)]">
                    دروس المنهاج الرسمي
                  </p>
                  {lessonResults.map((item) => {
                    const globalIdx = results.indexOf(item);
                    const active = globalIdx === activeIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIdx(globalIdx)}
                        onClick={() => executeItem(item)}
                        className={`w-full min-h-[46px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-right cursor-pointer transition-colors ${
                          active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.accent ?? 'var(--accent)' }}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] font-semibold text-[var(--text-muted)] truncate">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>
                        {active && <CornerDownLeft className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 border-t border-[var(--border-color)] flex items-center justify-between text-[10.5px] font-bold text-[var(--text-muted)]">
          <span>استخدم الأسهم ↑↓ للتنقل و Enter للتنفيذ</span>
          <span dir="ltr" className="ltr-isolate">Ctrl+K / Cmd+K</span>
        </div>
      </div>
    </div>
  );
}
