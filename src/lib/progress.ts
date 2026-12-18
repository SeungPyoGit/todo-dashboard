import type { Progress, Todo } from '@/types';

/** 진행사항 3단계: 완료 → 'done', 시작함 → 'doing', 그 밖 → 'todo' */
export function getProgress(todo: Pick<Todo, 'completed' | 'startedAt'>): Progress {
  if (todo.completed) return 'done';
  return todo.startedAt ? 'doing' : 'todo';
}

/**
 * 진행사항을 바꾼 새 할 일. 같은 단계면 원래 객체를 그대로 돌려준다.
 * - todo: 완료·시작 기록을 지운다
 * - doing: 완료를 풀고, 처음 시작한 시각은 유지한다
 * - done: 완료 시각을 남기고, 시작 시각은 유지한다
 */
export function withProgress(todo: Todo, progress: Progress, now: string): Todo {
  if (getProgress(todo) === progress) return todo;
  const { completedAt: _c, startedAt, ...rest } = todo;
  const base = { ...rest, updatedAt: now };
  switch (progress) {
    case 'todo':
      return { ...base, completed: false };
    case 'doing':
      return { ...base, completed: false, startedAt: startedAt ?? now };
    case 'done':
      return { ...base, completed: true, completedAt: now, ...(startedAt ? { startedAt } : {}) };
  }
}
