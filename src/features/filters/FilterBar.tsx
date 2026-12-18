import { useMemo, type ReactNode } from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from 'cn';
import { strings } from '@/lib/strings';
import {
  isFilterActive,
  matchesFilter,
  matchesQuery,
  selectCategories,
  selectFilter,
  selectResetFilter,
  selectSearchQuery,
  selectSetFilter,
  selectSetSort,
  selectTodos,
} from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import {
  COLUMN_KEYS,
  DEFAULT_SORT_DIR,
  type Priority,
  type SortKey,
  type StatusFilter,
} from '@/types';

const STATUSES: StatusFilter[] = ['all', 'active', 'completed'];
const PRIORITIES: Priority[] = ['high', 'medium', 'low'];
const ALL = '';

/** 필터·정렬 바 (F-10). 바뀐 값은 스토어에 저장돼 새로고침 후에도 남는다. */
export function FilterBar() {
  const filter = useTodoStore(selectFilter);
  const categories = useTodoStore(selectCategories);
  const todos = useTodoStore(selectTodos);
  const query = useTodoStore(selectSearchQuery);
  const setFilter = useTodoStore(selectSetFilter);
  const setSort = useTodoStore(selectSetSort);
  const resetFilter = useTodoStore(selectResetFilter);

  // 개수만 필요하므로 정렬 없이 센다
  const shown = useMemo(() => {
    const now = new Date();
    return todos.filter((t) => matchesFilter(t, filter, now) && matchesQuery(t, query)).length;
  }, [todos, filter, query]);
  const active = isFilterActive(filter, query);

  return (
    <section
      aria-label={strings.filters.label}
      className="bg-card flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm"
    >
      <div
        role="group"
        aria-label={strings.filters.statusLabel}
        className="flex rounded-md border p-0.5"
      >
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={filter.status === s}
            onClick={() => setFilter({ status: s })}
            className="text-muted-foreground hover:text-foreground aria-pressed:bg-accent aria-pressed:text-foreground focus-visible:ring-ring/50 rounded-sm px-3 py-1 outline-none focus-visible:ring-[3px] aria-pressed:font-medium"
          >
            {strings.filters.status[s]}
          </button>
        ))}
      </div>

      <NativeSelect
        label={strings.filters.category}
        value={filter.categoryId ?? ALL}
        onChange={(v) => setFilter({ categoryId: v === ALL ? null : v })}
      >
        <option value={ALL}>{strings.filters.allCategories}</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </NativeSelect>

      <NativeSelect
        label={strings.filters.priority}
        value={filter.priority ?? ALL}
        onChange={(v) => setFilter({ priority: v === ALL ? null : (v as Priority) })}
      >
        <option value={ALL}>{strings.filters.allPriorities}</option>
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>
            {strings.priority[p]}
          </option>
        ))}
      </NativeSelect>

      {filter.due !== 'any' && (
        <span className="bg-secondary inline-flex h-8 items-center gap-1 rounded-md pr-1 pl-2.5">
          {strings.filters.due[filter.due]}
          <button
            type="button"
            onClick={() => setFilter({ due: 'any' })}
            aria-label={strings.filters.clearDue(strings.filters.due[filter.due])}
            className="text-muted-foreground hover:text-foreground rounded-sm p-0.5"
          >
            <X className="size-3.5" />
          </button>
        </span>
      )}

      <div className="ml-auto flex items-center gap-2">
        <span className="text-muted-foreground text-xs tabular-nums" aria-live="polite">
          {active && strings.filters.resultCount(shown, todos.length)}
        </span>
        {active && (
          <Button variant="ghost" size="sm" onClick={resetFilter}>
            {strings.filters.reset}
          </Button>
        )}
        <NativeSelect
          label={strings.filters.sort}
          value={filter.sortBy}
          onChange={(v) => setSort(v as SortKey, DEFAULT_SORT_DIR[v as SortKey])}
        >
          {COLUMN_KEYS.map((s) => (
            <option key={s} value={s}>
              {strings.filters.sortBy[s]}
            </option>
          ))}
        </NativeSelect>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setSort(filter.sortBy, filter.sortDir === 'asc' ? 'desc' : 'asc')}
          aria-label={strings.filters.toggleSortDir(strings.filters.sortDir[filter.sortDir])}
          title={strings.filters.sortDir[filter.sortDir]}
          data-slot="sort-dir"
          data-dir={filter.sortDir}
        >
          {filter.sortDir === 'asc' ? <ArrowUpNarrowWide /> : <ArrowDownWideNarrow />}
        </Button>
      </div>
    </section>
  );
}

/** 기본 select: 메인 번들을 가볍게 유지하고 모바일에서 OS 선택기를 그대로 쓴다 */
function NativeSelect({
  label,
  value,
  onChange,
  children,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-8 rounded-md border px-2 outline-none focus-visible:ring-[3px] dark:bg-input/30',
        className,
      )}
    >
      {children}
    </select>
  );
}
