import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { strings } from '@/lib/strings';
import {
  orderForDisplay,
  selectCategories,
  selectTodos,
  selectToggleTodo,
} from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import { TodoItem } from './TodoItem';

interface TodoListProps {
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onAddFirst: () => void;
}

export function TodoList({ onOpen, onDelete, onAddFirst }: TodoListProps) {
  const todos = useTodoStore(selectTodos);
  const categories = useTodoStore(selectCategories);
  const toggleTodo = useTodoStore(selectToggleTodo);

  const ordered = useMemo(() => orderForDisplay(todos), [todos]);
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const now = new Date();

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

  return (
    <ul aria-label={strings.list.heading} className="divide-y">
      {ordered.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          category={todo.categoryId ? categoryById.get(todo.categoryId) : undefined}
          now={now}
          onToggle={toggleTodo}
          onOpen={onOpen}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
