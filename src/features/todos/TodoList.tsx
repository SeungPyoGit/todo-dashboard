import { useMemo, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { parseLocalDate, todayString } from '@/lib/date';
import { strings } from '@/lib/strings';
import {
  getVisibleTodos,
  selectCategories,
  selectFilter,
  selectResetFilter,
  selectSearchQuery,
  selectSetProgress,
  selectTodos,
  selectToggleTodo,
} from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import { focusRow, ROW_BUTTON, TODO_LIST_ID } from './listFocus';
import { TodoItem } from './TodoItem';
import { TodoListHeader } from './TodoListHeader';

interface TodoListProps {
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onAddFirst: () => void;
}

export function TodoList({ onOpen, onDelete, onAddFirst }: TodoListProps) {
  const todos = useTodoStore(selectTodos);
  const categories = useTodoStore(selectCategories);
  const filter = useTodoStore(selectFilter);
  const query = useTodoStore(selectSearchQuery);
  const toggleTodo = useTodoStore(selectToggleTodo);
  const setProgress = useTodoStore(selectSetProgress);
  const resetFilter = useTodoStore(selectResetFilter);

  const visible = useMemo(() => getVisibleTodos(todos, filter, query), [todos, filter, query]);
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  // TodoItem이 memo라서 매 렌더 새 Date를 넘기면 1,000개가 모두 다시 그려진다.
  // 날짜 판정은 '오늘'만 알면 되므로 날짜가 바뀔 때만 새 값을 만든다 (PRD: 1,000개에서 100ms 이내)
  const today = todayString();
  const now = useMemo(() => parseLocalDate(today), [today]);

  /** F-13: ↑↓ 이동, Space 완료, Del 삭제 (Enter는 버튼 기본 동작으로 상세 열기) */
  const handleKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const target = e.target as HTMLElement;
    if (!target.matches(ROW_BUTTON) || e.altKey || e.ctrlKey || e.metaKey) return;
    const id = target.dataset.todoId;
    if (!id) return;
    const list = e.currentTarget;
    const buttons = Array.from(list.querySelectorAll<HTMLElement>(ROW_BUTTON));
    const index = buttons.indexOf(target);

    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        focusRow(list, index + (e.key === 'ArrowDown' ? 1 : -1));
        break;
      case ' ':
        e.preventDefault();
        toggleTodo(id);
        // 완료하면 행이 아래로 내려가므로 포커스를 그 행에 그대로 둔다
        requestAnimationFrame(() =>
          list.querySelector<HTMLElement>(`${ROW_BUTTON}[data-todo-id="${id}"]`)?.focus(),
        );
        break;
      case 'Delete':
        e.preventDefault();
        onDelete(id);
        // 지운 자리의 다음 행(없으면 이전 행)으로 포커스
        requestAnimationFrame(() => focusRow(list, index));
        break;
    }
  };

  if (todos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-muted-foreground">{strings.list.emptyTitle}</p>
        <Button variant="outline" onClick={onAddFirst}>
          {strings.list.emptyAction}
        </Button>
      </div>
    );
  }

  if (visible.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-muted-foreground">{strings.filters.noResults}</p>
        <Button variant="outline" onClick={resetFilter}>
          {strings.filters.reset}
        </Button>
      </div>
    );
  }

  return (
    <div>
      <TodoListHeader />
      <ul
        id={TODO_LIST_ID}
        aria-label={strings.list.heading}
        className="divide-y"
        onKeyDown={handleKeyDown}
      >
        {visible.map((todo) => (
          <TodoItem
            key={todo.id}
            todo={todo}
            category={todo.categoryId ? categoryById.get(todo.categoryId) : undefined}
            now={now}
            onToggle={toggleTodo}
            onProgress={setProgress}
            onOpen={onOpen}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </div>
  );
}
