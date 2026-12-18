import { describe, expect, it } from 'vitest';
import { makeTodo } from '@/test/factories';
import { getProgress, withProgress } from './progress';

const NOW = '2026-12-18T03:00:00.000Z';
const EARLIER = '2026-12-17T03:00:00.000Z';

describe('getProgress', () => {
  it('완료 → done, 시작함 → doing, 그 밖 → todo', () => {
    expect(getProgress({ completed: false })).toBe('todo');
    expect(getProgress({ completed: false, startedAt: EARLIER })).toBe('doing');
    expect(getProgress({ completed: true })).toBe('done');
    expect(getProgress({ completed: true, startedAt: EARLIER })).toBe('done');
  });
});

describe('withProgress', () => {
  it('같은 단계면 원래 객체를 돌려준다', () => {
    const todo = makeTodo();
    expect(withProgress(todo, 'todo', NOW)).toBe(todo);
  });

  it('대기 → 진행 중: 시작 시각을 기록한다', () => {
    const next = withProgress(makeTodo(), 'doing', NOW);
    expect(next).toMatchObject({ completed: false, startedAt: NOW, updatedAt: NOW });
    expect(next.completedAt).toBeUndefined();
  });

  it('진행 중 → 완료: 완료 시각을 남기고 시작 시각은 유지한다', () => {
    const next = withProgress(makeTodo({ startedAt: EARLIER }), 'done', NOW);
    expect(next).toMatchObject({ completed: true, completedAt: NOW, startedAt: EARLIER });
  });

  it('완료 → 진행 중: 완료 시각을 지우고, 처음 시작 시각은 유지한다', () => {
    const done = makeTodo({ completed: true, completedAt: EARLIER, startedAt: EARLIER });
    const next = withProgress(done, 'doing', NOW);
    expect(next).toMatchObject({ completed: false, startedAt: EARLIER });
    expect(next.completedAt).toBeUndefined();
  });

  it('완료 → 대기: 완료·시작 기록을 모두 지운다', () => {
    const done = makeTodo({ completed: true, completedAt: EARLIER, startedAt: EARLIER });
    const next = withProgress(done, 'todo', NOW);
    expect(getProgress(next)).toBe('todo');
    expect(next.completedAt).toBeUndefined();
    expect(next.startedAt).toBeUndefined();
  });
});
