import { BarChart3, Clock, Layers, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ACTIVITY_LABELS } from '../components/StudySessionLauncher';
import { SUBJECT_BY_ID } from '../data/subjects';
import type { Lesson, StudySessionRecord } from '../types';
import { computeWeeklyAnalytics, type DayFocusBucket } from '../utils/analytics';

interface AnalyticsSubTabProps {
  sessionHistory: StudySessionRecord[];
  lessons: Lesson[];
}

function formatTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' });
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ar-DZ', { day: '2-digit', month: 'short' });
}

export function AnalyticsSubTab({ sessionHistory, lessons }: AnalyticsSubTabProps) {
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const weekly = useMemo(
    () => computeWeeklyAnalytics(sessionHistory, lessons),
    [sessionHistory, lessons]
  );

  const selectedDay: DayFocusBucket | null = useMemo(() => {
    if (!selectedDayKey) return null;
    return weekly.days.find((d) => d.dateKey === selectedDayKey) ?? null;
  }, [weekly.days, selectedDayKey]);

  const recentSessions = useMemo(
    () => [...sessionHistory].sort((a, b) => b.endTimestamp.localeCompare(a.endTimestamp)).slice(0, 30),
    [sessionHistory]
  );

  const chartData = useMemo(
    () =>
      weekly.days.map((d, idx) => ({
        dateKey: d.dateKey,
        day: d.labelAr,
        minutes: d.minutes,
        isToday: idx === weekly.days.length - 1,
      })),
    [weekly.days]
  );

  return (
    <div className="space-y-5">
      {/* KPI Strip — real data only */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="med-card p-4 space-y-1">
          <span className="text-[11px] font-bold text-[var(--text-muted)]">إجمالي التركيز (7 أيام)</span>
          <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--accent)]">
            {weekly.hasAnyData ? `${weekly.totalHours}h` : '0h'}
          </p>
          {weekly.weekOverWeekDeltaMinutes !== null ? (
            <p
              className="text-[11px] font-bold inline-flex items-center gap-1"
              style={{
                color: weekly.weekOverWeekDeltaMinutes >= 0 ? 'var(--emerald)' : 'var(--rose)',
              }}
            >
              {weekly.weekOverWeekDeltaMinutes >= 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              <span dir="ltr" className="ltr-isolate tabular-nums">
                {weekly.weekOverWeekDeltaMinutes >= 0 ? '+' : ''}
                {weekly.weekOverWeekDeltaMinutes}m
              </span>
              <span>عن الأسبوع السابق</span>
            </p>
          ) : (
            <p className="text-[10.5px] font-semibold text-[var(--text-muted)]">
              لا يوجد أسبوع سابق للمقارنة بعد
            </p>
          )}
        </div>

        <div className="med-card p-4 space-y-1">
          <span className="text-[11px] font-bold text-[var(--text-muted)]">دروس أُتقنت (3/3) هذا الأسبوع</span>
          <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--emerald)]">
            {weekly.masteredLessonsThisWeek}
          </p>
          <p className="text-[10.5px] font-semibold text-[var(--text-muted)]">من التقدم الفعلي المسجل</p>
        </div>

        <div className="med-card p-4 space-y-1">
          <span className="text-[11px] font-bold text-[var(--text-muted)]">بطاقات روجعت في الجلسات</span>
          <p dir="ltr" className="ltr-isolate tabular-nums text-2xl font-extrabold text-[var(--teal)]">
            {weekly.flashcardsReviewedThisWeek}
          </p>
          <p className="text-[10.5px] font-semibold text-[var(--text-muted)]">ضمن الجلسات الموقتة</p>
        </div>

        <div className="med-card p-4 space-y-1">
          <span className="text-[11px] font-bold text-[var(--text-muted)]">أفضل وقت للتركيز</span>
          <p className="text-xs font-extrabold text-[var(--text-primary)] leading-snug pt-1">
            {weekly.bestTimeWindowAr ?? 'سيظهر بعد تسجيل جلسات'}
          </p>
          {weekly.mostStudiedSubject && (
            <p className="text-[10.5px] font-bold" style={{ color: weekly.mostStudiedSubject.subject.color }}>
              الأكثر دراسة: {weekly.mostStudiedSubject.subject.shortNameAr}
            </p>
          )}
        </div>
      </div>

      {/* Recharts Daily Focus Bar Chart (strict dir="ltr") */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className="xl:col-span-8 med-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[var(--text-primary)] inline-flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[var(--accent)]" />
                <span>أسبوعي الدراسي (دقائق التركيز الفعلية)</span>
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                انقر على أي عمود لعرض تفاصيل جلسات ذلك اليوم.
              </p>
            </div>
            {selectedDay && (
              <button
                type="button"
                onClick={() => setSelectedDayKey(null)}
                className="text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
              >
                إلغاء تحديد {selectedDay.labelAr}
              </button>
            )}
          </div>

          {!weekly.hasAnyData ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center gap-2 rounded-2xl bg-[var(--bg-subtle)] border border-dashed border-[var(--border-strong)]">
              <Clock className="w-7 h-7 text-[var(--text-muted)]" />
              <p className="text-xs font-extrabold text-[var(--text-primary)]">
                لا توجد جلسات تركيز مسجلة في آخر 7 أيام
              </p>
              <p className="text-[11px] text-[var(--text-muted)] max-w-sm">
                ابدأ جلسة من لوحة التحكم أو وضع الطاولة وسيتكوّن رسمك البياني تلقائيًا من وقتك الحقيقي (دون احتساب الاستراحات أو الإيقاف المؤقت).
              </p>
            </div>
          ) : (
            <div dir="ltr" className="w-full h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 12, right: 12, left: -12, bottom: 4 }}
                  onClick={(state) => {
                    const idx = state?.activeTooltipIndex;
                    if (typeof idx === 'number' && chartData[idx]) {
                      const key = chartData[idx].dateKey;
                      setSelectedDayKey((prev) => (prev === key ? null : key));
                    }
                  }}
                >
                  <XAxis
                    dataKey="day"
                    tick={{ fill: 'var(--text-muted)', fontSize: 11, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface-strong)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: '12px',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                    formatter={(val: unknown) => [`${val} دقيقة`, 'التركيز']}
                  />
                  <Bar dataKey="minutes" radius={[8, 8, 4, 4]} maxBarSize={42} cursor="pointer">
                    {chartData.map((entry) => {
                      const isSelected = selectedDayKey === entry.dateKey;
                      const fill = isSelected
                        ? 'var(--emerald)'
                        : entry.isToday
                        ? 'var(--coral)'
                        : 'var(--lavender)';
                      return <Cell key={entry.dateKey} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {selectedDay && (
            <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-color)] space-y-2">
              <p className="text-xs font-extrabold text-[var(--text-primary)]">
                تفاصيل {selectedDay.labelAr} ({selectedDay.minutes} دقيقة • {selectedDay.sessionCount} جلسات)
              </p>
              {selectedDay.sessions.length === 0 ? (
                <p className="text-[11px] text-[var(--text-muted)]">لا توجد جلسات في هذا اليوم.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDay.sessions.map((s) => {
                    const subj = SUBJECT_BY_ID.get(s.subjectId);
                    return (
                      <div key={s.id} className="flex items-center justify-between text-xs">
                        <span className="font-bold" style={{ color: subj?.color ?? 'var(--text-primary)' }}>
                          {subj?.shortNameAr ?? s.subjectId} — {ACTIVITY_LABELS[s.objective]}
                        </span>
                        <span dir="ltr" className="ltr-isolate tabular-nums text-[var(--text-muted)]">
                          {s.actualFocusMinutes}m • {formatTimeShort(s.endTimestamp)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Subject Distribution */}
        <section className="xl:col-span-4 med-card p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-[var(--text-primary)] inline-flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--teal)]" />
            <span>توزيع الوقت حسب المادة</span>
          </h2>

          {weekly.subjectBreakdown.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-10 text-center">
              سيظهر توزيع المواد تلقائيًا بعد إكمال أول جلسة.
            </p>
          ) : (
            <div className="space-y-2.5">
              {weekly.subjectBreakdown.map((item) => (
                <div key={item.subject.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[var(--text-primary)]">{item.subject.shortNameAr}</span>
                    <span dir="ltr" className="ltr-isolate tabular-nums text-[var(--text-muted)]">
                      {item.minutes}m ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bar-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(4, item.percent)}%`,
                        backgroundColor: item.subject.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Real Session History Log */}
      <section className="med-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[var(--text-primary)] inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent)]" />
            <span>سجل جلساتي الحقيقي ({sessionHistory.length})</span>
          </h2>
        </div>

        {recentSessions.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-[var(--bg-subtle)] border border-dashed border-[var(--border-strong)] space-y-1.5">
            <p className="text-sm font-extrabold text-[var(--text-primary)]">
              لم يتم تسجيل أي جلسة بعد
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              لا نعرض أي جلسات تجريبية هنا — عند إكمال مؤقت التركيز أو الضغط على «تسجيل الجلسة» سيُحفظ وقت التركيز الفعلي تلقائيًا.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentSessions.map((s) => {
              const subj = SUBJECT_BY_ID.get(s.subjectId);
              const lesson = s.lessonId ? lessons.find((l) => l.id === s.lessonId) : undefined;
              return (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {subj && (
                        <span
                          className="px-2 py-0.5 med-pill text-[10.5px] font-extrabold"
                          style={{ backgroundColor: `${subj.color}25`, color: subj.color }}
                        >
                          {subj.shortNameAr}
                        </span>
                      )}
                      <span className="font-extrabold text-[var(--text-primary)] truncate max-w-[260px]">
                        {lesson ? lesson.title : ACTIVITY_LABELS[s.objective]}
                      </span>
                      <span className="text-[10.5px] font-bold text-[var(--text-muted)]">
                        {s.completionStatus === 'completed' ? 'مكتملة' : 'مسجّلة مبكرًا'}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                      {formatDateShort(s.endTimestamp)} • {formatTimeShort(s.startTimestamp)} - {formatTimeShort(s.endTimestamp)}
                      {s.masteryBefore !== undefined && s.masteryAfter !== undefined
                        ? ` • الإتقان: ${s.masteryBefore}/3 ← ${s.masteryAfter}/3`
                        : ''}
                      {s.notesAddedCount > 0 ? ` • ${s.notesAddedCount} ملاحظات` : ''}
                      {s.flashcardsReviewedCount > 0 ? ` • ${s.flashcardsReviewedCount} بطاقات` : ''}
                    </p>
                  </div>

                  <span
                    dir="ltr"
                    className="ltr-isolate tabular-nums px-3 py-1 med-pill bg-[var(--accent-soft)] text-[var(--accent)] font-extrabold"
                  >
                    {s.actualFocusMinutes} د
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
