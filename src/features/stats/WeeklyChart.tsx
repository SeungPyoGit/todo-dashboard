import { useMemo, useState } from 'react';
import { formatFullDate, formatMonthDay, parseLocalDate } from '@/lib/date';
import { getWeeklyCompletions, niceScale, type DailyCompletion } from '@/lib/stats';
import { strings } from '@/lib/strings';
import { selectTodos } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import { ChartCard, DataTable } from './ChartCard';
import { ChartTooltip } from './ChartTooltip';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** 최근 7일 일별 완료 수 막대 차트 (F-12). 한 계열이라 범례 없이 제목이 계열을 말한다. */
export function WeeklyChart({ className }: { className?: string }) {
  const todos = useTodoStore(selectTodos);
  const days = useMemo(() => getWeeklyCompletions(todos, new Date()), [todos]);

  return (
    <ChartCard
      title={strings.charts.weekly}
      subtitle={strings.charts.weeklySubtitle}
      className={className}
      chart={<Columns days={days} />}
      table={
        <DataTable
          caption={strings.charts.weekly}
          head={[strings.charts.colDate, strings.charts.colCompleted]}
          rows={days.map((d) => [formatFullDate(d.date), strings.summary.count(d.count)])}
        />
      }
    />
  );
}

function Columns({ days }: { days: DailyCompletion[] }) {
  const [active, setActive] = useState<number | null>(null);
  const scale = niceScale(Math.max(0, ...days.map((d) => d.count)));
  const isEmpty = days.every((d) => d.count === 0);
  const lastIndex = days.length - 1;

  return (
    <div className="flex h-44 gap-2 text-xs" onPointerLeave={() => setActive(null)}>
      {/* y축 눈금 */}
      <div className="text-muted-foreground relative w-5 shrink-0 tabular-nums" aria-hidden>
        <div className="absolute inset-x-0 top-0 bottom-6">
          {scale.ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 translate-y-1/2"
              style={{ bottom: `${(t / scale.max) * 100}%` }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="relative min-w-0 flex-1">
        {/* 격자선(헤어라인)과 기준선 */}
        <div className="absolute inset-x-0 top-0 bottom-6" aria-hidden>
          {scale.ticks.map((t) => (
            <div
              key={t}
              className={`absolute inset-x-0 h-px ${t === 0 ? 'bg-chart-axis' : 'bg-chart-grid'}`}
              style={{ bottom: `${(t / scale.max) * 100}%` }}
            />
          ))}
        </div>

        {isEmpty && (
          <p className="text-muted-foreground absolute inset-x-0 top-1/3 text-center">
            {strings.charts.weeklyEmpty}
          </p>
        )}

        <ul className="absolute inset-0 flex" aria-label={strings.charts.weekly}>
          {days.map((day, i) => {
            const isToday = i === lastIndex;
            const dateLabel = formatFullDate(day.date);
            const heightPct = (day.count / scale.max) * 100;
            const shown = active === i;
            return (
              <li
                key={day.date}
                tabIndex={0}
                aria-label={strings.charts.weeklyBar(dateLabel, day.count)}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group focus-visible:ring-ring/50 flex flex-1 flex-col items-center rounded-sm outline-none focus-visible:ring-[3px]"
              >
                {/* 그림 영역: 칸 전체가 hover 대상 (막대보다 넓게) */}
                <div className="relative flex w-full flex-1 items-end justify-center">
                  {shown && (
                    <div className="absolute inset-x-0" style={{ bottom: `${heightPct}%` }}>
                      <ChartTooltip value={strings.summary.count(day.count)} label={dateLabel} />
                    </div>
                  )}
                  {/* 오늘 막대에만 값을 직접 표시 (선택적 라벨) */}
                  {isToday && day.count > 0 && !shown && (
                    <span
                      className="text-foreground absolute font-medium tabular-nums"
                      style={{ bottom: `calc(${heightPct}% + 2px)` }}
                      aria-hidden
                    >
                      {day.count}
                    </span>
                  )}
                  {day.count > 0 && (
                    <div
                      data-slot="bar"
                      className={`bg-cat-blue w-full max-w-6 rounded-t-[4px] transition-[height,opacity] duration-200 ${shown ? 'opacity-80' : ''}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  )}
                </div>
                {/* x축 라벨 */}
                <span
                  className={`flex h-6 items-end ${isToday ? 'text-foreground font-medium' : 'text-muted-foreground'}`}
                  aria-hidden
                  title={formatMonthDay(day.date)}
                >
                  {isToday ? strings.charts.today : WEEKDAYS[parseLocalDate(day.date).getDay()]}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
