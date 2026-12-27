import { CheckCircle2, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import { SUBJECTS } from '../data/subjects';
import type { GradeSimState, Lesson } from '../types';
import { computeSimulatorSummary, getEffectiveGrades } from '../utils/metrics';

interface SimulatorViewProps {
  gradeSim: GradeSimState;
  lessons: Lesson[];
  targetAverage: number;
  onUpdateGradeSim: (patch: Partial<GradeSimState>) => void;
  onSetManualGrade: (subjectId: string, grade: number) => void;
}

export function SimulatorView({
  gradeSim,
  lessons,
  targetAverage,
  onUpdateGradeSim,
  onSetManualGrade,
}: SimulatorViewProps) {
  const effectiveGrades = useMemo(
    () => getEffectiveGrades(gradeSim, lessons),
    [gradeSim, lessons]
  );
  const summary = useMemo(
    () => computeSimulatorSummary(gradeSim, lessons, targetAverage),
    [gradeSim, lessons, targetAverage]
  );

  const reachedTarget = summary.average >= targetAverage;
  const gaugePct = Math.min(100, Math.max(0, Math.round((summary.average / 20) * 100)));
  const targetPct = Math.min(100, Math.max(0, Math.round((targetAverage / 20) * 100)));

  return (
    <div className="space-y-6 view-spring">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            محاكي معدل البكالوريا — هدف الطب
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            حساب دقيق بالمجموع الموزون وفق معاملات شعبة العلوم التجريبية الرسمية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onUpdateGradeSim({ autoSync: !gradeSim.autoSync })}
            className={`h-10 px-4 med-pill border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              gradeSim.autoSync
                ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                : 'bg-[var(--bg-surface)] border-[var(--border-color)] text-[var(--text-secondary)]'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{gradeSim.autoSync ? 'مزامنة تلقائية مع الإتقان' : 'إدخال يدوي للنقاط'}</span>
          </button>

          <label className="h-10 px-3.5 med-pill border border-[var(--border-color)] bg-[var(--bg-surface)] inline-flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={gradeSim.includeSports}
              onChange={(e) => onUpdateGradeSim({ includeSports: e.target.checked })}
              className="accent-[var(--accent)]"
            />
            <span>الرياضة (×1)</span>
          </label>
        </div>
      </div>

      {/* Top Target Gauge + Smart Impact Advisor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 med-card p-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[var(--text-muted)]">المعدل الموزون المتوقع</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-5xl font-extrabold text-[var(--text-primary)] num-theme">
                  {summary.average.toFixed(2)}
                </span>
                <span className="text-lg font-bold text-[var(--text-muted)] num-theme">/ 20</span>
              </div>
            </div>

            <div
              className="px-4 py-2 med-pill text-xs font-extrabold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: reachedTarget ? 'var(--emerald-soft)' : 'var(--coral-soft)',
                color: reachedTarget ? 'var(--emerald)' : 'var(--coral)',
              }}
            >
              {reachedTarget ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>بلغت عتبة الطب ({targetAverage.toFixed(2)})</span>
                </>
              ) : (
                <>
                  <TrendingUp className="w-4 h-4" />
                  <span>تحتاج <span dir="ltr" className="inline-block ltr-isolate">+{summary.gapToTarget.toFixed(2)}</span> نقطة للوصول إلى <span dir="ltr" className="inline-block ltr-isolate">{targetAverage.toFixed(2)}</span></span>
                </>
              )}
            </div>
          </div>

          {/* Target Gauge Bar */}
          <div className="space-y-2">
            <div className="relative h-4 w-full med-pill overflow-visible" style={{ backgroundColor: 'var(--bg-subtle)' }}>
              <div
                className="h-full med-pill progress-fill-segmented transition-all duration-300"
                style={{
                  width: `${gaugePct}%`,
                  background: reachedTarget ? 'var(--kpi-1-bg)' : 'var(--kpi-2-bg)',
                }}
              />
              {/* Target Marker */}
              <div
                title={`هدف الطب: ${targetAverage.toFixed(2)}`}
                className="absolute top-1/2 -translate-y-1/2 w-1 h-6 bg-[var(--text-primary)] rounded-full"
                style={{ left: `${targetPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-muted)] num-theme">
              <span>المجموع: <span dir="ltr" className="inline-block ltr-isolate">{summary.weightedSum} / {summary.totalCoeff * 20}</span></span>
              <span>مجموع المعاملات: {summary.totalCoeff}</span>
            </div>
          </div>
        </section>

        {/* Smart Impact Advisor */}
        <section
          className="lg:col-span-5 kpi-tile p-6 flex flex-col justify-between gap-4"
          style={{ background: 'var(--kpi-1-bg)' }}
        >
          <div className="flex items-center gap-2 text-xs font-extrabold bg-white/20 w-fit px-3 py-1 med-pill">
            <Sparkles className="w-3.5 h-3.5" />
            <span>المستشار الذكي لأعلى أثر</span>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-bold opacity-90">أعلى عائد لكل +1 نقطة إضافية الآن:</p>
            <p className="text-2xl font-extrabold">{summary.bestSubject.nameAr}</p>
            <p className="text-xs font-bold opacity-95 num-theme">
              معامل <span dir="ltr" className="inline-block ltr-isolate">×{summary.bestSubject.coefficient}</span> ← يرفع معدلك العام بـ <span dir="ltr" className="inline-block ltr-isolate">+{summary.bestGainPerPoint}</span> نقطة!
            </p>
          </div>
          <p className="text-[11px] opacity-85">
            التركيز على المواد ذات المعامل العالي (<span dir="ltr" className="inline-block ltr-isolate">×6</span> و <span dir="ltr" className="inline-block ltr-isolate">×5</span>) يمنحك أسرع قفزة نحو <span dir="ltr" className="inline-block ltr-isolate">17.50+ / 20</span>.
          </p>
        </section>
      </div>

      {/* Interactive Sliders & Inputs for All 9 Subjects */}
      <section className="med-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
          {SUBJECTS.map((subject) => {
            const val = effectiveGrades[subject.id] ?? 15;
            return (
              <div key={subject.id} className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 med-pill shrink-0"
                      style={{ backgroundColor: subject.color }}
                    />
                    <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {subject.nameAr}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--text-muted)] num-theme shrink-0">
                      ×{subject.coefficient}
                    </span>
                  </div>

                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    max={20}
                    step={0.25}
                    disabled={gradeSim.autoSync}
                    value={val}
                    onChange={(e) => onSetManualGrade(subject.id, Math.min(20, Math.max(0, Number(e.target.value) || 0)))}
                    className="med-input w-20 h-9 px-2.5 text-center text-sm font-extrabold num-theme disabled:opacity-65"
                  />
                </div>
                <input
                  type="range"
                  dir="ltr"
                  min={0}
                  max={20}
                  step={0.25}
                  disabled={gradeSim.autoSync}
                  value={val}
                  onChange={(e) => onSetManualGrade(subject.id, Number(e.target.value))}
                  className="w-full accent-[var(--accent)] cursor-pointer disabled:opacity-50"
                />
              </div>
            );
          })}

          {gradeSim.includeSports && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 med-pill bg-[var(--emerald)] shrink-0" />
                  <span className="text-sm font-bold text-[var(--text-primary)]">التربية البدنية والرياضية</span>
                  <span className="text-[11px] font-bold text-[var(--text-muted)] num-theme">×1</span>
                </div>
                <input
                  type="number"
                  dir="ltr"
                  min={0}
                  max={20}
                  step={0.25}
                  value={gradeSim.sportsGrade}
                  onChange={(e) => onUpdateGradeSim({ sportsGrade: Math.min(20, Math.max(0, Number(e.target.value) || 0)) })}
                  className="med-input w-20 h-9 px-2.5 text-center text-sm font-extrabold num-theme"
                />
              </div>
              <input
                type="range"
                dir="ltr"
                min={0}
                max={20}
                step={0.25}
                value={gradeSim.sportsGrade}
                onChange={(e) => onUpdateGradeSim({ sportsGrade: Number(e.target.value) })}
                className="w-full accent-[var(--emerald)] cursor-pointer"
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
