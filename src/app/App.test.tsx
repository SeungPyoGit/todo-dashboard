import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { strings } from '@/lib/strings';
import { App } from './App';

describe('App 레이아웃', () => {
  it('헤더, 요약 카드 4개, 할 일 목록 영역을 보여 준다', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: strings.appTitle })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: new RegExp(strings.header.newTodo) }),
    ).toBeInTheDocument();

    const summary = screen.getByRole('region', { name: strings.summary.heading });
    expect(summary.children).toHaveLength(4);

    expect(screen.getByRole('heading', { name: strings.list.heading })).toBeInTheDocument();
  });
});
