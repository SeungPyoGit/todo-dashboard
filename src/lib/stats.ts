/**
 * 통계 계산 순수 함수 (F-09, F-12). 통계는 저장하지 않고 Todo에서 매번 계산한다.
 */
import type { Category, Todo } from '@/types';
import { isDueToday, isInRange, isOverdue, isoToLocalDate, lastNDays, weekRange } from './date';

export interface Summary {
  /** 전체 할 일 수 */
  total: number;
  /** 진행 중(미완료) 수 — '전체' 카드의 보조 숫자 */
  active: number;
  /** 오늘 마감인 미완료 할 일 수 */
  dueToday: number;
  /** 지연(미완료 + 마감일 지남) 수 */
  overdue: number;
  /** 이번 주 완료율 0~1, 대상이 없으면 null */
  weeklyCompletionRate: number | null;
  /** 이번 주(월~일) 마감인 할 일 수와 그중 완료 수 */
  weeklyDue: { total: number; completed: number };
}

export function getSummary(todos: readonly Todo[], now: Date = new Date()): Summary {
  let active = 0;
  let dueToday = 0;
  let overdue = 0;
  for (const todo of todos) {
    if (todo.completed) continue;
    active += 1;
    if (isDueToday(todo, now)) dueToday += 1;
    if (isOverdue(todo, now)) overdue += 1;
  }
  const weeklyDue = getWeeklyDue(todos, now);
  return {
    total: todos.length,
    active,
    dueToday,
    overdue,
    weeklyCompletionRate: weeklyDue.total === 0 ? null : weeklyDue.completed / weeklyDue.total,
    weeklyDue,
  };
}

/** 마감일이 이번 주(월~일)인 할 일 수와 그중 완료 수 */
export function getWeeklyDue(
  todos: readonly Todo[],
  now: Date = new Date(),
): { total: number; completed: number } {
  const { start, end } = weekRange(now);
  const thisWeek = todos.filter((t) => t.dueDate && isInRange(t.dueDate, start, end));
  return { total: thisWeek.length, completed: thisWeek.filter((t) => t.completed).length };
}

/**
 * 이번 주 완료율: 마감일이 이번 주(월~일)인 할 일 중 완료한 비율.
 * 마감일이 이번 주인 할 일이 없으면 null.
 */
export function getWeeklyCompletionRate(
  todos: readonly Todo[],
  now: Date = new Date(),
): number | null {
  const { total, completed } = getWeeklyDue(todos, now);
  return total === 0 ? null : completed / total;
}

/** 0~1 비율 → 반올림한 정수 퍼센트 */
export const toPercent = (rate: number) => Math.round(rate * 100);

/**
 * 막대 차트 y축 눈금: 최댓값을 덮는 '깔끔한' 상한과 눈금 값들.
 * 4 이하이면 1 단위, 그보다 크면 1·2·5×10ⁿ 간격 4칸.
 */
export function niceScale(max: number): { max: number; ticks: number[] } {
  if (max <= 4) {
    const top = Math.max(max, 1);
    return { max: top, ticks: Array.from({ length: top + 1 }, (_, i) => i) };
  }
  const raw = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw;
  return { max: step * 4, ticks: [0, step, step * 2, step * 3, step * 4] };
}

export interface DailyCompletion {
  date: string; // 'YYYY-MM-DD'
  count: number;
}

/** 최근 7일(오늘 포함) 일별 완료 수, 오래된 날짜 → 오늘 순 */
export function getWeeklyCompletions(
  todos: readonly Todo[],
  now: Date = new Date(),
): DailyCompletion[] {
  const days = lastNDays(7, now);
  const counts = new Map(days.map((d) => [d, 0]));
  for (const todo of todos) {
    if (!todo.completed || !todo.completedAt) continue;
    const day = isoToLocalDate(todo.completedAt);
    const current = counts.get(day);
    if (current !== undefined) counts.set(day, current + 1);
  }
  return days.map((date) => ({ date, count: counts.get(date) ?? 0 }));
}

export interface CategoryProgress {
  categoryId: string;
  name: string;
  color: Category['color'];
  total: number;
  completed: number;
  /** 0~1, 할 일이 없으면 0 */
  rate: number;
}

/** 카테고리별 완료율. 카테고리 순서를 따른다. */
export function getCategoryProgress(
  todos: readonly Todo[],
  categories: readonly Category[],
): CategoryProgress[] {
  return categories.map((category) => {
    const items = todos.filter((t) => t.categoryId === category.id);
    const completed = items.filter((t) => t.completed).length;
    return {
      categoryId: category.id,
      name: category.name,
      color: category.color,
      total: items.length,
      completed,
      rate: items.length === 0 ? 0 : completed / items.length,
    };
  });
}
