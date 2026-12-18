import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { strings } from '@/lib/strings';
import { makeCategory, makeTodo } from '@/test/factories';
import { renderApp, store } from '@/test/renderApp';
import { COLUMN_KEYS, DEFAULT_FILTER } from '@/types';

// 2026-12-18 금요일
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 18, 9, 0));
});
afterEach(() => vi.useRealTimers());

const titles = () =>
  Array.from(document.querySelectorAll('[data-slot="todo-title"]')).map((el) => el.textContent);
const filterBar = () => screen.getByRole('region', { name: strings.filters.label });
const sidebarNav = () => screen.getByRole('navigation', { name: strings.sidebar.viewsHeading });
const summaryCard = (label: string) =>
  within(screen.getByRole('region', { name: strings.summary.heading })).getByRole('button', {
    name: new RegExp(`^${label}`), // 이름 = 보이는 글자(라벨·값·설명)
  });

const work = makeCategory({ name: '업무', color: 'blue' });
const home = makeCategory({ name: '집안일', color: 'orange' });
const seed = () => ({
  categories: [work, home],
  todos: [
    makeTodo({
      title: '보고서',
      categoryId: work.id,
      priority: 'high',
      dueDate: '2026-12-18',
      createdAt: '2026-12-04T00:00:00Z',
    }),
    makeTodo({
      title: '회의록',
      categoryId: work.id,
      priority: 'low',
      dueDate: '2026-12-16',
      createdAt: '2026-12-03T00:00:00Z',
    }),
    makeTodo({
      title: '설거지',
      categoryId: home.id,
      note: '저녁 먹고',
      createdAt: '2026-12-02T00:00:00Z',
    }),
    makeTodo({
      title: '빨래',
      categoryId: home.id,
      completed: true,
      dueDate: '2026-12-15',
      createdAt: '2026-12-01T00:00:00Z',
    }),
  ],
});

describe('필터 바 (F-10)', () => {
  it('상태 버튼으로 거르고, 값은 스토어(저장 대상)에 남는다', async () => {
    const { user } = renderApp(seed());
    expect(titles()).toEqual(['보고서', '회의록', '설거지', '빨래']);

    await user.click(
      within(filterBar()).getByRole('button', { name: strings.filters.status.active }),
    );
    expect(titles()).toEqual(['보고서', '회의록', '설거지']);
    expect(store().preferences.filter.status).toBe('active');
    expect(within(filterBar()).getByText(strings.filters.resultCount(3, 4))).toBeInTheDocument();

    await user.click(
      within(filterBar()).getByRole('button', { name: strings.filters.status.completed }),
    );
    expect(titles()).toEqual(['빨래']);
  });

  it('카테고리·우선순위 select로 거른다', async () => {
    const { user } = renderApp(seed());
    await user.selectOptions(
      screen.getByRole('combobox', { name: strings.filters.category }),
      work.id,
    );
    expect(titles()).toEqual(['보고서', '회의록']);
    await user.selectOptions(
      screen.getByRole('combobox', { name: strings.filters.priority }),
      'low',
    );
    expect(titles()).toEqual(['회의록']);
  });

  it('정렬을 바꾸면 순서가 바뀐다 (완료 항목은 항상 아래)', async () => {
    const { user } = renderApp(seed());
    await user.selectOptions(
      screen.getByRole('combobox', { name: strings.filters.sort }),
      'dueDate',
    );
    expect(titles()).toEqual(['회의록', '보고서', '설거지', '빨래']);
    await user.selectOptions(
      screen.getByRole('combobox', { name: strings.filters.sort }),
      'priority',
    );
    expect(titles()).toEqual(['보고서', '설거지', '회의록', '빨래']);
  });

  it('맞는 항목이 없으면 안내와 초기화 버튼, 초기화하면 기본값', async () => {
    const { user } = renderApp({
      ...seed(),
      preferences: {
        theme: 'system',
        filter: { ...DEFAULT_FILTER, status: 'completed', categoryId: work.id, sortBy: 'priority' },
        columns: [...COLUMN_KEYS],
      },
    });
    expect(screen.getByText(strings.filters.noResults)).toBeInTheDocument();
    const list = screen.getByRole('region', { name: strings.list.heading });
    await user.click(within(list).getByRole('button', { name: strings.filters.reset }));
    expect(titles()).toHaveLength(4);
    expect(store().preferences.filter).toEqual(DEFAULT_FILTER);
  });
});

describe('요약 카드·사이드바로 거르기', () => {
  it('지연 카드를 누르면 지연 항목만, 다시 누르면 해제', async () => {
    const { user } = renderApp(seed());
    const overdue = summaryCard(strings.summary.overdue);

    await user.click(overdue);
    expect(overdue).toHaveAttribute('aria-pressed', 'true');
    expect(titles()).toEqual(['회의록']);
    expect(within(filterBar()).getByText(strings.filters.due.overdue)).toBeInTheDocument();

    await user.click(overdue);
    expect(overdue).toHaveAttribute('aria-pressed', 'false');
    expect(titles()).toHaveLength(4);
  });

  it('마감 조건 칩의 X로 조건만 지운다', async () => {
    const { user } = renderApp(seed());
    await user.click(summaryCard(strings.summary.dueToday));
    expect(titles()).toEqual(['보고서']);
    await user.click(
      screen.getByRole('button', { name: strings.filters.clearDue(strings.filters.due.today) }),
    );
    expect(titles()).toEqual(['보고서', '회의록', '설거지']); // 진행 중 조건은 남는다
  });

  it('사이드바 보기를 누르면 그 보기가 현재 항목으로 표시된다', async () => {
    const { user } = renderApp(seed());
    const done = within(sidebarNav()).getByRole('button', {
      name: strings.sidebar.views.completed,
    });
    await user.click(done);
    expect(done).toHaveAttribute('aria-current', 'true');
    expect(titles()).toEqual(['빨래']);

    await user.click(
      within(sidebarNav()).getByRole('button', { name: strings.sidebar.views.today }),
    );
    expect(titles()).toEqual(['보고서']);
    expect(done).not.toHaveAttribute('aria-current');
  });

  it('사이드바 카테고리를 누르면 그 카테고리만, 다시 누르면 해제', async () => {
    const { user } = renderApp(seed());
    const aside = screen.getByRole('complementary', { name: strings.sidebar.label });
    const homeButton = within(aside).getByRole('button', { name: '집안일' });
    await user.click(homeButton);
    expect(homeButton).toHaveAttribute('aria-pressed', 'true');
    expect(titles()).toEqual(['설거지', '빨래']);
    await user.click(homeButton);
    expect(titles()).toHaveLength(4);
  });
});

describe('검색 (F-11)', () => {
  it('제목·메모를 200ms 디바운스 뒤 대소문자 없이 찾고, Esc로 지운다', async () => {
    const { user } = renderApp(seed());
    const search = screen.getByRole('searchbox', { name: strings.search.label });

    await user.type(search, '저녁');
    expect(store().searchQuery).toBe(''); // 아직 디바운스 중
    await act(() => new Promise((r) => setTimeout(r, 250)));
    expect(store().searchQuery).toBe('저녁');
    expect(titles()).toEqual(['설거지']); // 메모에서 찾음

    await user.keyboard('{Escape}');
    expect(search).toHaveValue('');
    expect(titles()).toHaveLength(4);
  });

  it('필터 초기화는 검색어도 비운다', async () => {
    const { user } = renderApp({ ...seed(), searchQuery: '보고' });
    const search = screen.getByRole('searchbox', { name: strings.search.label });
    expect(search).toHaveValue('보고');
    expect(titles()).toEqual(['보고서']);
    await user.click(within(filterBar()).getByRole('button', { name: strings.filters.reset }));
    expect(search).toHaveValue('');
    expect(titles()).toHaveLength(4);
  });
});
