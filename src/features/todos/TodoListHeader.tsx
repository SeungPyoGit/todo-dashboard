import { lazy, Suspense, useState, type DragEvent } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { strings } from '@/lib/strings';
import { selectColumns, selectFilter, selectMoveColumn, selectSetSort } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import type { ColumnKey } from '@/types';
import { COL, ROW_GRID } from './columns';

const ColumnSettings = lazy(() =>
  import('./ColumnSettings').then((m) => ({ default: m.ColumnSettings })),
);

const cols = strings.list.columns;
const DRAG_TYPE = 'application/x-todo-column';

/**
 * 컬럼 머리글 (넓은 화면에서만 보인다).
 * - 누르면 그 컬럼으로 정렬, 다시 누르면 방향이 바뀐다 (F-10)
 * - 마우스로 끌어 다른 머리글 위에 놓으면 그 자리로 옮긴다
 * - 키보드로는 끝의 '컬럼 순서 설정' 버튼에서 옮긴다
 */
export function TodoListHeader() {
  const columns = useTodoStore(selectColumns);
  const filter = useTodoStore(selectFilter);
  const setSort = useTodoStore(selectSetSort);
  const moveColumn = useTodoStore(selectMoveColumn);
  const [dragging, setDragging] = useState<ColumnKey | null>(null);
  const [dropTarget, setDropTarget] = useState<ColumnKey | null>(null);
  const [settingsOpen, setSettingsOpen] = useState<boolean | null>(null); // null = 아직 안 불러옴

  const onDrop = (e: DragEvent, target: ColumnKey) => {
    e.preventDefault();
    const key = e.dataTransfer.getData(DRAG_TYPE) as ColumnKey;
    if (key && key !== target) moveColumn(key, columns.indexOf(target));
    setDragging(null);
    setDropTarget(null);
  };

  return (
    <div
      role="group"
      aria-label={strings.list.headerLabel}
      className={`text-muted-foreground hidden border-b px-2 pb-1 text-xs font-medium ${ROW_GRID}`}
    >
      {columns.map((key) => {
        const active = filter.sortBy === key;
        const Icon = !active ? ArrowUpDown : filter.sortDir === 'asc' ? ArrowUp : ArrowDown;
        return (
          <div
            key={key}
            draggable
            data-column={key}
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_TYPE, key);
              e.dataTransfer.effectAllowed = 'move';
              setDragging(key);
            }}
            onDragEnd={() => {
              setDragging(null);
              setDropTarget(null);
            }}
            onDragOver={(e) => {
              if (!dragging || dragging === key) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              setDropTarget(key);
            }}
            onDragLeave={() => setDropTarget((t) => (t === key ? null : t))}
            onDrop={(e) => onDrop(e, key)}
            className={`min-w-0 cursor-grab rounded-sm border-l-2 active:cursor-grabbing ${
              dropTarget === key ? 'border-primary' : 'border-transparent'
            } ${dragging === key ? 'opacity-50' : ''} ${COL[key]}`}
          >
            <button
              type="button"
              onClick={() => setSort(key)}
              data-slot="column-sort"
              className={`hover:text-foreground focus-visible:ring-ring/50 inline-flex max-w-full items-center gap-1 rounded-sm px-1 py-1 outline-none focus-visible:ring-[3px] ${
                active ? 'text-foreground' : ''
              }`}
            >
              <span className="truncate">{cols[key]}</span>
              <Icon className={`size-3.5 shrink-0 ${active ? '' : 'opacity-40'}`} aria-hidden />
              {active && (
                <span className="sr-only">
                  {strings.list.sortedState(strings.filters.sortDir[filter.sortDir])}
                </span>
              )}
            </button>
          </div>
        );
      })}

      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setSettingsOpen(true)}
        aria-label={strings.list.columnSettings}
        title={strings.list.columnSettings}
        className={COL.actions}
      >
        <Columns3 />
      </Button>
      <Suspense fallback={null}>
        {settingsOpen !== null && (
          <ColumnSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
        )}
      </Suspense>
    </div>
  );
}
