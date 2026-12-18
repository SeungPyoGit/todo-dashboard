import { isoToLocalDate, todayString } from '@/lib/date';
import type { Todo } from '@/types';

/** 사용자가 달력으로 고칠 수 있는 날짜 칸 */
export type TodoDateField = 'createdAt' | 'completedAt' | 'dueDate';

/** 할 일의 날짜 칸 값 (로컬 'YYYY-MM-DD') */
export function getTodoDate(todo: Todo, field: TodoDateField): string | undefined {
  switch (field) {
    case 'createdAt':
      return isoToLocalDate(todo.createdAt);
    case 'completedAt':
      return todo.completedAt ? isoToLocalDate(todo.completedAt) : undefined;
    case 'dueDate':
      return todo.dueDate;
  }
}

/**
 * 고를 수 있는 날짜 범위 (양 끝 포함). 달력의 비활성 날짜와 스토어 검증이 같은 규칙을 쓴다.
 * - 등록일: 오늘 이후 불가, 완료일보다 늦을 수 없음
 * - 완료일: 오늘 이후 불가, 등록일보다 빠를 수 없음
 * - 마감일: 제한 없음
 */
export function getDateBounds(
  todo: Todo,
  field: TodoDateField,
  now: Date = new Date(),
): { min?: string; max?: string } {
  const today = todayString(now);
  switch (field) {
    case 'createdAt': {
      const completed = getTodoDate(todo, 'completedAt');
      return { max: completed && completed < today ? completed : today };
    }
    case 'completedAt':
      return { min: getTodoDate(todo, 'createdAt'), max: today };
    case 'dueDate':
      return {};
  }
}

export function isWithinBounds(value: string, { min, max }: { min?: string; max?: string }) {
  return (min === undefined || value >= min) && (max === undefined || value <= max);
}
