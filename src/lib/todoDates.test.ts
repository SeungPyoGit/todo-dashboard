import { describe, expect, it } from 'vitest';
import { localDateToIso } from '@/lib/date';
import { localIso, makeTodo } from '@/test/factories';
import { getDateBounds, getTodoDate, isWithinBounds } from './todoDates';

const FRI = new Date(2026, 11, 18, 9, 0);

describe('getTodoDate', () => {
  it('등록일·완료일은 로컬 날짜로, 마감일은 그대로', () => {
    const todo = makeTodo({
      createdAt: localIso(2026, 12, 10, 23, 30),
      completedAt: localIso(2026, 12, 17, 0, 10),
      completed: true,
      dueDate: '2026-12-20',
    });
    expect(getTodoDate(todo, 'createdAt')).toBe('2026-12-10');
    expect(getTodoDate(todo, 'completedAt')).toBe('2026-12-17');
    expect(getTodoDate(todo, 'dueDate')).toBe('2026-12-20');
    expect(getTodoDate(makeTodo(), 'completedAt')).toBeUndefined();
  });
});

describe('getDateBounds', () => {
  const done = makeTodo({
    createdAt: localIso(2026, 12, 10),
    completedAt: localIso(2026, 12, 15),
    completed: true,
  });

  it('등록일: 완료일(또는 오늘)보다 늦을 수 없다', () => {
    expect(getDateBounds(done, 'createdAt', FRI)).toEqual({ max: '2026-12-15' });
    expect(getDateBounds(makeTodo(), 'createdAt', FRI)).toEqual({ max: '2026-12-18' });
  });

  it('완료일: 등록일 ~ 오늘', () => {
    expect(getDateBounds(done, 'completedAt', FRI)).toEqual({
      min: '2026-12-10',
      max: '2026-12-18',
    });
  });

  it('마감일: 제한 없음', () => {
    expect(getDateBounds(done, 'dueDate', FRI)).toEqual({});
  });

  it('isWithinBounds는 양 끝을 포함한다', () => {
    const b = { min: '2026-12-10', max: '2026-12-18' };
    expect(isWithinBounds('2026-12-10', b)).toBe(true);
    expect(isWithinBounds('2026-12-18', b)).toBe(true);
    expect(isWithinBounds('2026-12-09', b)).toBe(false);
    expect(isWithinBounds('2026-12-19', b)).toBe(false);
  });
});

describe('localDateToIso', () => {
  it('날짜만 바꾸고 원래 로컬 시각은 유지한다', () => {
    const iso = localDateToIso('2026-12-01', localIso(2026, 12, 18, 23, 45, 10));
    expect(iso).toBe(localIso(2026, 12, 1, 23, 45, 10));
  });

  it('기준 시각이 없으면 정오', () => {
    expect(localDateToIso('2026-12-01')).toBe(localIso(2026, 12, 1, 12));
  });
});
