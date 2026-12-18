import { AlertCircle, CalendarDays, Clock } from 'lucide-react';
import { formatFullDate, formatRelativeDate, getDueStatus } from '@/lib/date';
import { strings } from '@/lib/strings';
import type { Todo } from '@/types';

const STATUS_CLASS = {
  overdue: 'text-red-600 dark:text-red-400 font-medium',
  // orange-600은 흰 배경 대비 3.6:1이라 AA(4.5:1)를 넘는 700을 쓴다
  today: 'text-orange-700 dark:text-orange-400 font-medium',
  upcoming: 'text-muted-foreground',
  none: '',
} as const;

/** 마감일 상대 표기 (F-05). 색뿐 아니라 아이콘과 문구로도 상태를 구분한다. */
export function DueDateLabel({ todo, now }: { todo: Todo; now: Date }) {
  if (!todo.dueDate) return null;
  const status = getDueStatus(todo, now);
  const Icon = status === 'overdue' ? AlertCircle : status === 'today' ? Clock : CalendarDays;
  const fullDate = formatFullDate(todo.dueDate);

  return (
    <time
      dateTime={todo.dueDate}
      title={fullDate}
      data-status={status}
      className={`inline-flex items-center gap-1 ${STATUS_CLASS[status]}`}
    >
      <Icon className="size-3.5" aria-hidden />
      <span className="sr-only">{strings.todo.duePrefix} </span>
      {formatRelativeDate(todo.dueDate, strings.due, now)}
    </time>
  );
}
