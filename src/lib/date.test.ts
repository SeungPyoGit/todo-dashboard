import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffInDays,
  isDueToday,
  isoToLocalDate,
  isOverdue,
  isValidLocalDate,
  lastNDays,
  toLocalDateString,
  todayString,
  weekRange,
} from './date';

// 2026-12-18은 금요일
const FRI = new Date(2026, 11, 18, 9, 0, 0);

describe('toLocalDateString / todayString', () => {
  it('로컬 날짜를 YYYY-MM-DD로 0을 채워 만든다', () => {
    expect(toLocalDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(todayString(FRI)).toBe('2026-12-18');
  });

  it('자정 직전과 직후를 다른 날로 본다', () => {
    expect(todayString(new Date(2026, 11, 18, 23, 59, 59, 999))).toBe('2026-12-18');
    expect(todayString(new Date(2026, 11, 19, 0, 0, 0, 0))).toBe('2026-12-19');
  });
});

describe('isValidLocalDate', () => {
  it.each([
    ['2026-12-18', true],
    ['2028-02-29', true],
    ['2026-02-29', false],
    ['2026-13-01', false],
    ['2026-1-1', false],
    ['', false],
  ])('%s → %s', (value, expected) => {
    expect(isValidLocalDate(value)).toBe(expected);
  });
});

describe('addDays / diffInDays', () => {
  it('월·연 경계와 윤일을 넘는다', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('달력 기준 일수 차이를 구한다', () => {
    expect(diffInDays('2026-12-18', '2026-12-21')).toBe(3);
    expect(diffInDays('2026-12-18', '2026-12-15')).toBe(-3);
    expect(diffInDays('2026-12-31', '2027-01-01')).toBe(1);
  });
});

describe('isOverdue (지연 판정)', () => {
  it('미완료이고 마감일이 오늘보다 이전이면 지연이다', () => {
    expect(isOverdue({ completed: false, dueDate: '2026-12-17' }, FRI)).toBe(true);
  });

  it('오늘 마감은 지연이 아니다', () => {
    expect(isOverdue({ completed: false, dueDate: '2026-12-18' }, FRI)).toBe(false);
  });

  it('완료했거나 마감일이 없으면 지연이 아니다', () => {
    expect(isOverdue({ completed: true, dueDate: '2026-12-01' }, FRI)).toBe(false);
    expect(isOverdue({ completed: false }, FRI)).toBe(false);
  });

  it('자정이 지나는 순간 지연이 된다', () => {
    const todo = { completed: false, dueDate: '2026-12-18' };
    expect(isOverdue(todo, new Date(2026, 11, 18, 23, 59, 59, 999))).toBe(false);
    expect(isOverdue(todo, new Date(2026, 11, 19, 0, 0, 0, 0))).toBe(true);
  });
});

describe('isDueToday', () => {
  it('마감일이 오늘인지 판단한다', () => {
    expect(isDueToday({ dueDate: '2026-12-18' }, FRI)).toBe(true);
    expect(isDueToday({ dueDate: '2026-12-19' }, FRI)).toBe(false);
    expect(isDueToday({}, FRI)).toBe(false);
  });
});

describe('weekRange (월요일 시작)', () => {
  it('금요일이면 그 주 월~일', () => {
    expect(weekRange(FRI)).toEqual({ start: '2026-12-14', end: '2026-12-20' });
  });

  it('일요일은 앞 주에 속한다', () => {
    expect(weekRange(new Date(2026, 11, 20, 23, 0))).toEqual({
      start: '2026-12-14',
      end: '2026-12-20',
    });
  });

  it('월요일 자정부터 새 주가 시작된다', () => {
    expect(weekRange(new Date(2026, 11, 21, 0, 0))).toEqual({
      start: '2026-12-21',
      end: '2026-12-27',
    });
  });
});

describe('lastNDays', () => {
  it('오늘을 포함한 최근 7일을 오래된 순으로 돌려준다', () => {
    expect(lastNDays(7, FRI)).toEqual([
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
    ]);
  });
});

describe('isoToLocalDate', () => {
  it('ISO 시각을 로컬 날짜로 바꾼다 (자정 경계 포함)', () => {
    expect(isoToLocalDate(new Date(2026, 11, 18, 23, 59).toISOString())).toBe('2026-12-18');
    expect(isoToLocalDate(new Date(2026, 11, 19, 0, 1).toISOString())).toBe('2026-12-19');
  });
});
