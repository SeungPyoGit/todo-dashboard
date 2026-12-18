import { useMemo, type RefObject } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { strings } from '@/lib/strings';
import { getDateBounds, getTodoDate, type TodoDateField } from '@/lib/todoDates';
import { selectSetTodoDate, selectTodoById, selectUpdateTodo } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import { TodoCalendar } from './dateCalendar';

export interface DatePickTarget {
  id: string;
  field: TodoDateField;
  anchor: HTMLElement;
}

const LABEL: Record<TodoDateField, string> = {
  createdAt: strings.list.columns.createdAt,
  completedAt: strings.list.columns.completedAt,
  dueDate: strings.list.columns.dueDate,
};

/**
 * 목록의 날짜 칸(등록일·완료일·마감일)을 누르면 그 칸 옆에 뜨는 달력.
 * 행마다 달력을 두면 1,000개에서 무거워서, 목록 전체에 하나만 두고 누른 칸에 붙인다.
 */
export function DatePickerPopover({
  target,
  onClose,
}: {
  target: DatePickTarget | null;
  onClose: () => void;
}) {
  const todo = useTodoStore(selectTodoById(target?.id ?? null));
  const updateTodo = useTodoStore(selectUpdateTodo);
  const setTodoDate = useTodoStore(selectSetTodoDate);
  const anchorRef = useMemo<RefObject<HTMLElement>>(
    () => ({ current: target?.anchor ?? document.body }),
    [target],
  );

  if (!target || !todo) return null;
  const { field } = target;
  const label = LABEL[field];
  const value = getTodoDate(todo, field);
  const bounds = getDateBounds(todo, field);

  const pick = (date: string) => {
    if (field === 'dueDate') {
      updateTodo(todo.id, { dueDate: date });
    } else {
      const result = setTodoDate(todo.id, field, date);
      if (!result.ok) toast.error(result.error);
    }
    onClose();
  };

  return (
    <Popover open onOpenChange={(open) => !open && onClose()}>
      <PopoverAnchor virtualRef={anchorRef} />
      <PopoverContent
        className="w-auto p-0"
        align="start"
        role="dialog"
        aria-label={strings.list.pickerLabel(label, todo.title)}
        onCloseAutoFocus={(e) => {
          // 달력을 닫으면 누른 날짜 칸으로 포커스를 돌려준다
          e.preventDefault();
          if (target.anchor.isConnected) target.anchor.focus();
        }}
      >
        <TodoCalendar value={value} min={bounds.min} max={bounds.max} onSelect={pick} />
        {field === 'dueDate' && value && (
          <div className="border-t p-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                updateTodo(todo.id, { dueDate: undefined });
                onClose();
              }}
            >
              <X aria-hidden />
              {strings.list.clearDate(label)}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
