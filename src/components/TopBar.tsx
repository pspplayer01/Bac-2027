import {
  Bell,
  BellOff,
  Calendar,
  Download,
  Menu,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SUBJECT_BY_ID } from '../data/subjects';
import type {
  AmbientWeather,
  Flashcard,
  Lesson,
  MedHubState,
  StartupPreference,
  ThemeId,
} from '../types';
import { downloadJsonFile, exportBackupJson, isPixelTheme, parseBackupJson } from '../utils/storage';
import { WeatherTogglePill } from './AmbientParticlesOverlay';
import { BrandCrest } from './BrandCrest';
import { ThemeThumbnailPreview } from './LivingLandscape';

interface TopBarProps {
  state: MedHubState;
  unreadCount: number;
  totalAlertsCount: number;
  onGoHome: () => void;
  onOpenMobileMenu: () => void;
  onOpenLauncher: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onChangeAmbientWeather?: (weather: AmbientWeather) => void;
  onToggleOledBlack: () => void;
  onChangeStartupPreference: (pref: StartupPreference) => void;
  onChangeOledDim: (dim: number) => void;
  onOpenNotifications: () => void;
  onClearAllNotifications: () => void;
  onRestoreAllNotifications: () => void;
  onOpenFullSettings: () => void;
  onOpenCommandPalette?: () => void;
  onImportState: (next: MedHubState) => void;
  onJumpLesson: (lesson: Lesson) => void;
  onJumpFlashcard: (card: Flashcard) => void;
}

const THEME_OPTIONS: { id: ThemeId; title: string }[] = [
  { id: 'pastel', title: 'باستيل هادئ' },
  { id: 'ghibli', title: 'غيبلي' },
  { id: '8bit', title: 'بكسل' },
  { id: 'fuji8bit', title: 'فوجي بكسل' },
];

const STARTUP_OPTIONS: { id: StartupPreference; label: string }[] = [
  { id: 'ask', label: 'اسألني ماذا أريد أن أدرس' },
  { id: 'resume', label: 'متابعة آخر حصة' },
  { id: 'dashboard', label: 'لوحة التحكم مباشرة' },
  { id: 'desk', label: 'وضع الطاولة' },
];

export function TopBar({
  state,
  unreadCount,
  totalAlertsCount,
  onGoHome,
  onOpenMobileMenu,
  onOpenLauncher,
  onChangeTheme,
  onChangeAmbientWeather,
  onToggleOledBlack,
  onChangeStartupPreference,
  onChangeOledDim,
  onOpenNotifications,
  onClearAllNotifications,
  onRestoreAllNotifications,
  onOpenFullSettings,
  onOpenCommandPalette,
  onImportState,
  onJumpLesson,
  onJumpFlashcard,
}: TopBarProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pendingImport, setPendingImport] = useState<MedHubState | null>(null);
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const isDark = state.settings.colorMode === 'dark' || isPixelTheme(state.settings.theme);
  const activeSubject = state.activeSession
    ? SUBJECT_BY_ID.get(state.activeSession.subjectId)
    : undefined;

  const formattedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('ar-DZ', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }).format(new Date());
    } catch {
      return '';
    }
  }, []);

  useEffect(() => {
    if (!popoverOpen && !bellOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
        setBellOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopoverOpen(false);
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [popoverOpen, bellOpen]);

  const trimmed = query.trim().toLowerCase();
  const matchedLessons = useMemo(() => {
    if (!trimmed) return [];
    return state.lessons
      .filter(
        (l) =>
          l.title.toLowerCase().includes(trimmed) ||
          l.unit.toLowerCase().includes(trimmed) ||
          l.notes.toLowerCase().includes(trimmed) ||
          (SUBJECT_BY_ID.get(l.subjectId)?.nameAr.toLowerCase().includes(trimmed) ?? false)
      )
      .slice(0, 4);
  }, [state.lessons, trimmed]);

  const matchedCards = useMemo(() => {
    if (!trimmed) return [];
    return state.flashcards
      .filter(
        (c) =>
          c.front.toLowerCase().includes(trimmed) ||
          c.back.toLowerCase().includes(trimmed) ||
          c.unit.toLowerCase().includes(trimmed)
      )
      .slice(0, 3);
  }, [state.flashcards, trimmed]);

  const handleExport = () => {
    const json = exportBackupJson(state);
    downloadJsonFile(json, `bac-2027-study-hub-${new Date().toISOString().slice(0, 10)}.json`);
    setBackupMsg({ kind: 'ok', text: 'تم تنزيل النسخة الاحتياطية.' });
    window.setTimeout(() => setBackupMsg(null), 2600);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseBackupJson(text);
      if (!res.ok) {
        setBackupMsg({ kind: 'err', text: res.error });
        window.setTimeout(() => setBackupMsg(null), 3000);
      } else {
        setPendingImport(res.data);
      }
    } catch {
      setBackupMsg({ kind: 'err', text: 'تعذر قراءة الملف.' });
      window.setTimeout(() => setBackupMsg(null), 3000);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const confirmPendingImport = () => {
    if (!pendingImport) return;
    onImportState(pendingImport);
    setPendingImport(null);
    setBackupMsg({ kind: 'ok', text: 'تمت استعادة البيانات.' });
    window.setTimeout(() => setBackupMsg(null), 2600);
  };

  return (
    <header className="glass-topbar sticky top-0 z-30 h-[56px] w-full shrink-0">
      <div className="max-w-[1600px] mx-auto h-full px-3 sm:px-5 flex items-center justify-between gap-2.5">
        {/* Right Zone (RTL Start): Mobile Drawer Trigger + Brand Crest + Active Session Pill */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="فتح القائمة الجانبية"
            className="lg:hidden w-9 h-9 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="BAC 2027 Study Hub — الرئيسية"
            className="inline-flex items-center gap-2 cursor-pointer group shrink-0"
          >
            <BrandCrest
              theme={state.settings.theme}
              className="w-8 h-8 transition-transform group-hover:scale-105"
            />
            <span
              dir="ltr"
              className="hidden sm:inline text-[14px] font-extrabold tracking-wide text-[var(--text-primary)]"
            >
              BAC 2027 • Study Hub
            </span>
          </button>

          {activeSubject && (
            <button
              type="button"
              onClick={onOpenLauncher}
              title="تبديل حصة الدراسة الحالية"
              className="hidden md:inline-flex items-center gap-2 min-h-[34px] px-3 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: activeSubject.color,
                  boxShadow: `0 0 8px ${activeSubject.color}`,
                }}
              />
              <span className="text-[var(--text-muted)]">تدرس الآن:</span>
              <span>{activeSubject.shortNameAr}</span>
            </button>
          )}
        </div>

        {/* Left Zone (RTL End): Weather Toggle + Slim Date + Bell + Search/Settings */}
        <div className="flex items-center gap-2 shrink-0" ref={controlsRef}>
          {onChangeAmbientWeather && (
            <div className="hidden md:inline-flex">
              <WeatherTogglePill
                value={state.settings.ambientWeather ?? 'off'}
                onChange={onChangeAmbientWeather}
                compact
              />
            </div>
          )}

          {formattedDate && (
            <div className="hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-3 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--text-secondary)]">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="whitespace-nowrap">{formattedDate}</span>
            </div>
          )}

          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="بحث سريع (Ctrl+K)"
              aria-label="فتح لوحة الأوامر السريعة"
              className="min-h-[38px] px-2.5 sm:px-3 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4 text-[var(--accent)]" />
              <kbd dir="ltr" className="hidden md:inline text-[10px] font-bold text-[var(--text-muted)]">
                Ctrl+K
              </kbd>
            </button>
          )}

          {/* Notification Bell with Quick Clear-All Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setPopoverOpen(false);
                setBellOpen((v) => !v);
              }}
              aria-expanded={bellOpen}
              aria-label={`مركز التنبيهات (${unreadCount} إشعار غير مقروء)`}
              className={`relative w-[38px] h-[38px] med-pill border inline-flex items-center justify-center cursor-pointer transition-colors ${
                bellOpen
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                  : 'bg-[var(--bg-subtle)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Bell className="w-[17px] h-[17px]" />
              {unreadCount > 0 && (
                <span
                  dir="ltr"
                  className="tabular-nums absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-extrabold leading-none flex items-center justify-center"
                  style={{
                    background: 'linear-gradient(135deg, #fb7185 0%, #ef4444 100%)',
                    boxShadow: '0 0 10px rgba(244, 63, 94, 0.72)',
                  }}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="med-modal-surface absolute left-0 mt-2 w-[min(290px,calc(100vw-1.5rem))] p-3.5 z-50 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[var(--text-primary)]">
                    التنبيهات
                  </span>
                  <span
                    dir="ltr"
                    className="text-[11px] font-bold text-[var(--text-muted)] tabular-nums"
                  >
                    {unreadCount} / {totalAlertsCount}
                  </span>
                </div>

                {unreadCount > 0 ? (
                  <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                    لديك {unreadCount} وحدة غير مكتملة. يمكنك مسح الشارة مع بقائها جميعاً داخل تبويب التنبيهات.
                  </p>
                ) : totalAlertsCount > 0 ? (
                  <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                    تم مسح جميع الإشعارات، ولا تزال {totalAlertsCount} وحدات محفوظة داخل تبويب التقدم والتنبيهات.
                  </p>
                ) : (
                  <p className="text-[11.5px] text-[var(--emerald)] font-bold">
                    ممتاز! لا توجد وحدات غير مكتملة حالياً.
                  </p>
                )}

                <div className="space-y-1.5">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllNotifications();
                        setBellOpen(false);
                      }}
                      className="w-full min-h-[38px] px-3 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <BellOff className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>مسح الكل (مع الإبقاء في التبويب)</span>
                    </button>
                  )}

                  {unreadCount < totalAlertsCount && (
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreAllNotifications();
                        setBellOpen(false);
                      }}
                      className="w-full min-h-[36px] px-3 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text-secondary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>إعادة التذكير بالكل</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      onOpenNotifications();
                    }}
                    className="w-full min-h-[38px] px-3 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>فتح تبويب التنبيهات</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Search & Quick Settings Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setBellOpen(false);
                setPopoverOpen((v) => !v);
              }}
              aria-expanded={popoverOpen}
              aria-label="البحث والإعدادات السريعة"
              className={`w-[38px] h-[38px] med-pill border inline-flex items-center justify-center cursor-pointer transition-colors ${
                popoverOpen
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                  : 'bg-[var(--bg-subtle)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Settings className="w-[17px] h-[17px]" />
            </button>

            {popoverOpen && (
              <div className="med-modal-surface absolute left-0 mt-2 w-[min(350px,calc(100vw-1.5rem))] p-4 z-50 space-y-4">
                {/* Search */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="ابحث في الدروس أو الملاحظات أو البطاقات..."
                      className="med-input w-full h-10 pr-9 pl-8 text-xs"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="مسح البحث"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {trimmed && (
                    <div className="max-h-48 overflow-y-auto space-y-1 pt-1">
                      {matchedLessons.length === 0 && matchedCards.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)] text-center py-2">
                          لا توجد نتائج مطابقة.
                        </p>
                      ) : (
                        <>
                          {matchedLessons.map((l) => (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => {
                                onJumpLesson(l);
                                setPopoverOpen(false);
                                setQuery('');
                              }}
                              className="w-full text-right p-2 rounded-xl hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
                            >
                              <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                                {l.title}
                              </p>
                              <p className="text-[10.5px] text-[var(--text-muted)]">
                                {SUBJECT_BY_ID.get(l.subjectId)?.shortNameAr} • {l.unit}
                              </p>
                            </button>
                          ))}
                          {matchedCards.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                onJumpFlashcard(c);
                                setPopoverOpen(false);
                                setQuery('');
                              }}
                              className="w-full text-right p-2 rounded-xl hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
                            >
                              <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                                {c.front}
                              </p>
                              <p className="text-[10.5px] text-[var(--accent)]">بطاقة ذكية</p>
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Theme Preview Thumbnails */}
                <div className="space-y-2 pt-3 border-t border-[var(--border-color)]">
                  <span className="text-xs font-bold text-[var(--text-secondary)] block">
                    المظهر والخلفيات
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {THEME_OPTIONS.map((t) => {
                      const active = state.settings.theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onChangeTheme(t.id)}
                          className={`p-1.5 border text-center cursor-pointer transition-all ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]'
                          }`}
                          style={{ borderRadius: '10px' }}
                        >
                          <div className="h-8 rounded-md overflow-hidden mb-1">
                            <ThemeThumbnailPreview
                              theme={t.id}
                              customWallpaper={state.settings.customWallpapers?.[t.id]}
                            />
                          </div>
                          <span className="text-[10px] font-bold text-[var(--text-primary)] block truncate">
                            {t.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* OLED + Dimmer */}
                {isDark && (
                  <div className="space-y-2.5 pt-3 border-t border-[var(--border-color)]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-secondary)]">
                        وضع OLED الأسود النقي
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={state.settings.oledBlack}
                        onClick={onToggleOledBlack}
                        className={`px-3 min-h-[30px] med-pill text-[11px] font-bold cursor-pointer ${
                          state.settings.oledBlack
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-color)]'
                        }`}
                      >
                        {state.settings.oledBlack ? 'مفعّل' : 'إيقاف'}
                      </button>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)]">
                        <span>تعتيم الشاشة</span>
                        <span dir="ltr" className="tabular-nums text-[var(--accent)]">
                          {state.settings.oledDim}%
                        </span>
                      </div>
                      <input
                        type="range"
                        dir="ltr"
                        min={0}
                        max={70}
                        step={5}
                        aria-label="تعتيم الشاشة"
                        value={state.settings.oledDim}
                        onChange={(e) => onChangeOledDim(Number(e.target.value))}
                        className="w-full accent-[var(--accent)] cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {/* Startup Preference */}
                <div className="space-y-1.5 pt-3 border-t border-[var(--border-color)]">
                  <span className="text-xs font-bold text-[var(--text-secondary)] block">
                    عند فتح التطبيق
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STARTUP_OPTIONS.map((opt) => {
                      const active = state.settings.startupPreference === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeStartupPreference(opt.id)}
                          className={`min-h-[34px] px-2.5 text-[10.5px] font-bold border cursor-pointer transition-colors ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                          }`}
                          style={{ borderRadius: '10px' }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Backup & Full Settings */}
                <div className="space-y-2 pt-3 border-t border-[var(--border-color)]">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleExport}
                      className="min-h-[36px] px-2.5 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تصدير</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="min-h-[36px] px-2.5 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>استيراد</span>
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImport}
                      className="hidden"
                    />
                  </div>
                  {pendingImport && (
                    <div className="p-2.5 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose-soft)]/40 space-y-2">
                      <p className="text-[11px] font-bold text-[var(--text-primary)] leading-snug">
                        سيتم استبدال بياناتك المحلية الحالية بالملف المستورد. هل تريد المتابعة؟
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={confirmPendingImport}
                          className="flex-1 min-h-[32px] med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-[11px] font-extrabold cursor-pointer"
                        >
                          تأكيد الاستيراد
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingImport(null)}
                          className="px-3 min-h-[32px] med-pill border border-[var(--border-color)] bg-[var(--bg-surface)] text-[11px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}
                  {backupMsg && (
                    <p
                      role="status"
                      className="text-[11px] font-bold text-center py-1 rounded-lg"
                      style={{
                        color: backupMsg.kind === 'ok' ? 'var(--emerald)' : 'var(--rose)',
                        backgroundColor:
                          backupMsg.kind === 'ok' ? 'var(--emerald-soft)' : 'var(--rose-soft)',
                      }}
                    >
                      {backupMsg.text}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPopoverOpen(false);
                      onOpenFullSettings();
                    }}
                    className="btn-glow-coral w-full min-h-[40px] med-pill text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>كل الإعدادات</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
