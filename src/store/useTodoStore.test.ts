import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '@/lib/storage';
import { strings } from '@/lib/strings';
import { CATEGORY_COLORS, DEFAULT_FILTER, type Todo } from '@/types';
import {
  createInitialState,
  migrate,
  SCHEMA_VERSION,
  useTodoStore,
  type TodoPatch,
} from './useTodoStore';

const store = () => useTodoStore.getState();

function addOk(title: string, fields: Omit<TodoPatch, 'title'> = {}): Todo {
  const result = store().addTodo(title, fields);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function deleteOk(id: string) {
  const deleted = store().deleteTodo(id);
  if (!deleted) throw new Error(`삭제 실패: ${id}`);
  return deleted;
}

function addCategoryOk(name: string) {
  const result = store().addCategory(name, 'blue');
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

beforeEach(() => {
  localStorage.clear();
  useTodoStore.setState(createInitialState());
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 18, 9, 0));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('addTodo (F-01)', () => {
  it('제목만으로 만들고 기본값을 채운다', () => {
    const todo = addOk('  장보기  ');
    expect(todo).toMatchObject({
      title: '장보기',
      priority: 'medium',
      completed: false,
    });
    expect(todo.id).toEqual(expect.any(String));
    expect(todo.createdAt).toBe(new Date(2026, 11, 18, 9, 0).toISOString());
    expect(store().todos).toEqual([todo]);
  });

  it.each(['', '   '])('빈 제목(%j)은 저장하지 않고 오류를 돌려준다', (title) => {
    expect(store().addTodo(title)).toEqual({ ok: false, error: strings.errors.titleRequired });
    expect(store().todos).toHaveLength(0);
  });

  it('제목은 200자까지 허용한다', () => {
    expect(store().addTodo('가'.repeat(200)).ok).toBe(true);
    expect(store().addTodo('가'.repeat(201))).toEqual({
      ok: false,
      error: strings.errors.titleTooLong,
    });
  });

  it('새 할 일은 목록 맨 앞에 추가된다', () => {
    const first = addOk('첫째');
    const second = addOk('둘째');
    expect(store().todos.map((t) => t.id)).toEqual([second.id, first.id]);
  });

  it('추가 필드도 검증한다', () => {
    expect(store().addTodo('a', { dueDate: '2026-02-30' })).toEqual({
      ok: false,
      error: strings.errors.invalidDate,
    });
    expect(store().addTodo('a', { categoryId: 'nope' })).toEqual({
      ok: false,
      error: strings.errors.categoryNotFound,
    });
  });
});

describe('updateTodo (F-02, F-05, F-06)', () => {
  it('필드를 바꾸고 updatedAt을 갱신한다', () => {
    const todo = addOk('보고서');
    const category = addCategoryOk('업무');
    vi.setSystemTime(new Date(2026, 11, 18, 10, 0));

    const result = store().updateTodo(todo.id, {
      title: '주간 보고서',
      note: '금요일까지',
      dueDate: '2026-12-19',
      priority: 'high',
      categoryId: category.id,
    });

    expect(result.ok).toBe(true);
    expect(store().todos[0]).toMatchObject({
      title: '주간 보고서',
      note: '금요일까지',
      dueDate: '2026-12-19',
      priority: 'high',
      categoryId: category.id,
      createdAt: todo.createdAt,
      updatedAt: new Date(2026, 11, 18, 10, 0).toISOString(),
    });
  });

  it('undefined를 주면 선택 필드를 비운다', () => {
    const todo = addOk('a', { dueDate: '2026-12-19', note: '메모' });
    store().updateTodo(todo.id, { dueDate: undefined, note: undefined });
    const updated = store().todos[0];
    expect(updated).not.toHaveProperty('dueDate');
    expect(updated).not.toHaveProperty('note');
  });

  it('잘못된 값은 저장하지 않는다', () => {
    const todo = addOk('a');
    expect(store().updateTodo(todo.id, { title: ' ' })).toEqual({
      ok: false,
      error: strings.errors.titleRequired,
    });
    expect(store().updateTodo(todo.id, { note: 'x'.repeat(2001) })).toEqual({
      ok: false,
      error: strings.errors.noteTooLong,
    });
    expect(store().updateTodo('missing', { title: 'b' })).toEqual({
      ok: false,
      error: strings.errors.todoNotFound,
    });
    expect(store().todos[0]).toEqual(todo);
  });
});

describe('toggleTodo (F-03)', () => {
  it('완료하면 completedAt을 기록하고, 해제하면 지운다', () => {
    const todo = addOk('a');
    vi.setSystemTime(new Date(2026, 11, 18, 11, 30));

    store().toggleTodo(todo.id);
    expect(store().todos[0]).toMatchObject({
      completed: true,
      completedAt: new Date(2026, 11, 18, 11, 30).toISOString(),
    });

    store().toggleTodo(todo.id);
    expect(store().todos[0]?.completed).toBe(false);
    expect(store().todos[0]).not.toHaveProperty('completedAt');
  });
});

describe('setProgress (진행사항)', () => {
  it('진행 중이면 시작 시각, 완료면 완료 시각을 기록하고 다른 할 일은 건드리지 않는다', () => {
    const a = addOk('a');
    const b = addOk('b');
    vi.setSystemTime(new Date(2026, 11, 18, 10));

    store().setProgress(a.id, 'doing');
    const started = store().todos.find((t) => t.id === a.id);
    expect(started).toMatchObject({
      completed: false,
      startedAt: new Date(2026, 11, 18, 10).toISOString(),
    });

    store().setProgress(a.id, 'done');
    expect(store().todos.find((t) => t.id === a.id)).toMatchObject({
      completed: true,
      completedAt: new Date(2026, 11, 18, 10).toISOString(),
      startedAt: started?.startedAt,
    });
    expect(store().todos.find((t) => t.id === b.id)).toEqual(b);
  });
});

describe('deleteTodo / restoreTodo (F-04)', () => {
  it('삭제 후 실행 취소하면 원래 위치로 복구된다', () => {
    const c = addOk('c');
    const b = addOk('b');
    const a = addOk('a'); // 순서: a, b, c

    const deleted = deleteOk(b.id);
    expect(deleted).toEqual({ todo: b, index: 1 });
    expect(store().todos.map((t) => t.id)).toEqual([a.id, c.id]);

    store().restoreTodo(deleted);
    expect(store().todos.map((t) => t.id)).toEqual([a.id, b.id, c.id]);
  });

  it('없는 할 일을 지우면 null', () => {
    expect(store().deleteTodo('missing')).toBeNull();
  });

  it('같은 할 일을 두 번 복구하지 않는다', () => {
    const a = addOk('a');
    const deleted = deleteOk(a.id);
    store().restoreTodo(deleted);
    store().restoreTodo(deleted);
    expect(store().todos).toHaveLength(1);
  });

  it('삭제 사이에 카테고리가 지워졌으면 categoryId 없이 복구한다', () => {
    const category = addCategoryOk('업무');
    const a = addOk('a', { categoryId: category.id });
    const deleted = deleteOk(a.id);
    store().deleteCategory(category.id);
    store().restoreTodo(deleted);
    expect(store().todos[0]).not.toHaveProperty('categoryId');
  });
});

describe('카테고리 (F-07)', () => {
  it('이름과 색으로 만든다', () => {
    const result = store().addCategory(' 업무 ', 'violet');
    expect(result.ok && result.value).toMatchObject({ name: '업무', color: 'violet' });
  });

  it('이름은 1~30자, 대소문자 무시 중복 불가', () => {
    expect(store().addCategory(' ', 'blue')).toEqual({
      ok: false,
      error: strings.errors.categoryNameRequired,
    });
    expect(store().addCategory('가'.repeat(31), 'blue')).toEqual({
      ok: false,
      error: strings.errors.categoryNameTooLong,
    });
    addCategoryOk('Work');
    expect(store().addCategory('work', 'red')).toEqual({
      ok: false,
      error: strings.errors.categoryNameDuplicate,
    });
  });

  it('최대 20개까지만 만든다', () => {
    for (let i = 0; i < 20; i += 1) addCategoryOk(`c${i}`);
    expect(store().addCategory('c20', 'blue')).toEqual({
      ok: false,
      error: strings.errors.categoryLimit,
    });
  });

  it('프리셋에 없는 색은 거부한다', () => {
    const color = 'black' as (typeof CATEGORY_COLORS)[number];
    expect(store().addCategory('a', color)).toEqual({
      ok: false,
      error: strings.errors.invalidColor,
    });
  });

  it('이름·색을 바꿀 수 있고, 자기 이름과는 중복으로 보지 않는다', () => {
    const work = addCategoryOk('업무');
    addCategoryOk('개인');
    expect(store().updateCategory(work.id, { name: '업무', color: 'red' }).ok).toBe(true);
    expect(store().updateCategory(work.id, { name: '개인' })).toEqual({
      ok: false,
      error: strings.errors.categoryNameDuplicate,
    });
    expect(store().categories[0]).toMatchObject({ name: '업무', color: 'red' });
  });

  it('카테고리를 지우면 할 일은 남고 categoryId만 비워진다', () => {
    const work = addCategoryOk('업무');
    const home = addCategoryOk('집');
    const a = addOk('a', { categoryId: work.id });
    const b = addOk('b', { categoryId: home.id });
    store().setFilter({ categoryId: work.id });

    store().deleteCategory(work.id);

    expect(store().categories.map((c) => c.id)).toEqual([home.id]);
    expect(store().todos).toHaveLength(2);
    expect(store().todos.find((t) => t.id === a.id)).not.toHaveProperty('categoryId');
    expect(store().todos.find((t) => t.id === b.id)?.categoryId).toBe(home.id);
    expect(store().preferences.filter.categoryId).toBeNull();
  });
});

describe('환경 설정', () => {
  it('테마와 필터를 바꾸고 필터를 초기화한다', () => {
    store().setTheme('dark');
    store().setFilter({ status: 'completed', priority: 'high' });
    expect(store().preferences).toEqual({
      theme: 'dark',
      filter: { ...DEFAULT_FILTER, status: 'completed', priority: 'high' },
    });
    store().resetFilter();
    expect(store().preferences.filter).toEqual(DEFAULT_FILTER);
  });
});

describe('로컬 저장 (F-08)', () => {
  const readSaved = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');

  it("'todo-dashboard:v1' 키에 버전과 함께 저장하고, 임시 상태는 저장하지 않는다", () => {
    const todo = addOk('a');
    const saved = readSaved();
    expect(saved.version).toBe(SCHEMA_VERSION);
    expect(saved.state.todos).toEqual([todo]);
    expect(saved.state).toHaveProperty('categories');
    expect(saved.state).toHaveProperty('preferences');
    expect(saved.state).not.toHaveProperty('storageError');
  });

  it('저장된 데이터를 다시 불러온다 (새로고침)', async () => {
    const todo = addOk('a');
    store().setFilter({ status: 'active' });
    const saved = localStorage.getItem(STORAGE_KEY) ?? '';

    // 메모리만 비운 '새로고침' 상황: setState가 저장소도 덮어쓰므로 저장값을 되돌린다
    useTodoStore.setState(createInitialState());
    localStorage.setItem(STORAGE_KEY, saved);
    expect(store().todos).toHaveLength(0);

    await useTodoStore.persist.rehydrate();

    expect(store().todos).toEqual([todo]);
    expect(store().preferences.filter.status).toBe('active');
  });

  it('예전 색 이름(amber·teal·pink)으로 저장된 카테고리는 새 팔레트로 옮긴다', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          todos: [],
          categories: [
            { id: 'a', name: 'A', color: 'amber' },
            { id: 'b', name: 'B', color: 'teal' },
            { id: 'c', name: 'C', color: 'blue' },
          ],
          preferences: createInitialState().preferences,
        },
      }),
    );
    await useTodoStore.persist.rehydrate();
    expect(store().categories.map((c) => c.color)).toEqual(['yellow', 'aqua', 'blue']);
  });

  it('저장된 필터에 없는 필드는 기본값으로 채운다', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          todos: [],
          categories: [],
          preferences: { theme: 'dark', filter: { status: 'completed' } },
        },
      }),
    );
    await useTodoStore.persist.rehydrate();
    expect(store().preferences).toEqual({
      theme: 'dark',
      filter: { ...DEFAULT_FILTER, status: 'completed' },
    });
  });

  it('저장에 실패해도 메모리 상태는 유지하고 오류를 알린다', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota exceeded', 'QuotaExceededError');
    });

    const todo = addOk('a');
    const second = addOk('b');

    expect(store().todos).toEqual([second, todo]);
    expect(store().storageError).toBe(strings.errors.storageFailed);

    // 저장소가 여전히 실패 중이면 오류를 지워도 다시 알린다
    store().clearStorageError();
    expect(store().storageError).toBe(strings.errors.storageFailed);

    // 저장소가 회복되면 오류를 지울 수 있고, 메모리 상태가 저장된다
    setItem.mockRestore();
    store().clearStorageError();
    expect(store().storageError).toBeNull();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null').state.todos).toHaveLength(2);
  });
});

describe('migrate', () => {
  it('현재 버전 데이터는 그대로 쓴다', () => {
    const state = { todos: [], categories: [], preferences: createInitialState().preferences };
    expect(migrate(state, 1)).toBe(state);
  });

  it('알 수 없는 버전이면 빈 상태로 시작한다', () => {
    expect(migrate({ foo: 1 }, 0)).toEqual({
      todos: [],
      categories: [],
      preferences: { theme: 'system', filter: DEFAULT_FILTER },
    });
  });
});
