import { describe, expect, it } from 'vitest';
import { makeTodo } from '@/test/factories';
import { DEFAULT_FILTER, DEFAULT_SORT_DIR, type FilterState } from '@/types';
import {
  getVisibleTodos,
  isFilterActive,
  isViewActive,
  matchesFilter,
  matchesQuery,
} from './selectors';

// 2026-12-18 금요일, 이번 주 12-14 ~ 12-20
const NOW = new Date(2026, 11, 18, 9, 0);
/** 정렬 기준만 주면 그 기준의 기본 방향을 쓴다 (스토어의 setSort와 같은 규칙) */
const f = (patch: Partial<FilterState> = {}): FilterState => ({
  ...DEFAULT_FILTER,
  ...(patch.sortBy ? { sortDir: DEFAULT_SORT_DIR[patch.sortBy] } : {}),
  ...patch,
});
const titles = (todos: { title: string }[]) => todos.map((t) => t.title);

describe('matchesFilter (F-10)', () => {
  const active = makeTodo({ title: 'active' });
  const done = makeTodo({ title: 'done', completed: true });

  it('상태로 거른다', () => {
    expect(matchesFilter(active, f({ status: 'active' }), NOW)).toBe(true);
    expect(matchesFilter(done, f({ status: 'active' }), NOW)).toBe(false);
    expect(matchesFilter(done, f({ status: 'completed' }), NOW)).toBe(true);
    expect(matchesFilter(active, f({ status: 'completed' }), NOW)).toBe(false);
  });

  it('카테고리와 우선순위로 거른다', () => {
    const t = makeTodo({ categoryId: 'c1', priority: 'high' });
    expect(matchesFilter(t, f({ categoryId: 'c1' }), NOW)).toBe(true);
    expect(matchesFilter(t, f({ categoryId: 'c2' }), NOW)).toBe(false);
    expect(matchesFilter(t, f({ priority: 'high' }), NOW)).toBe(true);
    expect(matchesFilter(t, f({ priority: 'low' }), NOW)).toBe(false);
  });

  it.each([
    ['today', '2026-12-18', false, true],
    ['today', '2026-12-17', false, false],
    ['overdue', '2026-12-17', false, true],
    ['overdue', '2026-12-17', true, false], // 완료하면 지연 아님
    ['overdue', '2026-12-18', false, false],
    ['upcoming', '2026-12-19', false, true],
    ['upcoming', '2026-12-18', false, false],
    ['week', '2026-12-14', true, true],
    ['week', '2026-12-20', false, true],
    ['week', '2026-12-21', false, false],
  ] as const)('due=%s, 마감 %s, 완료 %s → %s', (due, dueDate, completed, expected) => {
    expect(matchesFilter(makeTodo({ dueDate, completed }), f({ due }), NOW)).toBe(expected);
  });

  it('마감 조건이 있으면 마감일 없는 항목은 빠진다', () => {
    for (const due of ['today', 'overdue', 'upcoming', 'week'] as const) {
      expect(matchesFilter(makeTodo(), f({ due }), NOW)).toBe(false);
    }
  });
});

describe('matchesQuery (F-11)', () => {
  const t = makeTodo({ title: 'Weekly Report 작성', note: '금요일까지 팀장님께' });

  it('제목·메모에서 대소문자 구분 없이 찾는다', () => {
    expect(matchesQuery(t, 'report')).toBe(true);
    expect(matchesQuery(t, 'WEEKLY')).toBe(true);
    expect(matchesQuery(t, '팀장')).toBe(true);
    expect(matchesQuery(t, '  작성 ')).toBe(true);
    expect(matchesQuery(t, '없는말')).toBe(false);
  });

  it('빈 검색어는 모두 통과', () => {
    expect(matchesQuery(t, '')).toBe(true);
    expect(matchesQuery(t, '   ')).toBe(true);
  });
});

describe('getVisibleTodos 정렬', () => {
  const a = makeTodo({
    title: 'A',
    dueDate: '2026-12-20',
    priority: 'low',
    createdAt: '2026-12-03T00:00:00Z',
  });
  const b = makeTodo({
    title: 'B',
    dueDate: '2026-12-16',
    priority: 'medium',
    createdAt: '2026-12-01T00:00:00Z',
  });
  const c = makeTodo({ title: 'C', priority: 'high', createdAt: '2026-12-04T00:00:00Z' });
  const d = makeTodo({
    title: 'D',
    dueDate: '2026-12-16',
    priority: 'high',
    createdAt: '2026-12-02T00:00:00Z',
  });
  const done = makeTodo({
    title: 'Done',
    dueDate: '2026-12-01',
    priority: 'high',
    completed: true,
    createdAt: '2026-12-05T00:00:00Z',
  });
  const all = [a, b, c, d, done];

  it('마감일순: 빠른 날짜 먼저, 마감일 없음은 뒤, 같은 날이면 최신 먼저, 완료는 맨 아래', () => {
    expect(titles(getVisibleTodos(all, f({ sortBy: 'dueDate' }), '', NOW))).toEqual([
      'D',
      'B',
      'A',
      'C',
      'Done',
    ]);
  });

  it('우선순위순: 높음 먼저, 같으면 마감일순', () => {
    expect(titles(getVisibleTodos(all, f({ sortBy: 'priority' }), '', NOW))).toEqual([
      'D',
      'C',
      'B',
      'A',
      'Done',
    ]);
  });

  it('생성일순: 최신 먼저', () => {
    expect(titles(getVisibleTodos(all, f({ sortBy: 'createdAt' }), '', NOW))).toEqual([
      'C',
      'A',
      'D',
      'B',
      'Done',
    ]);
  });

  it('내림차순으로 뒤집어도 값이 없는 항목(마감일 없음)은 맨 뒤에 남는다', () => {
    expect(
      titles(getVisibleTodos(all, f({ sortBy: 'dueDate', sortDir: 'desc' }), '', NOW)),
    ).toEqual(['A', 'D', 'B', 'C', 'Done']); // B·D는 마감일이 같아 등록일 최신 순(D 먼저)
  });

  it('내용·카테고리·비고는 가나다순(숫자는 크기순), 카테고리는 이름으로 정렬한다', () => {
    const items = [
      makeTodo({ title: '강의 10장', note: '나', categoryId: 'z' }),
      makeTodo({ title: '강의 2장', note: '가', categoryId: 'y' }),
      makeTodo({ title: '가계부' }),
    ];
    const cats = [
      { id: 'z', name: '공부', color: 'blue' as const },
      { id: 'y', name: '업무', color: 'blue' as const },
    ];
    const by = (sortBy: FilterState['sortBy']) =>
      titles(getVisibleTodos(items, f({ sortBy }), '', NOW, cats));

    expect(by('title')).toEqual(['가계부', '강의 2장', '강의 10장']);
    expect(by('category')).toEqual(['강의 10장', '강의 2장', '가계부']); // 공부 < 업무 < 없음
    expect(by('note')).toEqual(['강의 2장', '강의 10장', '가계부']);
  });

  it('진행사항순·완료일순은 완료 항목을 아래로 보내지 않고 정렬 결과를 그대로 쓴다', () => {
    const items = [
      makeTodo({ title: '대기' }),
      makeTodo({ title: '완료', completed: true, completedAt: '2026-12-17T00:00:00Z' }),
      makeTodo({ title: '진행', startedAt: '2026-12-17T00:00:00Z' }),
    ];
    expect(titles(getVisibleTodos(items, f({ sortBy: 'progress' }), '', NOW))).toEqual([
      '대기',
      '진행',
      '완료',
    ]);
    expect(
      titles(getVisibleTodos(items, f({ sortBy: 'progress', sortDir: 'desc' }), '', NOW)),
    ).toEqual(['완료', '진행', '대기']);
    expect(titles(getVisibleTodos(items, f({ sortBy: 'completedAt' }), '', NOW))[0]).toBe('완료');
  });

  it('필터와 검색을 함께 적용한다', () => {
    expect(titles(getVisibleTodos(all, f({ priority: 'high' }), 'd', NOW))).toEqual(['D', 'Done']);
  });

  it('원본 배열을 바꾸지 않는다', () => {
    const copy = [...all];
    getVisibleTodos(all, f({ sortBy: 'priority' }), '', NOW);
    expect(all).toEqual(copy);
  });
});

describe('isFilterActive / isViewActive', () => {
  it('정렬만 바꾼 건 필터가 아니다', () => {
    expect(isFilterActive(f({ sortBy: 'priority' }))).toBe(false);
    expect(isFilterActive(f({ status: 'active' }))).toBe(true);
    expect(isFilterActive(f(), 'abc')).toBe(true);
    expect(isFilterActive(f(), '  ')).toBe(false);
  });

  it('보기 프리셋과 정확히 같을 때만 선택 상태다', () => {
    expect(isViewActive(f({ due: 'today' }), { due: 'today' })).toBe(true);
    expect(isViewActive(f({ due: 'today', priority: 'high' }), { due: 'today' })).toBe(false);
    expect(isViewActive(f({ sortBy: 'priority' }), {})).toBe(true);
  });
});
