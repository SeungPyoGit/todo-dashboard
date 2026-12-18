import { useId, useState } from 'react';
import { CalendarDays, Trash2, X } from 'lucide-react';
import { ko } from 'react-day-picker/locale/ko';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { CATEGORY_BG_CLASS } from '@/lib/categoryColors';
import { formatFullDate, parseLocalDate, toLocalDateString } from '@/lib/date';
import { strings } from '@/lib/strings';
import { getProgress } from '@/lib/progress';
import {
  selectCategories,
  selectSetProgress,
  selectTodoById,
  selectUpdateTodo,
} from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import { LIMITS, PROGRESS_STEPS, type Priority, type Progress, type Todo } from '@/types';

const NO_CATEGORY = '__none__';
const PRIORITIES: Priority[] = ['high', 'medium', 'low'];

interface TodoDetailPanelProps {
  todoId: string | null;
  onClose: () => void;
  onDelete: (id: string) => void;
}

/** 상세 패널 (F-02): 오른쪽에서 열리고 Esc로 닫는다. 변경은 즉시 저장된다. */
export function TodoDetailPanel({ todoId, onClose, onDelete }: TodoDetailPanelProps) {
  const todo = useTodoStore(selectTodoById(todoId));

  return (
    <Sheet open={!!todo} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0 overflow-y-auto">
        <SheetHeader className="border-b">
          <SheetTitle>{strings.detail.heading}</SheetTitle>
          <SheetDescription>{strings.detail.description}</SheetDescription>
        </SheetHeader>
        {todo && <DetailFields key={todo.id} todo={todo} onDelete={onDelete} />}
      </SheetContent>
    </Sheet>
  );
}

function DetailFields({ todo, onDelete }: { todo: Todo; onDelete: (id: string) => void }) {
  const updateTodo = useTodoStore(selectUpdateTodo);
  const setProgress = useTodoStore(selectSetProgress);
  const categories = useTodoStore(selectCategories);
  const [titleDraft, setTitleDraft] = useState(todo.title);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [dateOpen, setDateOpen] = useState(false);
  const ids = {
    title: useId(),
    titleError: useId(),
    note: useId(),
    noteError: useId(),
    progress: useId(),
    priority: useId(),
    category: useId(),
    due: useId(),
  };

  const changeTitle = (value: string) => {
    setTitleDraft(value);
    const result = updateTodo(todo.id, { title: value });
    setTitleError(result.ok ? null : result.error);
  };

  const changeNote = (value: string) => {
    const result = updateTodo(todo.id, { note: value === '' ? undefined : value });
    setNoteError(result.ok ? null : result.error);
  };

  return (
    <>
      <div className="flex-1 space-y-5 p-4">
        <div className="space-y-1.5">
          <Label htmlFor={ids.title}>{strings.detail.title}</Label>
          <Input
            id={ids.title}
            value={titleDraft}
            onChange={(e) => changeTitle(e.target.value)}
            onBlur={() => {
              // 잘못된 제목은 저장되지 않았으므로 마지막 저장값으로 되돌린다
              if (titleError) {
                setTitleDraft(todo.title);
                setTitleError(null);
              }
            }}
            aria-invalid={titleError ? true : undefined}
            aria-describedby={titleError ? ids.titleError : undefined}
          />
          {titleError && (
            <p id={ids.titleError} role="alert" className="text-destructive text-sm">
              {titleError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={ids.progress}>{strings.detail.progress}</Label>
          <Select
            value={getProgress(todo)}
            onValueChange={(value) => setProgress(todo.id, value as Progress)}
          >
            <SelectTrigger id={ids.progress} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROGRESS_STEPS.map((p) => (
                <SelectItem key={p} value={p}>
                  {strings.progress[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={ids.note}>{strings.detail.note}</Label>
          <Textarea
            id={ids.note}
            defaultValue={todo.note ?? ''}
            onChange={(e) => changeNote(e.target.value)}
            placeholder={strings.detail.notePlaceholder}
            maxLength={LIMITS.noteMax}
            rows={4}
            aria-invalid={noteError ? true : undefined}
            aria-describedby={noteError ? ids.noteError : undefined}
          />
          {noteError && (
            <p id={ids.noteError} role="alert" className="text-destructive text-sm">
              {noteError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label id={ids.due}>{strings.detail.dueDate}</Label>
          <div className="flex gap-2">
            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  // 이름 = '마감일' + 보이는 날짜 (보이는 글자가 이름에 들어가야 한다, WCAG 2.5.3)
                  aria-labelledby={`${ids.due} ${ids.due}-value`}
                  className="flex-1 justify-start font-normal"
                >
                  <CalendarDays aria-hidden />
                  <span id={`${ids.due}-value`}>
                    {todo.dueDate ? formatFullDate(todo.dueDate) : strings.detail.pickDate}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  locale={ko}
                  selected={todo.dueDate ? parseLocalDate(todo.dueDate) : undefined}
                  defaultMonth={todo.dueDate ? parseLocalDate(todo.dueDate) : undefined}
                  onSelect={(date) => {
                    updateTodo(todo.id, { dueDate: date ? toLocalDateString(date) : undefined });
                    setDateOpen(false);
                  }}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
            {todo.dueDate && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => updateTodo(todo.id, { dueDate: undefined })}
                aria-label={strings.detail.clearDate}
              >
                <X />
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={ids.priority}>{strings.detail.priority}</Label>
          <Select
            value={todo.priority}
            onValueChange={(value) => updateTodo(todo.id, { priority: value as Priority })}
          >
            <SelectTrigger id={ids.priority} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {strings.priority[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={ids.category}>{strings.detail.category}</Label>
          <Select
            value={todo.categoryId ?? NO_CATEGORY}
            onValueChange={(value) =>
              updateTodo(todo.id, { categoryId: value === NO_CATEGORY ? undefined : value })
            }
          >
            <SelectTrigger id={ids.category} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_CATEGORY}>{strings.detail.noCategory}</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <span
                    className={`size-2 rounded-full ${CATEGORY_BG_CLASS[c.color]}`}
                    aria-hidden
                  />
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <SheetFooter className="border-t">
        <Button variant="outline" className="text-destructive" onClick={() => onDelete(todo.id)}>
          <Trash2 aria-hidden />
          {strings.detail.delete}
        </Button>
      </SheetFooter>
    </>
  );
}
