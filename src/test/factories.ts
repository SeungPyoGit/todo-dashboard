import type { Category, Todo } from '@/types';

let seq = 0;

export function makeTodo(overrides: Partial<Todo> = {}): Todo {
  seq += 1;
  return {
    id: `todo-${seq}`,
    title: `할 일 ${seq}`,
    priority: 'medium',
    completed: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeCategory(overrides: Partial<Category> = {}): Category {
  seq += 1;
  return { id: `cat-${seq}`, name: `카테고리 ${seq}`, color: 'blue', ...overrides };
}

/** 로컬 시각 → ISO (completedAt 등) */
export const localIso = (y: number, m: number, d: number, h = 12, min = 0, s = 0) =>
  new Date(y, m - 1, d, h, min, s).toISOString();
