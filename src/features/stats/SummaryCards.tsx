import { useMemo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { CARD_VIEWS } from '@/features/filters/views';
import { getSummary, toPercent } from '@/lib/stats';
import { strings } from '@/lib/strings';
import {
  isViewActive,
  selectApplyView,
  selectFilter,
  selectTodos,
  type ViewFilter,
} from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

/**
 * 요약 카드 4개 (F-09). 경고색은 '지연' 카드에만 쓴다.
 * 카드를 누르면 그 조건으로 목록을 거르고, 다시 누르면 해제한다 (F-10).
 */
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
        view={CARD_VIEWS.total}
      />
      <StatCard
        label={strings.summary.dueToday}
        value={summary.dueToday}
        hint={strings.summary.dueTodayHint}
        view={CARD_VIEWS.dueToday}
      />
      <StatCard
        label={strings.summary.overdue}
        value={summary.overdue}
        hint={summary.overdue > 0 ? strings.summary.overdueHint : strings.summary.noOverdue}
        warning={summary.overdue > 0}
        view={CARD_VIEWS.overdue}
      />
      <StatCard
        label={strings.summary.weeklyCompletion}
        value={rate === null ? '–' : `${toPercent(rate)}%`}
        hint={
          rate === null
            ? strings.summary.weeklyEmpty
            : strings.summary.weeklyHint(weeklyDue.completed, weeklyDue.total)
        }
        view={CARD_VIEWS.weekly}
      />
    </section>
  );
}

interface StatCardProps {
  label: string;
  value: number | string;
  hint: ReactNode;
  view: ViewFilter;
  warning?: boolean;
}

function StatCard({ label, value, hint, view, warning = false }: StatCardProps) {
  const filter = useTodoStore(selectFilter);
  const applyView = useTodoStore(selectApplyView);
  const selected = isViewActive(filter, view);

  // 읽히는 이름은 보이는 글자 그대로(라벨·값·설명), 동작 설명은 title로 덧붙인다 (WCAG 2.5.3)
  return (
    <button
      type="button"
      aria-pressed={selected}
      title={strings.summary.cardFilter(label)}
      onClick={() => applyView(selected ? {} : view)}
      data-warning={warning || undefined}
      className="bg-card hover:border-foreground/30 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:ring-foreground/10 rounded-lg border p-4 text-left transition-colors outline-none focus-visible:ring-[3px] aria-pressed:ring-2 data-[warning]:border-red-300 data-[warning]:bg-red-50 dark:data-[warning]:border-red-900 dark:data-[warning]:bg-red-950/40 data-[warning]:aria-pressed:border-red-600"
    >
      <span
        className={`flex items-center gap-1.5 text-sm ${warning ? 'font-medium text-red-700 dark:text-red-300' : 'text-muted-foreground'}`}
      >
        {warning && <AlertTriangle className="size-4" aria-hidden />}
        {label}
      </span>
      <span
        className={`mt-1 block text-3xl font-semibold ${warning ? 'text-red-700 dark:text-red-300' : ''}`}
      >
        {typeof value === 'number' ? value.toLocaleString('ko-KR') : value}
      </span>
      <span
        className={`mt-1 block text-xs sm:truncate ${warning ? 'text-red-700 dark:text-red-300' : 'text-muted-foreground'}`}
      >
        {hint}
      </span>
    </button>
  );
}
