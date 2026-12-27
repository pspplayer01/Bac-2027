import { CheckCircle2, Monitor, Pause, Play, RotateCcw, Sparkles, Timer } from 'lucide-react';
import { SUBJECT_BY_ID, SUBJECTS } from '../data/subjects';
import type { DailyGoal, FocusSessionRecord } from '../types';
import type { SharedTimerState, TimerMode } from './DeskModeView';

interface FocusViewProps {
  dailyGoals: DailyGoal[];
  focusSessions: FocusSessionRecord[];
  timer: SharedTimerState;
  toastText: string | null;
  onToggleRun: () => void;
  onReset: () => void;
  onChangeMode: (mode: TimerMode) => void;
  onChangeSubject: (subjectId: string) => void;
  onChangeGoal: (goalId: string) => void;
  onCompleteNow: () => void;
  onOpenDeskMode: () => void;
}

export function FocusView({
  dailyGoals,
  focusSessions,
  timer,
  toastText,
  onToggleRun,
  onReset,
  onChangeMode,
  onChangeSubject,
  onChangeGoal,
  onCompleteNow,
  onOpenDeskMode,
}: FocusViewProps) {
  const displaySeconds = timer.mode === 'stopwatch' ? timer.elapsedSeconds : timer.secondsLeft;
  const hrs = Math.floor(displaySeconds / 3600);
  const mm = String(Math.floor((displaySeconds % 3600) / 60)).padStart(2, '0');
  const ss = String(displaySeconds % 60).padStart(2, '0');
  const timerStr = hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;

  const progress =
    timer.mode === 'stopwatch'
      ? Math.min(100, Math.round(((timer.elapsedSeconds % 3600) / 3600) * 100))
      : Math.min(
          100,
          Math.max(0, Math.round(((timer.totalSeconds - timer.secondsLeft) / timer.totalSeconds) * 100))
        );

  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress / 100) * circumference;

  const activeGoals = dailyGoals.filter((g) => !g.completed);

  return (
    <div className="space-y-6 view-spring">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">استوديو التركيز العميق</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            كل جلسة مكتملة تمنحك نقاط XP وتُحدّث سلسلة الالتزام والمنحنى التحليلي تلقائياً.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDeskMode}
          className="min-h-[44px] px-4 med-pill bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border-color)] hover:border-[var(--accent)] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
        >
          <Monitor className="w-4 h-4" />
          <span>فتح وضع الطاولة</span>
        </button>
      </div>

      {toastText && (
        <div
          role="status"
          className="px-5 py-3 med-pill font-bold text-sm flex items-center gap-2"
          style={{ backgroundColor: 'var(--emerald-soft)', color: 'var(--emerald)' }}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{toastText}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Timer Stage */}
        <section className="lg:col-span-7 med-card p-6 sm:p-8 flex flex-col items-center gap-6">
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 p-1 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)]">
            {([
              { id: '25/5', label: 'بومودورو (25 / 5)' },
              { id: '50/10', label: 'تركيز عميق (50 / 10)' },
              { id: 'stopwatch', label: 'مؤقت مفتوح' },
            ] as { id: TimerMode; label: string }[]).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeMode(m.id)}
                className={`min-h-[40px] px-4 py-1.5 text-xs font-extrabold med-pill cursor-pointer transition-colors ${
                  timer.mode === m.id
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Circular Progress Ring */}
          <div dir="ltr" className="relative w-64 h-64 flex items-center justify-center">
            <svg viewBox="0 0 260 260" className="w-full h-full -rotate-90">
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="var(--bg-subtle)"
                strokeWidth="12"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke={
                  timer.mode === 'stopwatch'
                    ? 'var(--amber)'
                    : timer.phase === 'focus'
                    ? 'var(--accent)'
                    : 'var(--emerald)'
                }
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-extrabold text-[var(--text-muted)] mb-1">
                {timer.mode === 'stopwatch'
                  ? 'وقت حر متواصل'
                  : timer.phase === 'focus'
                  ? 'جلسة تركيز'
                  : 'استراحة قصيرة'}
              </span>
              <span dir="ltr" className="text-5xl font-extrabold text-[var(--text-primary)] num-theme">
                {timerStr}
              </span>
              <span className="text-xs font-bold text-[var(--accent)] mt-2">
                {SUBJECT_BY_ID.get(timer.subjectId)?.shortNameAr}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={onToggleRun}
              className="min-h-[48px] px-8 med-pill bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              {timer.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timer.running ? 'إيقاف مؤقت' : 'ابدأ الجلسة'}</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              aria-label="إعادة ضبط المؤقت"
              className="min-h-[48px] min-w-[48px] med-pill border border-[var(--border-color)] inline-flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCompleteNow}
              className="min-h-[48px] px-4 med-pill border border-[var(--border-color)] bg-[var(--bg-canvas)] text-xs font-bold text-[var(--text-secondary)] hover:border-[var(--emerald)] hover:text-[var(--emerald)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>تسجيل الجلسة الآن</span>
            </button>
          </div>
        </section>

        {/* Session Setup & Recent Logs */}
        <div className="lg:col-span-5 space-y-5">
          <section className="med-card p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[var(--text-primary)] flex items-center gap-2">
              <Timer className="w-4 h-4 text-[var(--accent)]" />
              <span>ربط الجلسة</span>
            </h2>

            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-[var(--text-secondary)]">المادة الدراسية</span>
              <select
                value={timer.subjectId}
                onChange={(e) => onChangeSubject(e.target.value)}
                className="med-input w-full h-11 px-3 text-sm font-semibold"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr} (×{s.coefficient})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-[var(--text-secondary)]">الهدف المرتبط من اليوم (اختياري)</span>
              <select
                value={timer.goalId}
                onChange={(e) => onChangeGoal(e.target.value)}
                className="med-input w-full h-11 px-3 text-sm"
              >
                <option value="">بدون هدف محدد</option>
                {activeGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="med-card p-6 space-y-3">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">آخر جلسات التركيز</h2>
            {focusSessions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">لا توجد جلسات مسجلة بعد.</p>
            ) : (
              <ul className="divide-y divide-[var(--border-color)]">
                {focusSessions.slice(0, 6).map((s) => (
                  <li key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">
                        {SUBJECT_BY_ID.get(s.subjectId)?.nameAr}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        نمط <span dir="ltr">{s.mode === 'stopwatch' ? 'حر' : s.mode}</span> · <span dir="ltr">+{s.minutes * 2} XP</span>
                      </p>
                    </div>
                    <span className="px-2.5 py-1 med-pill bg-[var(--accent-soft)] text-[var(--accent)] font-extrabold num-theme">
                      {s.minutes} د
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
