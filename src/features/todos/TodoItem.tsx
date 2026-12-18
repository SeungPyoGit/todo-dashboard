import { memo, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Minus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CATEGORY_BG_CLASS } from '@/lib/categoryColors';
import { formatFullDate, formatShortDate, isoToLocalDate } from '@/lib/date';
import { getProgress } from '@/lib/progress';
import type { TodoDateField } from '@/lib/todoDates';
import { strings } from '@/lib/strings';
import { PROGRESS_STEPS, type Category, type Progress, type Todo } from '@/types';
import { COL, ROW_GRID } from './columns';
import { DueDateLabel } from './DueDateLabel';

interface TodoItemProps {
  todo: Todo;
  category: Category | undefined;
  now: Date;
  onToggle: (id: string) => void;
  onProgress: (id: string, progress: Progress) => void;
  onPickDate: (id: string, field: TodoDateField, anchor: HTMLElement) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

const PROGRESS_CLASS: Record<Progress, string> = {
  todo: 'text-muted-foreground',
  doing:
    'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200',
  done: 'text-muted-foreground',
};

const PRIORITY_ICON = { high: ArrowUp, medium: Minus, low: ArrowDown } as const;

const cols = strings.list.columns;

/**
 * 할 일 한 줄. 넓은 화면에서는 컬럼(등록일·완료일·내용·진행사항·마감일·우선순위·카테고리·비고),
 * 좁은 화면에서는 제목 아래로 정보가 줄바꿈되는 카드 형태다.
 * 행 전체를 누르면 상세 패널이 열린다: '열기' 버튼은 제목만 담고(보이는 글자 = 읽히는 이름)
 * ::after로 행 전체를 덮는다. 체크박스·진행사항·삭제는 z-10으로 그 위에 있다.
 */
export const TodoItem = memo(function TodoItem({
  todo,
  category,
  now,
  onToggle,
  onProgress,
  onPickDate,
  onOpen,
  onDelete,
}: TodoItemProps) {
  const progress = getProgress(todo);
  const created = isoToLocalDate(todo.createdAt);
  const completed = todo.completedAt ? isoToLocalDate(todo.completedAt) : undefined;
  const PriorityIcon = PRIORITY_ICON[todo.priority];

  return (
    <li
      data-completed={todo.completed || undefined}
      data-progress={progress}
      // content-visibility: 화면 밖 행은 레이아웃·그리기를 건너뛴다 (1,000개에서 반응 100ms 이내)
      className={`group hover:bg-accent/50 relative flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-2 py-2 transition-colors duration-150 [contain-intrinsic-size:auto_4.5rem] [content-visibility:auto] xl:[contain-intrinsic-size:auto_3rem] ${ROW_GRID}`}
    >
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => onToggle(todo.id)}
        aria-label={strings.todo.toggle(todo.title)}
        className={`relative z-10 ${COL.check}`}
      />

      <div className={`min-w-0 flex-1 ${COL.title}`}>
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
            // 내용 글자 크기는 화면 폭과 상관없이 14px로 고정한다 (줄 높이도 고정해 행 높이가 흔들리지 않게)
            className={`block truncate text-sm leading-5 ${todo.completed ? 'text-muted-foreground line-through' : ''}`}
          >
            {todo.title}
          </span>
        </button>
        {todo.completed && <span className="sr-only">{strings.todo.completed}</span>}
      </div>

      {/* 좁은 화면: 제목 아래 한 줄(필요하면 여러 줄). 넓은 화면: display:contents로 각 칸이 컬럼에 놓인다 */}
      <div className="order-2 flex basis-full flex-wrap items-center gap-x-3 gap-y-1 pl-7 text-xs xl:contents xl:text-sm">
        <select
          value={progress}
          onChange={(e) => onProgress(todo.id, e.target.value as Progress)}
          aria-label={strings.todo.progress(todo.title)}
          data-slot="todo-progress"
          className={`border-input focus-visible:ring-ring/50 relative z-10 h-7 cursor-pointer rounded-md border bg-transparent px-1.5 text-xs outline-none focus-visible:ring-[3px] xl:w-full ${PROGRESS_CLASS[progress]} ${COL.progress}`}
        >
          {PROGRESS_STEPS.map((p) => (
            <option key={p} value={p}>
              {strings.progress[p]}
            </option>
          ))}
        </select>

        <DateButton
          col={COL.dueDate}
          label={cols.dueDate}
          empty={!todo.dueDate}
          onClick={(el) => onPickDate(todo.id, 'dueDate', el)}
        >
          <DueDateLabel todo={todo} now={now} />
        </DateButton>

        <Cell col={COL.priority} hideOnCard={todo.priority === 'medium'}>
          <span className="text-muted-foreground inline-flex items-center gap-1">
            <PriorityIcon className="size-3.5" aria-hidden />
            <span className="sr-only">{strings.todo.priorityPrefix} </span>
            {strings.priority[todo.priority]}
          </span>
        </Cell>

        <Cell col={COL.category} empty={!category}>
          {category && (
            <span className="text-muted-foreground inline-flex min-w-0 items-center gap-1.5">
              <span
                className={`size-2 shrink-0 rounded-full ${CATEGORY_BG_CLASS[category.color]}`}
                aria-hidden
              />
              <span className="sr-only">{strings.todo.categoryPrefix} </span>
              <span className="truncate">{category.name}</span>
            </span>
          )}
        </Cell>

        <DateButton
          col={COL.createdAt}
          label={cols.createdAt}
          onClick={(el) => onPickDate(todo.id, 'createdAt', el)}
        >
          <DateValue label={cols.createdAt} value={created} now={now} />
        </DateButton>

        <DateButton
          col={COL.completedAt}
          label={cols.completedAt}
          empty={!completed}
          onClick={(el) => onPickDate(todo.id, 'completedAt', el)}
        >
          {completed && <DateValue label={cols.completedAt} value={completed} now={now} />}
        </DateButton>

        <Cell col={COL.note} empty={!todo.note} className="max-xl:basis-full">
          <span className="text-muted-foreground block truncate" title={todo.note}>
            <span className="xl:sr-only">{cols.note} · </span>
            {todo.note}
          </span>
        </Cell>
      </div>

      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => onDelete(todo.id)}
        aria-label={strings.todo.remove(todo.title)}
        className={`text-muted-foreground relative z-10 order-1 xl:order-none xl:opacity-0 xl:group-hover:opacity-100 xl:focus-visible:opacity-100 ${COL.actions}`}
      >
        <Trash2 />
      </Button>
    </li>
  );
});

/**
 * 한 칸. 값이 없으면 넓은 화면에서는 '–'를 보이고, 카드 형태에서는 칸을 숨긴다.
 * hideOnCard: 값은 있지만 카드 형태에서는 굳이 보이지 않을 칸(우선순위 '보통').
 */
function Cell({
  col,
  empty = false,
  hideOnCard = false,
  className = '',
  children,
}: {
  col: string;
  empty?: boolean;
  hideOnCard?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  if (empty) {
    return (
      <span aria-hidden className={`text-muted-foreground max-xl:hidden ${col}`}>
        {strings.list.empty}
      </span>
    );
  }
  return (
    <span className={`min-w-0 ${hideOnCard ? 'max-xl:hidden' : ''} ${className} ${col}`}>
      {children}
    </span>
  );
}

/**
 * 날짜 칸: 누르면 달력이 열린다(목록에 하나뿐인 달력을 이 버튼 옆에 띄운다).
 * 값이 없으면 넓은 화면에서는 '–' 버튼(낭독: '완료일 선택'), 카드 형태에서는 숨긴다.
 */
function DateButton({
  col,
  label,
  empty = false,
  onClick,
  children,
}: {
  col: string;
  label: string;
  empty?: boolean;
  onClick: (el: HTMLElement) => void;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      // 빈 칸은 '–'만 보이므로 이름을 따로 준다. 값이 있으면 보이는 글자가 곧 이름이다
      aria-label={empty ? strings.list.pickDate(label) : undefined}
      data-slot="todo-date"
      onClick={(e) => onClick(e.currentTarget)}
      className={`hover:bg-accent focus-visible:ring-ring/50 relative z-10 -mx-1 min-w-0 justify-self-start rounded-sm px-1 text-left outline-none focus-visible:ring-[3px] ${empty ? 'text-muted-foreground max-xl:hidden' : ''} ${col}`}
    >
      {empty ? strings.list.empty : children}
    </button>
  );
}

/** 등록일·완료일: 카드 형태에서는 이름표를 보이고, 넓은 화면에서는 머리글이 대신하므로 낭독용으로만 둔다 */
function DateValue({ label, value, now }: { label: string; value: string; now: Date }) {
  return (
    <time dateTime={value} title={formatFullDate(value)} className="text-muted-foreground">
      <span className="xl:sr-only">{label} </span>
      {formatShortDate(value, now)}
    </time>
  );
}
