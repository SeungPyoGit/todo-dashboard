import { memo } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CATEGORY_BG_CLASS } from '@/lib/categoryColors';
import { strings } from '@/lib/strings';
import type { Category, Todo } from '@/types';
import { DueDateLabel } from './DueDateLabel';

interface TodoItemProps {
  todo: Todo;
  category: Category | undefined;
  now: Date;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

export const TodoItem = memo(function TodoItem({
  todo,
  category,
  now,
  onToggle,
  onOpen,
  onDelete,
}: TodoItemProps) {
  return (
    <li
      data-completed={todo.completed || undefined}
      className="group hover:bg-accent/50 flex items-center gap-3 rounded-md px-2 py-2 transition-colors duration-150 data-[completed]:opacity-60"
    >
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => onToggle(todo.id)}
        aria-label={strings.todo.toggle(todo.title)}
      />

      <button
        type="button"
        onClick={() => onOpen(todo.id)}
        aria-label={strings.todo.open(todo.title)}
        data-slot="todo-open"
        data-todo-id={todo.id}
        className="focus-visible:ring-ring/50 min-w-0 flex-1 rounded-sm text-left outline-none focus-visible:ring-[3px]"
      >
        <span
          data-slot="todo-title"
          className={`block truncate ${todo.completed ? 'text-muted-foreground line-through' : ''}`}
        >
          {todo.title}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
          <DueDateLabel todo={todo} now={now} />
          {todo.priority !== 'medium' && (
            <span className="text-muted-foreground inline-flex items-center gap-1">
              {todo.priority === 'high' ? (
                <ArrowUp className="size-3.5" aria-hidden />
              ) : (
                <ArrowDown className="size-3.5" aria-hidden />
              )}
              <span className="sr-only">{strings.todo.priorityPrefix} </span>
              {strings.priority[todo.priority]}
            </span>
          )}
          {category && (
            <span className="text-muted-foreground inline-flex items-center gap-1.5">
              <span
                className={`size-2 rounded-full ${CATEGORY_BG_CLASS[category.color]}`}
                aria-hidden
              />
              <span className="sr-only">{strings.todo.categoryPrefix} </span>
              {category.name}
            </span>
          )}
          {todo.completed && <span className="sr-only">{strings.todo.completed}</span>}
        </span>
      </button>

      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => onDelete(todo.id)}
        aria-label={strings.todo.remove(todo.title)}
        className="text-muted-foreground md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
      >
        <Trash2 />
      </Button>
    </li>
  );
});
