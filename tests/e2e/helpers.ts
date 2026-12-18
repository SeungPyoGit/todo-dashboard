import type { Page } from '@playwright/test';

export const STORAGE_KEY = 'todo-dashboard:v1';

type Priority = 'high' | 'medium' | 'low';
type Color = 'blue' | 'orange' | 'aqua' | 'yellow' | 'magenta' | 'green' | 'violet' | 'red';

export interface SeedTodo {
  title: string;
  /** 오늘 기준 며칠 뒤가 마감인지 (음수 = 지난 날) */
  due?: number;
  /** 오늘 기준 며칠 뒤에 완료했는지 (0 = 오늘, 음수 = 지난 날) */
  doneDay?: number;
  priority?: Priority;
  category?: string;
  note?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** 로컬 날짜 'YYYY-MM-DD' (테스트 러너와 브라우저가 같은 PC·시간대라고 가정) */
export function localDate(offsetDays: number, from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function localIso(offsetDays: number, hour = 12): string {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offsetDays,
    hour,
  ).toISOString();
}

export function buildState(
  todos: SeedTodo[],
  categories: { name: string; color: Color }[] = [],
  preferences: Record<string, unknown> = {},
) {
  const cats = categories.map((c, i) => ({ id: `cat-${i}`, ...c }));
  const idOf = (name?: string) => cats.find((c) => c.name === name)?.id;
  return {
    version: 1,
    state: {
      todos: todos.map((t, i) => {
        const createdAt = new Date(Date.now() - (i + 1) * 60_000).toISOString(); // 앞쪽일수록 최신
        return {
          id: `seed-${i}`,
          title: t.title,
          priority: t.priority ?? 'medium',
          completed: t.doneDay !== undefined,
          ...(t.doneDay !== undefined ? { completedAt: localIso(t.doneDay) } : {}),
          ...(t.due !== undefined ? { dueDate: localDate(t.due) } : {}),
          ...(t.category ? { categoryId: idOf(t.category) } : {}),
          ...(t.note ? { note: t.note } : {}),
          createdAt,
          updatedAt: createdAt,
        };
      }),
      categories: cats,
      preferences: {
        theme: 'light',
        filter: {
          status: 'all',
          categoryId: null,
          priority: null,
          due: 'any',
          sortBy: 'createdAt',
        },
        ...preferences,
      },
    },
  };
}

/** 저장소에 상태를 심고 새로고침한다 (앱이 실제 저장 데이터를 읽는 경로 그대로) */
export async function seed(page: Page, state: ReturnType<typeof buildState>, path = '/') {
  await page.goto(path);
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify(state),
  ] as const);
  await page.reload();
}

/** 시나리오 공통 데이터: 오늘·지연·예정·완료가 섞인 하루 */
export const MORNING = buildState(
  [
    { title: '주간 보고서 제출', due: 0, priority: 'high', category: '업무' },
    { title: '분기 예산 검토', due: -2, category: '업무' },
    { title: '세탁소 들르기', due: -1, category: '집안일' },
    { title: '치과 예약', due: 0, category: '집안일', priority: 'low' },
    { title: 'TypeScript 강의 3장', due: 3, category: '공부' },
    { title: '고객 미팅 자료', due: 0, category: '업무', doneDay: 0 },
    { title: '코드 리뷰', due: -2, category: '업무', doneDay: -2 },
    { title: '스터디 발표 준비', due: -3, category: '공부', doneDay: -3 },
    { title: '설거지', category: '집안일', doneDay: -3 },
    { title: '독서 30분', category: '공부', doneDay: -5 },
  ],
  [
    { name: '업무', color: 'blue' },
    { name: '집안일', color: 'orange' },
    { name: '공부', color: 'aqua' },
  ],
);
