import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { strings } from '@/lib/strings';
import { makeCategory, makeTodo } from '@/test/factories';
import { renderApp, store } from '@/test/renderApp';

const quickAdd = () => screen.getByRole('textbox', { name: strings.todo.quickAddLabel });
const list = () => screen.getByRole('list', { name: strings.list.heading });
const itemTitles = () =>
  within(list())
    .getAllByRole('button', { name: /상세 보기$/ })
    .map((b) => b.querySelector('[data-slot="todo-title"]')?.textContent);
/** 할 일 한 줄(li). 마감일·우선순위·카테고리 표시는 '열기' 버튼 밖, 같은 줄에 있다 */
const rowOf = (title: string) => {
  const row = screen.getByRole('button', { name: strings.todo.open(title) }).closest('li');
  if (!row) throw new Error(`"${title}" 행이 없다`);
  return row;
};

beforeEach(() => {
  // 날짜 표기를 고정한다 (2026-12-18 금요일). 타이머는 실제 것을 써서 user-event가 동작하게 한다.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 18, 9, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('빠른 입력 (F-01)', () => {
  it('제목을 입력하고 Enter를 누르면 목록에 추가되고 입력창이 비워진다', async () => {
    const { user } = renderApp();
    await user.type(quickAdd(), '장보기{Enter}');

    expect(within(list()).getByText('장보기')).toBeInTheDocument();
    expect(quickAdd()).toHaveValue('');
    expect(store().todos[0]).toMatchObject({ title: '장보기', priority: 'medium' });
  });

  it('빈 제목은 저장하지 않고 오류 메시지를 보여 준다', async () => {
    const { user } = renderApp();
    await user.type(quickAdd(), '   {Enter}');

    expect(screen.getByRole('alert')).toHaveTextContent(strings.errors.titleRequired);
    expect(quickAdd()).toHaveAttribute('aria-invalid', 'true');
    expect(store().todos).toHaveLength(0);

    await user.type(quickAdd(), 'a');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it("'새 할 일'과 '첫 할 일 추가' 버튼은 입력창에 포커스를 준다", async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: strings.list.emptyAction }));
    expect(quickAdd()).toHaveFocus();

    quickAdd().blur();
    await user.click(screen.getByRole('button', { name: new RegExp(strings.header.newTodo) }));
    expect(quickAdd()).toHaveFocus();
  });
});

describe('빈 상태', () => {
  it('할 일이 없으면 안내 문구를 보여 준다', () => {
    renderApp();
    expect(screen.getByText(strings.list.emptyTitle)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: strings.list.heading })).not.toBeInTheDocument();
  });
});

describe('완료 토글 (F-03)', () => {
  it('체크하면 completedAt이 기록되고 목록 하단으로 이동한다. 해제하면 원래 자리로 돌아온다', async () => {
    const todos = [makeTodo({ title: 'A' }), makeTodo({ title: 'B' }), makeTodo({ title: 'C' })];
    const { user } = renderApp({ todos });

    await user.click(screen.getByRole('checkbox', { name: strings.todo.toggle('A') }));

    expect(store().todos[0]).toMatchObject({ completed: true, completedAt: expect.any(String) });
    expect(itemTitles()).toEqual(['B', 'C', 'A']);
    expect(screen.getByRole('checkbox', { name: strings.todo.toggle('A') })).toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: strings.todo.toggle('A') }));
    expect(store().todos[0]).not.toHaveProperty('completedAt');
    expect(itemTitles()).toEqual(['A', 'B', 'C']);
  });
});

describe('목록 컬럼과 진행사항', () => {
  it('등록일·완료일·비고·우선순위·카테고리를 각 줄에 표시한다', () => {
    const work = makeCategory({ name: '업무' });
    renderApp({
      categories: [work],
      todos: [
        makeTodo({
          title: '보고서',
          note: '팀장님 검토 필요',
          priority: 'high',
          categoryId: work.id,
          createdAt: new Date(2026, 11, 10, 9).toISOString(),
          completed: true,
          completedAt: new Date(2026, 11, 17, 18).toISOString(),
        }),
        makeTodo({ title: '작년 일', createdAt: new Date(2025, 11, 1, 9).toISOString() }),
      ],
    });

    const row = rowOf('보고서');
    expect(row).toHaveTextContent(`${strings.list.columns.createdAt} 12월 10일`);
    expect(row).toHaveTextContent(`${strings.list.columns.completedAt} 12월 17일`);
    expect(row).toHaveTextContent('팀장님 검토 필요');
    expect(row).toHaveTextContent(strings.priority.high);
    expect(row).toHaveTextContent('업무');
    // 다른 해는 연도를 붙인다
    expect(rowOf('작년 일')).toHaveTextContent('25. 12. 1.');
  });

  it('진행사항을 대기 → 진행 중 → 완료로 바꾸면 완료 체크와 완료일이 함께 바뀐다', async () => {
    const { user } = renderApp({ todos: [makeTodo({ title: 'A' })] });
    const select = () => screen.getByRole('combobox', { name: strings.todo.progress('A') });
    const checkbox = () => screen.getByRole('checkbox', { name: strings.todo.toggle('A') });

    expect(select()).toHaveValue('todo');

    await user.selectOptions(select(), 'doing');
    expect(store().todos[0]).toMatchObject({ completed: false, startedAt: expect.any(String) });
    expect(checkbox()).not.toBeChecked();

    await user.selectOptions(select(), 'done');
    expect(store().todos[0]).toMatchObject({ completed: true, completedAt: expect.any(String) });
    expect(checkbox()).toBeChecked();
    expect(rowOf('A')).toHaveTextContent(`${strings.list.columns.completedAt} 12월 18일`);

    // 체크를 풀면 시작 기록이 남아 있어 '진행 중'으로 돌아간다
    await user.click(checkbox());
    expect(select()).toHaveValue('doing');

    await user.selectOptions(select(), 'todo');
    expect(store().todos[0]).not.toHaveProperty('startedAt');
  });
});

describe('날짜 칸 달력', () => {
  it('등록일 칸을 누르면 달력이 열리고, 고른 날짜로 바뀐다. 오늘 이후는 고를 수 없다', async () => {
    const { user } = renderApp({
      todos: [makeTodo({ title: 'A', createdAt: new Date(2026, 11, 16, 9).toISOString() })],
    });
    await user.click(
      // jsdom은 인라인 요소 사이 공백을 이름에서 빼므로(브라우저는 '등록일 12월 16일') 공백을 선택으로 둔다
      within(rowOf('A')).getByRole('button', {
        name: new RegExp(`^${strings.list.columns.createdAt}\\s?12월 16일$`),
      }),
    );
    const picker = await screen.findByRole('dialog', {
      name: strings.list.pickerLabel(strings.list.columns.createdAt, 'A'),
    });
    // 오늘(18일) 이후는 비활성
    expect(within(picker).getByRole('button', { name: /12월 19,/ })).toBeDisabled();

    await user.click(within(picker).getByRole('button', { name: /12월 10,/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store().todos[0]?.createdAt).toBe(new Date(2026, 11, 10, 9).toISOString());
    expect(rowOf('A')).toHaveTextContent(`${strings.list.columns.createdAt} 12월 10일`);
  });

  it('빈 완료일 칸에서 날짜를 고르면 그 날짜로 완료된다', async () => {
    const { user } = renderApp({
      todos: [makeTodo({ title: 'A', createdAt: new Date(2026, 11, 1, 9).toISOString() })],
    });
    await user.click(
      screen.getByRole('button', { name: strings.list.pickDate(strings.list.columns.completedAt) }),
    );
    const picker = await screen.findByRole('dialog');
    await user.click(within(picker).getByRole('button', { name: /12월 15,/ }));
    expect(store().todos[0]).toMatchObject({ completed: true });
    expect(store().todos[0]?.completedAt).toBe(new Date(2026, 11, 15, 9).toISOString());
  });
});

describe('컬럼 머리글 정렬·순서', () => {
  const sortButton = (label: string) => {
    const button = screen
      .getAllByRole('button')
      .find(
        (b) => b.getAttribute('data-slot') === 'column-sort' && b.textContent?.startsWith(label),
      );
    if (!button) throw new Error(`'${label}' 머리글이 없다`);
    return button;
  };

  it('머리글을 누르면 그 컬럼으로 정렬하고, 다시 누르면 방향이 바뀐다', async () => {
    const { user } = renderApp({
      todos: [
        makeTodo({ title: '나', createdAt: '2026-12-02T00:00:00Z' }),
        makeTodo({ title: '가', createdAt: '2026-12-01T00:00:00Z' }),
        makeTodo({ title: '다', createdAt: '2026-12-03T00:00:00Z' }),
      ],
    });
    expect(itemTitles()).toEqual(['다', '나', '가']); // 기본: 등록일 최신 순

    await user.click(sortButton(strings.list.columns.title));
    expect(itemTitles()).toEqual(['가', '나', '다']);
    expect(sortButton(strings.list.columns.title)).toHaveTextContent(
      strings.list.sortedState(strings.filters.sortDir.asc),
    );

    await user.click(sortButton(strings.list.columns.title));
    expect(itemTitles()).toEqual(['다', '나', '가']);
    expect(store().preferences.filter).toMatchObject({ sortBy: 'title', sortDir: 'desc' });
  });

  it('컬럼 순서 설정 창에서 화살표로 컬럼을 옮긴다', async () => {
    const { user } = renderApp({ todos: [makeTodo({ title: 'A' })] });
    await user.click(screen.getByRole('button', { name: strings.list.columnSettings }));
    const dialog = await screen.findByRole('dialog', { name: strings.list.columnSettings });

    await user.click(
      within(dialog).getByRole('button', {
        name: strings.list.moveLeft(strings.list.columns.note),
      }),
    );
    expect(store().preferences.columns.slice(-2)).toEqual(['note', 'category']);

    await user.click(within(dialog).getByRole('button', { name: strings.list.resetColumns }));
    expect(store().preferences.columns.at(-1)).toBe('note');
  });
});

describe('삭제와 실행 취소 (F-04)', () => {
  it('삭제하면 토스트가 뜨고, 실행 취소를 누르면 원래 위치로 복구된다', async () => {
    const todos = [makeTodo({ title: 'A' }), makeTodo({ title: 'B' }), makeTodo({ title: 'C' })];
    const { user } = renderApp({ todos });

    await user.click(screen.getByRole('button', { name: strings.todo.remove('B') }));

    expect(itemTitles()).toEqual(['A', 'C']);
    expect(await screen.findByText(strings.todo.deleted)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: strings.todo.undo }));

    expect(itemTitles()).toEqual(['A', 'B', 'C']);
    expect(store().todos.map((t) => t.title)).toEqual(['A', 'B', 'C']);
  });
});

describe('마감일 표시 (F-05)', () => {
  it('오늘 마감은 주황, 지난 마감(미완료)은 빨강 상태로 표시하고 상대 날짜를 쓴다', () => {
    renderApp({
      todos: [
        makeTodo({ title: '오늘 것', dueDate: '2026-12-18' }),
        makeTodo({ title: '지난 것', dueDate: '2026-12-15' }),
        makeTodo({ title: '지난 완료', dueDate: '2026-12-15', completed: true }),
        makeTodo({ title: '내일 것', dueDate: '2026-12-19' }),
      ],
    });

    const timeOf = (title: string) =>
      within(rowOf(title)).getByText(
        (_, el) => el?.tagName === 'TIME' && el.hasAttribute('data-status'),
      );

    expect(timeOf('오늘 것')).toHaveAttribute('data-status', 'today');
    expect(timeOf('오늘 것')).toHaveTextContent('오늘');
    expect(timeOf('지난 것')).toHaveAttribute('data-status', 'overdue');
    expect(timeOf('지난 것')).toHaveTextContent('3일 지남');
    expect(timeOf('지난 것')).toHaveAttribute('title', '2026년 12월 15일 (화)');
    expect(timeOf('지난 완료')).toHaveAttribute('data-status', 'upcoming');
    expect(timeOf('내일 것')).toHaveTextContent('내일');
  });
});

describe('상세 패널 (F-02)', () => {
  it('항목을 누르면 열리고, 제목·메모·우선순위 변경이 즉시 저장되며, Esc로 닫힌다', async () => {
    const { user } = renderApp({ todos: [makeTodo({ title: '보고서' })] });

    await user.click(screen.getByRole('button', { name: strings.todo.open('보고서') }));
    const panel = await screen.findByRole('dialog', { name: strings.detail.heading });

    const title = within(panel).getByRole('textbox', { name: strings.detail.title });
    await user.clear(title);
    expect(within(panel).getByRole('alert')).toHaveTextContent(strings.errors.titleRequired);
    expect(store().todos[0]?.title).toBe('보고서'); // 빈 제목은 저장 안 됨
    await user.type(title, '주간 보고서');
    expect(store().todos[0]?.title).toBe('주간 보고서');

    await user.type(
      within(panel).getByRole('textbox', { name: strings.detail.note }),
      '금요일까지',
    );
    expect(store().todos[0]?.note).toBe('금요일까지');

    await user.click(within(panel).getByRole('combobox', { name: strings.detail.priority }));
    await user.click(await screen.findByRole('option', { name: strings.priority.high }));
    expect(store().todos[0]?.priority).toBe('high');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(within(list()).getByText('주간 보고서')).toBeInTheDocument();
  });

  it('날짜 선택기로 마감일을 지정하고 지울 수 있다', async () => {
    const { user } = renderApp({ todos: [makeTodo({ title: '보고서' })] });
    await user.click(screen.getByRole('button', { name: strings.todo.open('보고서') }));
    const panel = await screen.findByRole('dialog');

    // 이름 = '마감일' + 보이는 값 (WCAG 2.5.3)
    await user.click(
      within(panel).getByRole('button', {
        name: `${strings.detail.dueDate} ${strings.detail.pickDate}`,
      }),
    );
    const calendar = await screen.findByRole('grid');
    await user.click(within(calendar).getByRole('button', { name: /12월 24,/ }));

    expect(store().todos[0]?.dueDate).toBe('2026-12-24');
    expect(
      within(panel).getByRole('button', {
        name: `${strings.detail.dueDate} 2026년 12월 24일 (목)`,
      }),
    ).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: strings.detail.clearDate }));
    expect(store().todos[0]).not.toHaveProperty('dueDate');
  });

  it('패널에서 삭제하면 패널이 닫히고 실행 취소 토스트가 뜬다', async () => {
    const { user } = renderApp({ todos: [makeTodo({ title: '보고서' })] });
    await user.click(screen.getByRole('button', { name: strings.todo.open('보고서') }));
    const panel = await screen.findByRole('dialog');

    await user.click(within(panel).getByRole('button', { name: strings.detail.delete }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(store().todos).toHaveLength(0);
    expect(await screen.findByText(strings.todo.deleted)).toBeInTheDocument();
  });
});

describe('카테고리 (F-07)', () => {
  it('사이드바에서 만들고, 상세 패널에서 지정하고, 지우면 할 일은 남는다', async () => {
    const { user } = renderApp({ todos: [makeTodo({ title: '보고서' })] });

    await user.type(screen.getByRole('textbox', { name: strings.categories.nameLabel }), '업무');
    await user.click(screen.getByRole('radio', { name: strings.categories.colors.violet }));
    await user.click(screen.getByRole('button', { name: strings.categories.add }));
    expect(store().categories[0]).toMatchObject({ name: '업무', color: 'violet' });

    await user.click(screen.getByRole('button', { name: strings.todo.open('보고서') }));
    const panel = await screen.findByRole('dialog');
    await user.click(within(panel).getByRole('combobox', { name: strings.detail.category }));
    await user.click(await screen.findByRole('option', { name: '업무' }));
    expect(store().todos[0]?.categoryId).toBe(store().categories[0]?.id);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(within(rowOf('보고서')).getByText('업무')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: strings.categories.remove('업무') }));
    expect(store().categories).toHaveLength(0);
    expect(store().todos).toHaveLength(1);
    expect(store().todos[0]).not.toHaveProperty('categoryId');
  });

  it('중복 이름은 오류를 보여 준다', async () => {
    const { user } = renderApp({ categories: [makeCategory({ name: '업무' })] });
    await user.type(
      screen.getByRole('textbox', { name: strings.categories.nameLabel }),
      '업무{Enter}',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(strings.errors.categoryNameDuplicate);
  });
});

describe('로컬 저장 실패 알림', () => {
  it('저장에 실패하면 오류 토스트를 보여 준다', async () => {
    const { user } = renderApp();
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    await user.type(quickAdd(), '장보기{Enter}');

    expect(await screen.findByText(strings.errors.storageFailed)).toBeInTheDocument();
    expect(within(list()).getByText('장보기')).toBeInTheDocument();
    setItem.mockRestore();
  });
});
