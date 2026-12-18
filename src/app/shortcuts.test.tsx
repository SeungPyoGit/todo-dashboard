import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { strings } from '@/lib/strings';
import { makeTodo } from '@/test/factories';
import { renderApp, store } from '@/test/renderApp';
import { nextTheme, resolveTheme } from './theme';

const quickAdd = () => screen.getByRole('textbox', { name: strings.todo.quickAddLabel });
const search = () => screen.getByRole('searchbox', { name: strings.search.label });
const rowButton = (title: string) => screen.getByRole('button', { name: strings.todo.open(title) });

const seed = () => ({
  todos: [
    makeTodo({ title: '첫째', createdAt: '2026-12-03T00:00:00Z' }),
    makeTodo({ title: '둘째', createdAt: '2026-12-02T00:00:00Z' }),
    makeTodo({ title: '셋째', createdAt: '2026-12-01T00:00:00Z' }),
  ],
});

describe('전역 단축키 (F-13)', () => {
  it('N은 빠른 입력, /는 검색으로 포커스를 옮긴다 (한글 자판 물리 키 포함)', async () => {
    const { user } = renderApp();
    await user.keyboard('n');
    expect(quickAdd()).toHaveFocus();
    expect(quickAdd()).toHaveValue(''); // 글자가 입력되지 않는다

    quickAdd().blur();
    await user.keyboard('/');
    expect(search()).toHaveFocus();
    expect(search()).toHaveValue('');

    search().blur();
    // 한글 자판에서 N 자리를 누르면 key='ㅜ', code='KeyN'
    fireEvent.keyDown(document.body, { key: 'ㅜ', code: 'KeyN' });
    expect(quickAdd()).toHaveFocus();
  });

  it('입력창 안에서는 단축키가 글자로 입력된다', async () => {
    const { user } = renderApp();
    await user.click(quickAdd());
    await user.keyboard('n/');
    expect(quickAdd()).toHaveValue('n/');
    expect(search()).not.toHaveFocus();
  });

  it('?는 단축키 도움말을 열고 Esc로 닫는다', async () => {
    const { user } = renderApp();
    await user.keyboard('?');
    const dialog = await screen.findByRole('dialog', { name: strings.shortcuts.heading });
    expect(dialog).toHaveTextContent('Space');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('목록 키보드 조작 (F-13)', () => {
  it('↓로 목록에 들어가 ↑↓로 이동한다', async () => {
    const { user } = renderApp(seed());
    await user.keyboard('{ArrowDown}');
    expect(rowButton('첫째')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(rowButton('셋째')).toHaveFocus(); // 끝에서 멈춘다
    await user.keyboard('{ArrowUp}');
    expect(rowButton('둘째')).toHaveFocus();
  });

  it('Space는 완료를 토글하고 상세 패널은 열지 않는다', async () => {
    const { user } = renderApp(seed());
    rowButton('둘째').focus();
    await user.keyboard(' ');
    expect(store().todos.find((t) => t.title === '둘째')?.completed).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(rowButton('둘째')).toHaveFocus());
  });

  it('Del은 삭제하고 실행 취소 토스트를 띄운 뒤 다음 행에 포커스한다', async () => {
    const { user } = renderApp(seed());
    rowButton('둘째').focus();
    await user.keyboard('{Delete}');
    expect(store().todos.map((t) => t.title)).toEqual(['첫째', '셋째']);
    expect(await screen.findByRole('button', { name: strings.todo.undo })).toBeInTheDocument();
    await waitFor(() => expect(rowButton('셋째')).toHaveFocus());
  });
});

describe('다크 모드 (F-14)', () => {
  it('시스템 → 라이트 → 다크 순으로 바꾸고, 값은 저장 대상 상태에 남는다', async () => {
    const { user } = renderApp();
    const html = document.documentElement;
    const toggle = () => screen.getByRole('button', { name: /^테마:/ });

    expect(html).not.toHaveClass('dark'); // 테스트 환경의 시스템 설정은 라이트
    await user.click(toggle());
    expect(store().preferences.theme).toBe('light');
    await user.click(toggle());
    expect(store().preferences.theme).toBe('dark');
    expect(html).toHaveClass('dark');
    expect(toggle()).toHaveAccessibleName(strings.theme.label(strings.theme.dark));
    await user.click(toggle());
    expect(store().preferences.theme).toBe('system');
    expect(html).not.toHaveClass('dark');
  });

  it('resolveTheme·nextTheme', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(nextTheme('dark')).toBe('system');
  });
});
