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

/**
 * 할 일 한 줄. 행 전체를 누르면 상세 패널이 열린다.
 * '열기' 버튼은 제목만 담고(접근성: 보이는 글자 = 읽히는 이름), ::after로 행 전체를 덮어 클릭 영역을 넓힌다.
 * 완료 항목은 투명도 대신 흐린 글자색으로 구분해 대비 4.5:1을 지킨다.
 */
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
      // content-visibility: 화면 밖 행은 레이아웃·그리기를 건너뛴다 (1,000개에서 반응 100ms 이내)
      className="group hover:bg-accent/50 relative flex items-center gap-3 rounded-md px-2 py-2 transition-colors duration-150 [contain-intrinsic-size:auto_3.25rem] [content-visibility:auto]"
    >
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => onToggle(todo.id)}
        aria-label={strings.todo.toggle(todo.title)}
        className="relative z-10"
      />

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onOpen(todo.id)}
          aria-label={strings.todo.open(todo.title)}
          data-slot="todo-open"
          data-todo-id={todo.id}
          className="focus-visible:after:ring-ring/50 block w-full text-left outline-none after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:after:ring-[3px]"
        >
          <span
            data-slot="todo-title"
            className={`block truncate ${todo.completed ? 'text-muted-foreground line-through' : ''}`}
          >
            {todo.title}
          </span>
        </button>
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
      </div>

      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => onDelete(todo.id)}
        aria-label={strings.todo.remove(todo.title)}
        className="text-muted-foreground relative z-10 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
      >
        <Trash2 />
      </Button>
    </li>
  );
});
