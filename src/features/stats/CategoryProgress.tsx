import { useMemo, useState } from 'react';
import { CATEGORY_BG_CLASS } from '@/lib/categoryColors';
import { getCategoryProgress, toPercent, type CategoryProgress as Row } from '@/lib/stats';
import { strings } from '@/lib/strings';
import { selectCategories, selectTodos } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import { ChartCard, DataTable } from './ChartCard';

/**
 * 카테고리별 완료율 가로 막대 (F-12).
 * 색은 카테고리(개체)를 따르고, 이름은 텍스트로 옆에 써서 색만으로 구분하지 않는다.
 */
export function CategoryProgress({ className }: { className?: string }) {
  const todos = useTodoStore(selectTodos);
  const categories = useTodoStore(selectCategories);
  const rows = useMemo(() => getCategoryProgress(todos, categories), [todos, categories]);

  return (
    <ChartCard
      title={strings.charts.categoryProgress}
      subtitle={strings.charts.categorySubtitle}
      className={className}
      chart={
        rows.length === 0 ? (
          <p className="text-muted-foreground flex h-full min-h-24 items-center justify-center text-center text-xs">
            {strings.charts.categoryEmpty}
          </p>
        ) : (
          <Bars rows={rows} />
        )
      }
      table={
        <DataTable
          caption={strings.charts.categoryProgress}
          head={[strings.charts.colCategory, strings.charts.colProgress, strings.charts.colRate]}
          rows={rows.map((r) => [
            r.name,
            `${r.completed} / ${r.total}`,
            r.total === 0 ? '–' : `${toPercent(r.rate)}%`,
          ])}
        />
      }
    />
  );
}

function Bars({ rows }: { rows: Row[] }) {
  const [active, setActive] = useState<string | null>(null);

  return (
    <ul
      aria-label={strings.charts.categoryProgress}
      className="max-h-44 space-y-2.5 overflow-y-auto pt-1 pr-1"
      onPointerLeave={() => setActive(null)}
    >
      {rows.map((r) => {
        const percent = toPercent(r.rate);
        const shown = active === r.categoryId;
        return (
          <li
            key={r.categoryId}
            tabIndex={0}
            aria-label={
              r.total === 0
                ? `${r.name}: ${strings.charts.categoryNoTodos}`
                : strings.charts.categoryRow(r.name, r.completed, r.total, percent)
            }
            onPointerEnter={() => setActive(r.categoryId)}
            onFocus={() => setActive(r.categoryId)}
            onBlur={() => setActive(null)}
            className="focus-visible:ring-ring/50 rounded-sm text-xs outline-none focus-visible:ring-[3px]"
          >
            <div className="mb-1 flex items-baseline gap-2" aria-hidden>
              <span className="min-w-0 flex-1 truncate">{r.name}</span>
              {/* 끝 라벨은 숫자 하나(완료율). hover·focus 때만 완료/전체를 보여 준다 */}
              <span
                className={`tabular-nums ${r.total === 0 ? 'text-muted-foreground' : 'font-medium'}`}
              >
                {r.total === 0
                  ? strings.charts.categoryNoTodos
                  : shown
                    ? `${r.completed} / ${r.total} ${strings.charts.colCompleted}`
                    : `${percent}%`}
              </span>
            </div>
            <div className="bg-chart-track h-2.5 rounded-[4px]" aria-hidden>
              {r.completed > 0 && (
                <div
                  data-slot="bar"
                  className={`h-full rounded-[4px] transition-[width] duration-200 ${CATEGORY_BG_CLASS[r.color]}`}
                  style={{ width: `${percent}%` }}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
