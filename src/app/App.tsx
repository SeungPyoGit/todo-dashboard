import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { CategoryEditor } from '@/features/categories/CategoryEditor';
import { CategoryList } from '@/features/categories/CategoryList';
import { TodoForm } from '@/features/todos/TodoForm';
import { TodoList } from '@/features/todos/TodoList';
import { useDeleteWithUndo } from '@/features/todos/useDeleteWithUndo';
import { strings } from '@/lib/strings';
import { selectClearStorageError, selectStorageError, selectTheme } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

// 상세 패널(Select·Popover·Calendar 포함)은 처음 열 때 불러와 초기 JS를 줄인다 (PRD: 초기 JS 200KB 이하)
const TodoDetailPanel = lazy(() =>
  import('@/features/todos/TodoDetailPanel').then((m) => ({ default: m.TodoDetailPanel })),
);

export function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panelRequested, setPanelRequested] = useState(false);
  const quickAddRef = useRef<HTMLInputElement>(null);
  const deleteWithUndo = useDeleteWithUndo();
  const theme = useTodoStore(selectTheme);
  useStorageErrorToast();

  const focusQuickAdd = () => quickAddRef.current?.focus();
  // TodoItem이 memo라서 콜백 참조를 고정한다
  const openDetail = useCallback((id: string) => {
    setPanelRequested(true);
    setSelectedId(id);
  }, []);
  const handleDelete = useCallback(
    (id: string) => {
      setSelectedId((current) => (current === id ? null : current));
      deleteWithUndo(id);
    },
    [deleteWithUndo],
  );

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center gap-4 border-b px-4 py-3 md:px-6">
        <h1 className="text-lg font-semibold">{strings.appTitle}</h1>
        <div className="text-muted-foreground ml-auto hidden h-9 w-64 items-center gap-2 rounded-md border px-3 text-sm sm:flex">
          <Search className="size-4" aria-hidden />
          <span>{strings.header.searchPlaceholder}</span>
        </div>
        <Button className="ml-auto sm:ml-0" onClick={focusQuickAdd}>
          <Plus aria-hidden />
          {strings.header.newTodo}
          <kbd className="ml-1 text-xs opacity-70">{strings.header.newTodoShortcut}</kbd>
        </Button>
      </header>

      <div className="flex flex-1">
        <aside
          aria-label={strings.sidebar.label}
          className="bg-sidebar hidden w-56 shrink-0 space-y-6 border-r p-4 text-sm md:block"
        >
          <nav aria-label={strings.sidebar.viewsHeading}>
            <h2 className="text-muted-foreground mb-2 text-xs font-medium">
              {strings.sidebar.viewsHeading}
            </h2>
            <ul className="space-y-1">
              {Object.values(strings.sidebar.views).map((label) => (
                <li key={label} className="rounded-md px-2 py-1.5">
                  {label}
                </li>
              ))}
            </ul>
          </nav>
          <section aria-labelledby="categories-heading" className="space-y-3">
            <h2 id="categories-heading" className="text-muted-foreground text-xs font-medium">
              {strings.sidebar.categoriesHeading}
            </h2>
            <CategoryList />
            <CategoryEditor />
          </section>
        </aside>

        <main className="min-w-0 flex-1 space-y-4 p-4 md:p-6">
          <section
            aria-label={strings.summary.heading}
            className="grid grid-cols-2 gap-4 lg:grid-cols-4"
          >
            {[
              strings.summary.total,
              strings.summary.dueToday,
              strings.summary.overdue,
              strings.summary.weeklyCompletion,
            ].map((label) => (
              <div key={label} className="bg-card rounded-lg border p-4">
                <p className="text-muted-foreground text-sm">{label}</p>
                <p className="mt-1 text-2xl font-semibold">–</p>
              </div>
            ))}
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="bg-card h-48 rounded-lg border p-4 lg:col-span-2">
              <h2 className="text-sm font-medium">{strings.charts.weekly}</h2>
            </section>
            <section className="bg-card h-48 rounded-lg border p-4">
              <h2 className="text-sm font-medium">{strings.charts.categoryProgress}</h2>
            </section>
          </div>

          <section aria-label={strings.filters.label} className="h-12 rounded-lg border" />

          <section
            aria-labelledby="list-heading"
            className="bg-card space-y-3 rounded-lg border p-4"
          >
            <h2 id="list-heading" className="text-sm font-medium">
              {strings.list.heading}
            </h2>
            <TodoForm ref={quickAddRef} />
            <TodoList onOpen={openDetail} onDelete={handleDelete} onAddFirst={focusQuickAdd} />
          </section>
        </main>
      </div>

      {panelRequested && (
        <Suspense fallback={null}>
          <TodoDetailPanel
            todoId={selectedId}
            onClose={() => setSelectedId(null)}
            onDelete={handleDelete}
          />
        </Suspense>
      )}
      <Toaster theme={theme} position="bottom-center" />
    </div>
  );
}

/** 저장 실패를 사용자에게 알린다 (PRD 비기능 요구사항: 데이터 안정성) */
function useStorageErrorToast() {
  const storageError = useTodoStore(selectStorageError);
  const clearStorageError = useTodoStore(selectClearStorageError);

  useEffect(() => {
    if (!storageError) return;
    toast.error(storageError, {
      id: 'storage-error',
      duration: Infinity,
      onDismiss: clearStorageError,
    });
  }, [storageError, clearStorageError]);
}
