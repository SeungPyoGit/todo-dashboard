import { describe, expect, it } from 'vitest';
import { localIso, makeCategory, makeTodo } from '@/test/factories';
import {
  getCategoryProgress,
  getSummary,
  getWeeklyCompletionRate,
  getWeeklyCompletions,
  niceScale,
} from './stats';

// 2026-12-18 금요일, 이번 주는 12-14(월) ~ 12-20(일)
const NOW = new Date(2026, 11, 18, 9, 0);

describe('getSummary (F-09)', () => {
  it('전체·진행 중·오늘 마감·지연 수를 센다', () => {
    const todos = [
      makeTodo({ dueDate: '2026-12-18' }), // 오늘 마감
      makeTodo({ dueDate: '2026-12-17' }), // 지연
      makeTodo({ dueDate: '2026-12-10' }), // 지연
      makeTodo({ dueDate: '2026-12-17', completed: true, completedAt: localIso(2026, 12, 17) }),
      makeTodo({ dueDate: '2026-12-18', completed: true, completedAt: localIso(2026, 12, 18) }),
      makeTodo(), // 마감일 없음
    ];
    expect(getSummary(todos, NOW)).toMatchObject({
      total: 6,
      active: 4,
      dueToday: 1,
      overdue: 2,
    });
  });

  it('할 일이 없으면 모두 0, 주간 완료율은 null', () => {
    expect(getSummary([], NOW)).toEqual({
      total: 0,
      active: 0,
      dueToday: 0,
      overdue: 0,
      weeklyCompletionRate: null,
      weeklyDue: { total: 0, completed: 0 },
    });
  });

  it('이번 주 마감 수와 완료 수를 함께 준다', () => {
    const todos = [
      makeTodo({ dueDate: '2026-12-15', completed: true }),
      makeTodo({ dueDate: '2026-12-19' }),
      makeTodo({ dueDate: '2026-12-25', completed: true }),
    ];
    expect(getSummary(todos, NOW)).toMatchObject({
      weeklyDue: { total: 2, completed: 1 },
      weeklyCompletionRate: 0.5,
    });
  });
});

describe('niceScale (막대 차트 눈금)', () => {
  it.each([
    [0, { max: 1, ticks: [0, 1] }],
    [3, { max: 3, ticks: [0, 1, 2, 3] }],
    [4, { max: 4, ticks: [0, 1, 2, 3, 4] }],
    [5, { max: 8, ticks: [0, 2, 4, 6, 8] }],
    [9, { max: 20, ticks: [0, 5, 10, 15, 20] }],
    [37, { max: 40, ticks: [0, 10, 20, 30, 40] }],
  ])('최댓값 %i → %o', (max, expected) => {
    expect(niceScale(max)).toEqual(expected);
  });
});

describe('getWeeklyCompletionRate (주간 완료율)', () => {
  it('이번 주 마감 할 일 중 완료 비율', () => {
    const todos = [
      makeTodo({ dueDate: '2026-12-14', completed: true }), // 월요일 (포함)
      makeTodo({ dueDate: '2026-12-20', completed: true }), // 일요일 (포함)
      makeTodo({ dueDate: '2026-12-18' }),
      makeTodo({ dueDate: '2026-12-16' }),
      makeTodo({ dueDate: '2026-12-13', completed: true }), // 지난 주 (제외)
      makeTodo({ dueDate: '2026-12-21', completed: true }), // 다음 주 (제외)
      makeTodo({ completed: true }), // 마감일 없음 (제외)
    ];
    expect(getWeeklyCompletionRate(todos, NOW)).toBe(0.5);
  });

  it('이번 주 마감 할 일이 없으면 null', () => {
    expect(getWeeklyCompletionRate([makeTodo({ dueDate: '2026-12-25' })], NOW)).toBeNull();
  });

  it('모두 완료하면 1', () => {
    expect(
      getWeeklyCompletionRate([makeTodo({ dueDate: '2026-12-15', completed: true })], NOW),
    ).toBe(1);
  });
});

describe('getWeeklyCompletions (F-12 최근 7일)', () => {
  it('최근 7일 일별 완료 수를 로컬 날짜 기준으로 센다', () => {
    const done = (y: number, m: number, d: number, h?: number, min?: number) =>
      makeTodo({ completed: true, completedAt: localIso(y, m, d, h, min) });
    const todos = [
      done(2026, 12, 12, 0, 0), // 7일 전 자정 (포함)
      done(2026, 12, 11, 23, 59), // 범위 밖
      done(2026, 12, 18, 8),
      done(2026, 12, 18, 0, 1),
      done(2026, 12, 15),
      makeTodo({ completed: false, completedAt: localIso(2026, 12, 18) }), // 미완료는 제외
    ];
    expect(getWeeklyCompletions(todos, NOW)).toEqual([
      { date: '2026-12-12', count: 1 },
      { date: '2026-12-13', count: 0 },
      { date: '2026-12-14', count: 0 },
      { date: '2026-12-15', count: 1 },
      { date: '2026-12-16', count: 0 },
      { date: '2026-12-17', count: 0 },
      { date: '2026-12-18', count: 2 },
    ]);
  });
});

describe('getCategoryProgress (F-12 카테고리별 진행률)', () => {
  it('카테고리 순서대로 완료 수와 완료율을 계산한다', () => {
    const work = makeCategory({ name: '업무', color: 'blue' });
    const home = makeCategory({ name: '집안일', color: 'green' });
    const empty = makeCategory({ name: '운동', color: 'red' });
    const todos = [
      makeTodo({ categoryId: work.id, completed: true }),
      makeTodo({ categoryId: work.id }),
      makeTodo({ categoryId: work.id }),
      makeTodo({ categoryId: work.id, completed: true }),
      makeTodo({ categoryId: home.id, completed: true }),
      makeTodo(), // 카테고리 없음
    ];
    expect(getCategoryProgress(todos, [work, home, empty])).toEqual([
      { categoryId: work.id, name: '업무', color: 'blue', total: 4, completed: 2, rate: 0.5 },
      { categoryId: home.id, name: '집안일', color: 'green', total: 1, completed: 1, rate: 1 },
      { categoryId: empty.id, name: '운동', color: 'red', total: 0, completed: 0, rate: 0 },
    ]);
  });
});
