import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Menu, Monitor, Moon, Plus, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { FilterBar } from '@/features/filters/FilterBar';
import { SearchInput } from '@/features/filters/SearchInput';
import { CategoryProgress } from '@/features/stats/CategoryProgress';
import { SummaryCards } from '@/features/stats/SummaryCards';
import { WeeklyChart } from '@/features/stats/WeeklyChart';
import { TodoForm } from '@/features/todos/TodoForm';
import { focusRow, TODO_LIST_ID } from '@/features/todos/listFocus';
import { TodoList } from '@/features/todos/TodoList';
import { useDeleteWithUndo } from '@/features/todos/useDeleteWithUndo';
import { strings } from '@/lib/strings';
import {
  selectClearStorageError,
  selectSetTheme,
  selectStorageError,
  selectTheme,
} from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import { SidebarContent } from './SidebarContent';
import { nextTheme, useApplyTheme } from './theme';
import { useShortcuts } from './useShortcuts';

// 처음 열 때 불러와 초기 JS를 줄인다 (PRD: 초기 JS 200KB 이하)
const TodoDetailPanel = lazy(() =>
  import('@/features/todos/TodoDetailPanel').then((m) => ({ default: m.TodoDetailPanel })),
);
const ShortcutHelp = lazy(() =>
  import('./ShortcutHelp').then((m) => ({ default: m.ShortcutHelp })),
);
const MobileSidebar = lazy(() =>
  import('./MobileSidebar').then((m) => ({ default: m.MobileSidebar })),
);

const THEME_ICON = { system: Monitor, light: Sun, dark: Moon } as const;

export function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panelRequested, setPanelRequested] = useState(false);
  const [helpOpen, setHelpOpen] = useState<boolean | null>(null); // null = 아직 안 불러옴
  const [menuOpen, setMenuOpen] = useState<boolean | null>(null);
  const quickAddRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const deleteWithUndo = useDeleteWithUndo();
  const theme = useTodoStore(selectTheme);
  const setTheme = useTodoStore(selectSetTheme);
  const resolvedTheme = useApplyTheme(theme);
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

  useShortcuts({
    newTodo: focusQuickAdd,
    search: () => searchRef.current?.focus(),
    help: () => setHelpOpen(true),
    enterList: () => focusRow(document.getElementById(TODO_LIST_ID), 0),
  });

  const ThemeIcon = THEME_ICON[theme];

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3 sm:flex-nowrap sm:gap-4 md:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={strings.sidebar.openMenu}
          aria-expanded={menuOpen === true}
          onClick={() => setMenuOpen(true)}
        >
          <Menu />
        </Button>
        <h1 className="text-lg font-semibold">{strings.appTitle}</h1>
        <div className="order-last w-full sm:order-none sm:ml-auto sm:w-auto">
          <SearchInput ref={searchRef} />
        </div>
        <div className="ml-auto flex items-center gap-1 sm:ml-0">
          <Button
            variant="ghost"
            size="icon"
            aria-label={strings.theme.label(strings.theme[theme])}
            title={strings.theme.label(strings.theme[theme])}
            data-resolved={resolvedTheme}
            onClick={() => setTheme(nextTheme(theme))}
          >
            <ThemeIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:inline-flex"
            aria-label={strings.shortcuts.open}
            title={strings.shortcuts.open}
            onClick={() => setHelpOpen(true)}
          >
            <Keyboard />
          </Button>
          <Button onClick={focusQuickAdd}>
            <Plus aria-hidden />
            {strings.header.newTodo}
            <kbd className="ml-1 hidden text-xs opacity-70 sm:inline">
              {strings.header.newTodoShortcut}
            </kbd>
          </Button>
        </div>
      </header>

      <div className="flex flex-1">
        <aside
          aria-label={strings.sidebar.label}
          className="bg-sidebar hidden w-56 shrink-0 border-r p-4 md:block"
        >
          <SidebarContent idPrefix="desktop" />
        </aside>

        <main className="min-w-0 flex-1 space-y-4 p-4 md:p-6">
          {/* 화면 구성: 요약 카드 4개(F-09) → 차트 2개(F-12) → 필터(F-10) → 목록 */}
          <SummaryCards />

          <div className="grid gap-4 lg:grid-cols-3">
            <WeeklyChart className="lg:col-span-2" />
            <CategoryProgress />
          </div>

          <FilterBar />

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

      <Suspense fallback={null}>
        {panelRequested && (
          <TodoDetailPanel
            todoId={selectedId}
            onClose={() => setSelectedId(null)}
            onDelete={handleDelete}
          />
        )}
        {helpOpen !== null && <ShortcutHelp open={helpOpen} onOpenChange={setHelpOpen} />}
        {menuOpen !== null && <MobileSidebar open={menuOpen} onOpenChange={setMenuOpen} />}
      </Suspense>
      <Toaster theme={resolvedTheme} position="bottom-center" />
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
