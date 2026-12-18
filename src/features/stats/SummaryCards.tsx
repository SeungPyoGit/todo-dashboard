import { useId, useMemo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { getSummary, toPercent } from '@/lib/stats';
import { strings } from '@/lib/strings';
import { selectTodos } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

/** 요약 카드 4개 (F-09). 경고색은 '지연' 카드에만 쓴다. */
export function SummaryCards() {
  const todos = useTodoStore(selectTodos);
  const summary = useMemo(() => getSummary(todos, new Date()), [todos]);
  const { weeklyCompletionRate: rate, weeklyDue } = summary;

  return (
    <section aria-label={strings.summary.heading} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard
        label={strings.summary.total}
        value={summary.active}
        hint={strings.summary.activeOf(summary.total)}
      />
      <StatCard
        label={strings.summary.dueToday}
        value={summary.dueToday}
        hint={strings.summary.dueTodayHint}
      />
      <StatCard
        label={strings.summary.overdue}
        value={summary.overdue}
        hint={summary.overdue > 0 ? strings.summary.overdueHint : strings.summary.noOverdue}
        warning={summary.overdue > 0}
      />
      <StatCard
        label={strings.summary.weeklyCompletion}
        value={rate === null ? '–' : `${toPercent(rate)}%`}
        hint={
          rate === null
            ? strings.summary.weeklyEmpty
            : strings.summary.weeklyHint(weeklyDue.completed, weeklyDue.total)
        }
      />
    </section>
  );
}

interface StatCardProps {
  label: string;
  value: number | string;
  hint: ReactNode;
  warning?: boolean;
}

function StatCard({ label, value, hint, warning = false }: StatCardProps) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      data-warning={warning || undefined}
      className="bg-card rounded-lg border p-4 data-[warning]:border-red-300 data-[warning]:bg-red-50 dark:data-[warning]:border-red-900 dark:data-[warning]:bg-red-950/40"
    >
      <p
        id={labelId}
        className={`flex items-center gap-1.5 text-sm ${warning ? 'font-medium text-red-700 dark:text-red-300' : 'text-muted-foreground'}`}
      >
        {warning && <AlertTriangle className="size-4" aria-hidden />}
        {label}
      </p>
      <p
        className={`mt-1 text-3xl font-semibold ${warning ? 'text-red-700 dark:text-red-300' : ''}`}
      >
        {typeof value === 'number' ? value.toLocaleString('ko-KR') : value}
      </p>
      <p className="text-muted-foreground mt-1 truncate text-xs">{hint}</p>
    </div>
  );
}
