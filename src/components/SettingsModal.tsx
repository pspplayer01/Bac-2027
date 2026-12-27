import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { REMINDER_CATEGORY_LABELS } from '../data/studyReminders';
import type {
  AmbientWeather,
  AvatarStyle,
  ColorMode,
  CompanionState,
  MedHubState,
  ReminderCategory,
  ReminderSettings,
  StartupPreference,
  ThemeId,
} from '../types';
import { downloadJsonFile, exportBackupJson, isPixelTheme, parseBackupJson } from '../utils/storage';
import { WeatherTogglePill } from './AmbientParticlesOverlay';
import { Modal } from './Modal';
import { SaintBernardPet } from './SaintBernardPet';
import { StudyBuddyMascot } from './StudyBuddyMascot';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  state: MedHubState;
  onChangeTheme: (theme: ThemeId) => void;
  onChangeAmbientWeather?: (weather: AmbientWeather) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onToggleOledBlack: () => void;
  onChangeOledDim: (dim: number) => void;
  onChangeStartupPreference: (pref: StartupPreference) => void;
  onUpdateReminderSettings: (patch: Partial<ReminderSettings>) => void;
  onToggleCursor: (enabled: boolean) => void;
  onToggleDisableParticles?: (disabled: boolean) => void;
  onUpdateProfile: (patch: Partial<MedHubState['profile']>) => void;
  onUpdateCompanion: (patch: Partial<CompanionState>) => void;
  onImportState: (next: MedHubState) => void;
  onResetDemo: () => void;
}

const THEME_CARDS: { id: ThemeId; title: string; desc: string; swatch: string }[] = [
  {
    id: 'pastel',
    title: 'باستيل هادئ (Pastel)',
    desc: 'زجاج ضبابي مسائي هادئ مع نسخة فاتحة أنيقة',
    swatch: 'linear-gradient(135deg,#1d1b2d,#eb8a7b,#62c4be)',
  },
  {
    id: 'ghibli',
    title: 'غيبلي المسائي (Ghibli)',
    desc: 'درجات حكيم هادئة ولمسات ذهبية دافئة',
    swatch: 'linear-gradient(135deg,#22302a,#8bc6ab,#e4b663)',
  },
  {
    id: '8bit',
    title: 'بكسل هادئ (8-Bit)',
    desc: 'حواف متدرجة واضحة بخط عربي حديث مريح',
    swatch: 'linear-gradient(135deg,#161b34,#4ecdc4,#f2c96b)',
  },
  {
    id: 'fuji8bit',
    title: 'فوجي بكسل (Fuji Sakura)',
    desc: 'غسق ياباني هادئ بجبل فوجي وأزهار الساكورا وبوابة توري',
    swatch: 'linear-gradient(135deg,#171628,#35254a,#c9839b,#f0b6c4)',
  },
];

const STARTUP_OPTIONS: { id: StartupPreference; label: string }[] = [
  { id: 'ask', label: 'اسألني ماذا أريد أن أدرس (موصى به)' },
  { id: 'resume', label: 'متابعة آخر حصة تلقائياً' },
  { id: 'dashboard', label: 'الدخول إلى لوحة التحكم مباشرة' },
  { id: 'desk', label: 'البدء في وضع الطاولة' },
];

const ALL_REMINDER_CATS: ReminderCategory[] = ['rule', 'exam-trap', 'methodology', 'study-tip'];

const AVATARS: { id: AvatarStyle; label: string }[] = [
  { id: 'scholar-1', label: 'طالب هادئ' },
  { id: 'scholar-2', label: 'مجتهد دافئ' },
  { id: 'scholar-3', label: 'مبتكر علمي' },
];

export function SettingsModal({
  open,
  onClose,
  state,
  onChangeTheme,
  onChangeAmbientWeather,
  onChangeColorMode,
  onToggleOledBlack,
  onChangeOledDim,
  onChangeStartupPreference,
  onUpdateReminderSettings,
  onToggleCursor,
  onToggleDisableParticles,
  onUpdateProfile,
  onUpdateCompanion,
  onImportState,
  onResetDemo,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<MedHubState | null>(null);

  const handleExport = () => {
    const json = exportBackupJson(state);
    downloadJsonFile(json, `bac-2027-study-hub-${new Date().toISOString().slice(0, 10)}.json`);
    setNotice({ kind: 'ok', text: 'تم تنزيل ملف النسخة الاحتياطية الكاملة (.json).' });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseBackupJson(text);
      if (!res.ok) setNotice({ kind: 'err', text: res.error });
      else {
        setPendingImport(res.data);
        setNotice(null);
      }
    } catch {
      setNotice({ kind: 'err', text: 'حدث خطأ أثناء قراءة الملف.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const confirmPendingImport = () => {
    if (!pendingImport) return;
    onImportState(pendingImport);
    setPendingImport(null);
    setNotice({ kind: 'ok', text: 'تمت استعادة جميع بياناتك بنجاح.' });
  };

  const toggleReminderCategory = (cat: ReminderCategory) => {
    const current = state.reminderSettings.categories;
    const exists = current.includes(cat);
    const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
    if (next.length === 0) return;
    onUpdateReminderSettings({ categories: next });
  };

  return (
    <Modal open={open} onClose={onClose} title="الإعدادات والمظهر والتذكيرات" maxWidthClass="max-w-xl">
      <div className="space-y-6">
        {/* Theme & Color Mode */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[var(--text-secondary)]">المظهر واللون</h3>
            {!isPixelTheme(state.settings.theme) && (
              <div className="inline-flex p-0.5 bg-[var(--bg-subtle)] border border-[var(--border-color)] med-pill">
                <button
                  type="button"
                  onClick={() => onChangeColorMode('dark')}
                  className={`min-h-[34px] px-3 med-pill text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    state.settings.colorMode === 'dark'
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>داكن</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeColorMode('light')}
                  className={`min-h-[34px] px-3 med-pill text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    state.settings.colorMode === 'light'
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>فاتح</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {THEME_CARDS.map((t) => {
              const active = state.settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTheme(t.id)}
                  className={`p-3 text-right border transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-inner)' }}
                >
                  <div
                    className="h-7 w-full mb-2"
                    style={{ background: t.swatch, borderRadius: '8px' }}
                  />
                  <p className="text-xs font-extrabold text-[var(--text-primary)]">{t.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">{t.desc}</p>
                </button>
              );
            })}
          </div>

          {(state.settings.colorMode === 'dark' || isPixelTheme(state.settings.theme)) && (
            <div
              className="flex items-center justify-between gap-3 p-3 bg-[var(--bg-subtle)] border border-[var(--border-color)]"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <div>
                <p className="text-xs font-extrabold text-[var(--text-primary)]">وضع OLED الأسود النقي</p>
                <p className="text-[11px] text-[var(--text-muted)]">مثالي للدراسة الليلية وتوفير البطارية على التابلت.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={state.settings.oledBlack}
                onClick={onToggleOledBlack}
                className={`px-4 min-h-[36px] med-pill text-xs font-bold cursor-pointer ${
                  state.settings.oledBlack
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-color)]'
                }`}
              >
                {state.settings.oledBlack ? 'مفعّل' : 'إيقاف'}
              </button>
            </div>
          )}

          <div
            className="p-3 bg-[var(--bg-subtle)] border border-[var(--border-color)] space-y-2"
            style={{ borderRadius: 'var(--radius-inner)' }}
          >
            <div className="flex items-center justify-between text-xs font-extrabold text-[var(--text-primary)]">
              <span>تعتيم الشاشة الليلي</span>
              <span dir="ltr" className="tabular-nums text-[var(--accent)]">{state.settings.oledDim}%</span>
            </div>
            <input
              type="range"
              dir="ltr"
              min={0}
              max={70}
              step={5}
              aria-label="مستوى تعتيم الشاشة"
              value={state.settings.oledDim}
              onChange={(e) => onChangeOledDim(Number(e.target.value))}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
          </div>

          {onChangeAmbientWeather && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[var(--bg-subtle)] border border-[var(--border-color)]"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <div>
                <p className="text-xs font-extrabold text-[var(--text-primary)]">أجواء الخلفية المتساقطة</p>
                <p className="text-[11px] text-[var(--text-muted)]">بتلات ساكورا أو ثلوج هادئة تعمل فوق أي ثيم (وتحترم تقليل الحركة).</p>
              </div>
              <WeatherTogglePill
                value={state.settings.ambientWeather ?? 'off'}
                onChange={onChangeAmbientWeather}
              />
            </div>
          )}

          {onToggleDisableParticles && (
            <div
              className="flex items-center justify-between gap-3 p-3 bg-[var(--bg-subtle)] border border-[var(--border-color)]"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <div>
                <p className="text-xs font-extrabold text-[var(--text-primary)]">إيقاف جزيئات الخلفية المتحركة</p>
                <p className="text-[11px] text-[var(--text-muted)]">يحافظ على بطارية التابلت ويزيد من الهدوء البصري.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(state.settings.disableParticles)}
                onClick={() => onToggleDisableParticles(!state.settings.disableParticles)}
                className={`px-4 min-h-[36px] med-pill text-xs font-bold cursor-pointer ${
                  state.settings.disableParticles
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-color)]'
                }`}
              >
                {state.settings.disableParticles ? 'مفعّل' : 'إيقاف'}
              </button>
            </div>
          )}
        </section>

        {/* Startup Preference */}
        <section className="space-y-2.5 pt-4 border-t border-[var(--border-color)]">
          <h3 className="text-sm font-bold text-[var(--text-secondary)]">عند فتح التطبيق</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {STARTUP_OPTIONS.map((opt) => {
              const active = state.settings.startupPreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeStartupPreference(opt.id)}
                  className={`min-h-[44px] px-3.5 text-right text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-inner)' }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Contextual Smart Reminder Settings */}
        <section className="space-y-3 pt-4 border-t border-[var(--border-color)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-secondary)]">شريط التذكير الذكي</h3>
              <p className="text-[11px] text-[var(--text-muted)]">قوانين وفخاخ بكالوريا مرتبطة بدرس الحصة الحالية.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.reminderSettings.enabled}
              onClick={() =>
                onUpdateReminderSettings({ enabled: !state.reminderSettings.enabled })
              }
              className={`px-4 min-h-[36px] med-pill text-xs font-bold cursor-pointer ${
                state.reminderSettings.enabled
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {state.reminderSettings.enabled ? 'مفعّل' : 'مخفي'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {ALL_REMINDER_CATS.map((cat) => {
              const active = state.reminderSettings.categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleReminderCategory(cat)}
                  className={`min-h-[36px] px-3 med-pill text-xs font-bold border cursor-pointer transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-color)] text-[var(--text-muted)]'
                  }`}
                >
                  {REMINDER_CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                onUpdateReminderSettings({ manualOnly: !state.reminderSettings.manualOnly })
              }
              className="min-h-[42px] px-3 border border-[var(--border-color)] flex items-center justify-between text-xs font-bold cursor-pointer"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <span>تغيير يدوي فقط</span>
              <span className="text-[var(--accent)]">
                {state.reminderSettings.manualOnly ? 'نعم' : 'لا'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateReminderSettings({
                  hideDuringFocus: !state.reminderSettings.hideDuringFocus,
                })
              }
              className="min-h-[42px] px-3 border border-[var(--border-color)] flex items-center justify-between text-xs font-bold cursor-pointer"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <span>إخفاء أثناء المؤقت</span>
              <span className="text-[var(--accent)]">
                {state.reminderSettings.hideDuringFocus ? 'نعم' : 'لا'}
              </span>
            </button>
          </div>
        </section>

        {/* Study Profile & Barry Companion */}
        <section className="space-y-3 pt-4 border-t border-[var(--border-color)]">
          <h3 className="text-sm font-bold text-[var(--text-secondary)]">هوية الطالب والرفيق الصغير</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {AVATARS.map((av) => {
              const active = state.profile.avatar === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => onUpdateProfile({ avatar: av.id })}
                  className={`p-2.5 flex flex-col items-center gap-1 border cursor-pointer transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-inner)' }}
                >
                  <StudyBuddyMascot theme={state.settings.theme} avatar={av.id} size="sm" />
                  <span className="text-[11px] font-bold text-[var(--text-primary)]">{av.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)] block">الاسم</span>
              <input
                type="text"
                value={state.profile.name}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                className="med-input w-full h-11 px-3 text-sm"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1.5">
                <span>اسم الرفيق الصغير</span>
                <span className="inline-flex -my-2 scale-75 origin-center">
                  <SaintBernardPet
                    theme={state.settings.theme}
                    name={state.companion.petName}
                    size="xs"
                    interactive={false}
                  />
                </span>
              </span>
              <input
                type="text"
                maxLength={20}
                value={state.companion.petName}
                onChange={(e) => onUpdateCompanion({ petName: e.target.value || 'باري' })}
                placeholder="باري"
                className="med-input w-full h-11 px-3 text-sm"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)]">
                الهدف: كلية الطب • المعدل المستهدف
              </span>
              <input
                type="number"
                dir="ltr"
                step="0.25"
                min="10"
                max="20"
                value={state.profile.targetAverage}
                onChange={(e) => onUpdateProfile({ targetAverage: Number(e.target.value) || 17.5 })}
                className="med-input w-full h-11 px-3 text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[var(--text-muted)]">تاريخ البكالوريا</span>
              <input
                type="date"
                dir="ltr"
                value={state.profile.bacExamDate}
                onChange={(e) => onUpdateProfile({ bacExamDate: e.target.value })}
                className="med-input w-full h-11 px-3 text-sm tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onUpdateCompanion({ hidden: !state.companion.hidden })}
              className="min-h-[42px] px-3 border border-[var(--border-color)] flex items-center justify-between text-xs font-bold cursor-pointer"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <span>إظهار باري الصغير</span>
              <span className="text-[var(--accent)]">
                {state.companion.hidden ? 'مخفي' : 'ظاهر'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onToggleCursor(!state.settings.customCursor)}
              className="min-h-[42px] px-3 border border-[var(--border-color)] flex items-center justify-between text-xs font-bold cursor-pointer"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <span>مؤشر دقيق (اختياري)</span>
              <span className="text-[var(--accent)]">
                {state.settings.customCursor ? 'مفعّل' : 'إيقاف'}
              </span>
            </button>
          </div>
        </section>

        {/* JSON Backup */}
        <section className="space-y-3 pt-4 border-t border-[var(--border-color)]">
          <h3 className="text-sm font-bold text-[var(--text-secondary)]">النسخ الاحتياطي المحلي (JSON)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="min-h-[44px] px-4 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تصدير نسخة كاملة</span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[44px] px-4 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] text-[var(--text-primary)] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>استيراد نسخة احتياطية</span>
            </button>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
          </div>

          {pendingImport && (
            <div
              className="p-3.5 border border-[var(--rose)]/40 bg-[var(--rose-soft)]/35 space-y-2.5"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <p className="text-xs font-bold text-[var(--text-primary)]">
                تأكيد الاستيراد: سيتم استبدال بياناتك المحلية الحالية (الدروس، البطاقات، الأخطاء، المواضيع، وسجل الجلسات). هل تريد المتابعة؟
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={confirmPendingImport}
                  className="min-h-[38px] px-4 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-extrabold cursor-pointer"
                >
                  نعم، استبدال واستعادة
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="min-h-[38px] px-4 med-pill border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          {notice && (
            <p
              role="status"
              className="text-xs font-bold px-3.5 py-2.5 med-pill text-center"
              style={{
                backgroundColor: notice.kind === 'ok' ? 'var(--emerald-soft)' : 'var(--rose-soft)',
                color: notice.kind === 'ok' ? 'var(--emerald)' : 'var(--rose)',
              }}
            >
              {notice.text}
            </p>
          )}
        </section>

        {/* Reset */}
        <section className="pt-3 border-t border-[var(--border-color)]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة تعيين البيانات التجريبية</span>
            </button>
          ) : (
            <div
              className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[var(--bg-subtle)]"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <span className="text-xs font-bold text-[var(--text-primary)]">استعادة الحالة الافتراضية؟</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    setConfirmReset(false);
                    setNotice({ kind: 'ok', text: 'تمت إعادة تعيين البيانات الافتراضية.' });
                  }}
                  className="px-3.5 py-2 med-pill bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold cursor-pointer"
                >
                  تأكيد
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3.5 py-2 med-pill border border-[var(--border-color)] text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}
