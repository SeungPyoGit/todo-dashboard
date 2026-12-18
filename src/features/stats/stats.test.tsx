import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { strings } from '@/lib/strings';
import { localIso, makeCategory, makeTodo } from '@/test/factories';
import { renderApp, store } from '@/test/renderApp';

// 2026-12-18 금요일, 이번 주 12-14(월)~12-20(일), 최근 7일 12-12~12-18
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 18, 9, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

const card = (label: string) =>
  within(screen.getByRole('region', { name: strings.summary.heading })).getByRole('button', {
    name: new RegExp(`^${label}`), // 이름 = 보이는 글자(라벨·값·설명)
  });
const chartCard = (title: string) => screen.getByRole('region', { name: title });

describe('요약 카드 (F-09)', () => {
  it('진행 중·오늘 마감·지연·주간 완료율을 보여 주고, 지연에만 경고 표시를 한다', () => {
    renderApp({
      todos: [
        makeTodo({ dueDate: '2026-12-18' }), // 오늘 마감 (이번 주)
        makeTodo({ dueDate: '2026-12-17' }), // 지연 (이번 주)
        makeTodo({ dueDate: '2026-12-10' }), // 지연
        makeTodo({ dueDate: '2026-12-15', completed: true, completedAt: localIso(2026, 12, 15) }),
        makeTodo({ dueDate: '2026-12-16', completed: true, completedAt: localIso(2026, 12, 16) }),
        makeTodo(),
      ],
    });

    expect(card(strings.summary.total)).toHaveTextContent('4');
    expect(card(strings.summary.total)).toHaveTextContent(strings.summary.activeOf(6));
    expect(card(strings.summary.dueToday)).toHaveTextContent('1');
    expect(card(strings.summary.overdue)).toHaveTextContent('2');
    expect(card(strings.summary.overdue)).toHaveAttribute('data-warning', 'true');
    // 이번 주 마감 4개(12-18, 12-17, 12-15, 12-16) 중 2개 완료
    expect(card(strings.summary.weeklyCompletion)).toHaveTextContent('50%');
    expect(card(strings.summary.weeklyCompletion)).toHaveTextContent(
      strings.summary.weeklyHint(2, 4),
    );

    for (const label of [
      strings.summary.total,
      strings.summary.dueToday,
      strings.summary.weeklyCompletion,
    ]) {
      expect(card(label)).not.toHaveAttribute('data-warning');
    }
  });

  it('할 일이 없으면 0과 –, 지연 경고는 없다', () => {
    renderApp();
    expect(card(strings.summary.total)).toHaveTextContent('0');
    expect(card(strings.summary.overdue)).not.toHaveAttribute('data-warning');
    expect(card(strings.summary.overdue)).toHaveTextContent(strings.summary.noOverdue);
    expect(card(strings.summary.weeklyCompletion)).toHaveTextContent('–');
    expect(card(strings.summary.weeklyCompletion)).toHaveTextContent(strings.summary.weeklyEmpty);
  });
});

describe('최근 7일 완료 추이 (F-12)', () => {
  const done = (d: number, h = 12) =>
    makeTodo({ completed: true, completedAt: localIso(2026, 12, d, h) });

  it('7일치 막대를 날짜·개수와 함께 그린다', () => {
    renderApp({ todos: [done(12), done(15), done(15), done(18, 0), done(11)] });

    const bars = within(chartCard(strings.charts.weekly)).getAllByRole('listitem');
    expect(bars).toHaveLength(7);
    expect(bars[0]).toHaveAccessibleName(strings.charts.weeklyBar('2026년 12월 12일 (토)', 1));
    expect(bars[3]).toHaveAccessibleName(strings.charts.weeklyBar('2026년 12월 15일 (화)', 2));
    expect(bars[6]).toHaveAccessibleName(strings.charts.weeklyBar('2026년 12월 18일 (금)', 1));
    // 완료가 없는 날은 막대를 그리지 않는다
    expect(bars[1]?.querySelector('[data-slot=bar]')).toBeNull();
    // 가장 큰 막대가 상한(2)을 꽉 채운다
    expect(bars[3]?.querySelector<HTMLElement>('[data-slot=bar]')?.style.height).toBe('100%');
  });

  it('막대에 포커스하면 값 툴팁이 뜬다', async () => {
    const { user } = renderApp({ todos: [done(15), done(15)] });
    await user.tab(); // 첫 포커스 대상까지 이동
    const bars = within(chartCard(strings.charts.weekly)).getAllByRole('listitem');
    bars[3]?.focus();
    expect(await within(bars[3] as HTMLElement).findByText('2개')).toBeInTheDocument();
  });

  it('표로 보기로 같은 데이터를 표로 볼 수 있다', async () => {
    const { user } = renderApp({ todos: [done(15), done(18)] });
    const region = chartCard(strings.charts.weekly);

    await user.click(within(region).getByRole('button', { name: strings.charts.showTable }));

    const table = within(region).getByRole('table', { name: strings.charts.weekly });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(7);
    expect(rows[3]).toHaveTextContent('2026년 12월 15일 (화)1개');
    expect(within(region).getByRole('button', { name: strings.charts.showChart })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('완료한 일이 없으면 안내 문구를 보여 준다', () => {
    renderApp();
    expect(
      within(chartCard(strings.charts.weekly)).getByText(strings.charts.weeklyEmpty),
    ).toBeInTheDocument();
  });
});

describe('카테고리별 진행률 (F-12)', () => {
  it('카테고리 순서대로 이름과 완료율을 보여 주고, 막대 길이가 완료율과 같다', () => {
    const work = makeCategory({ name: '업무', color: 'blue' });
    const home = makeCategory({ name: '집안일', color: 'orange' });
    const gym = makeCategory({ name: '운동', color: 'aqua' });
    renderApp({
      categories: [work, home, gym],
      todos: [
        makeTodo({ categoryId: work.id, completed: true }),
        makeTodo({ categoryId: work.id, completed: true }),
        makeTodo({ categoryId: work.id }),
        makeTodo({ categoryId: work.id }),
        makeTodo({ categoryId: home.id }),
      ],
    });

    const rows = within(chartCard(strings.charts.categoryProgress)).getAllByRole('listitem');
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual([
      strings.charts.categoryRow('업무', 2, 4, 50),
      strings.charts.categoryRow('집안일', 0, 1, 0),
      `운동: ${strings.charts.categoryNoTodos}`,
    ]);
    expect(rows[0]).toHaveTextContent('50%');
    expect(rows[0]?.querySelector<HTMLElement>('[data-slot=bar]')?.style.width).toBe('50%');
    expect(rows[0]?.querySelector('[data-slot=bar]')).toHaveClass('bg-cat-blue');
    expect(rows[1]?.querySelector('[data-slot=bar]')).toBeNull(); // 0%는 그리지 않음
    expect(rows[2]).toHaveTextContent(strings.charts.categoryNoTodos);
  });

  it('hover하면 완료/전체 수를 보여 준다', async () => {
    const work = makeCategory({ name: '업무' });
    const { user } = renderApp({
      categories: [work],
      todos: [
        makeTodo({ categoryId: work.id, completed: true }),
        makeTodo({ categoryId: work.id }),
      ],
    });
    const row = within(chartCard(strings.charts.categoryProgress)).getByRole('listitem');
    await user.hover(row);
    expect(row).toHaveTextContent(`1 / 2 ${strings.charts.colCompleted}`);
  });

  it('카테고리가 없으면 안내 문구, 표로 보기도 된다', async () => {
    const work = makeCategory({ name: '업무' });
    const { unmount } = renderApp();
    expect(
      within(chartCard(strings.charts.categoryProgress)).getByText(strings.charts.categoryEmpty),
    ).toBeInTheDocument();
    unmount();

    const { user } = renderApp({
      categories: [work],
      todos: [makeTodo({ categoryId: work.id, completed: true })],
    });
    const region = chartCard(strings.charts.categoryProgress);
    await user.click(within(region).getByRole('button', { name: strings.charts.showTable }));
    expect(within(region).getByRole('table')).toHaveTextContent('업무1 / 1100%');
  });
});

describe('즉시 갱신 (시나리오 3)', () => {
  it('목록에서 완료하면 요약 카드와 차트가 바로 갱신된다', async () => {
    const work = makeCategory({ name: '업무' });
    const { user } = renderApp({
      categories: [work],
      todos: [makeTodo({ title: '보고서', dueDate: '2026-12-18', categoryId: work.id })],
    });
    expect(card(strings.summary.weeklyCompletion)).toHaveTextContent('0%');

    await user.click(screen.getByRole('checkbox', { name: strings.todo.toggle('보고서') }));

    expect(store().todos[0]?.completed).toBe(true);
    expect(card(strings.summary.total)).toHaveTextContent('0');
    expect(card(strings.summary.dueToday)).toHaveTextContent('0');
    expect(card(strings.summary.weeklyCompletion)).toHaveTextContent('100%');
    const bars = within(chartCard(strings.charts.weekly)).getAllByRole('listitem');
    expect(bars[6]).toHaveAccessibleName(strings.charts.weeklyBar('2026년 12월 18일 (금)', 1));
    expect(
      within(chartCard(strings.charts.categoryProgress)).getByRole('listitem'),
    ).toHaveTextContent('100%');
  });
});
