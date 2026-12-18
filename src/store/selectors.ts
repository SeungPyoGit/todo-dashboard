/**
 * 컴포넌트는 스토어를 직접 읽지 않고 이 셀렉터로 필요한 값만 구독한다.
 * 배열을 새로 만드는 파생 값(필터 결과, 통계)은 useShallow나 useMemo와 함께 쓴다.
 */
import { isInRange, isOverdue, todayString, weekRange } from '@/lib/date';
import { getProgress } from '@/lib/progress';
import {
  DEFAULT_FILTER,
  DEFAULT_SORT_DIR,
  type Category,
  type FilterState,
  type Priority,
  type Progress,
  type SortDir,
  type SortKey,
  type Todo,
} from '@/types';
import type { TodoStore } from './useTodoStore';

export const selectTodos = (s: TodoStore) => s.todos;
export const selectCategories = (s: TodoStore) => s.categories;
export const selectFilter = (s: TodoStore) => s.preferences.filter;
export const selectTheme = (s: TodoStore) => s.preferences.theme;
export const selectStorageError = (s: TodoStore) => s.storageError;
export const selectSearchQuery = (s: TodoStore) => s.searchQuery;
export const selectColumns = (s: TodoStore) => s.preferences.columns;

export const selectTodoById = (id: string | null) => (s: TodoStore) =>
  id === null ? undefined : s.todos.find((t) => t.id === id);
export const selectCategoryById = (id: string) => (s: TodoStore) =>
  s.categories.find((c) => c.id === id);

// 액션 (참조가 바뀌지 않는다)
export const selectAddTodo = (s: TodoStore) => s.addTodo;
export const selectUpdateTodo = (s: TodoStore) => s.updateTodo;
export const selectToggleTodo = (s: TodoStore) => s.toggleTodo;
export const selectSetProgress = (s: TodoStore) => s.setProgress;
export const selectSetTodoDate = (s: TodoStore) => s.setTodoDate;
export const selectSetSort = (s: TodoStore) => s.setSort;
export const selectMoveColumn = (s: TodoStore) => s.moveColumn;
export const selectResetColumns = (s: TodoStore) => s.resetColumns;
export const selectDeleteTodo = (s: TodoStore) => s.deleteTodo;
export const selectRestoreTodo = (s: TodoStore) => s.restoreTodo;
export const selectAddCategory = (s: TodoStore) => s.addCategory;
export const selectDeleteCategory = (s: TodoStore) => s.deleteCategory;
export const selectClearStorageError = (s: TodoStore) => s.clearStorageError;
export const selectSetFilter = (s: TodoStore) => s.setFilter;
export const selectResetFilter = (s: TodoStore) => s.resetFilter;
export const selectApplyView = (s: TodoStore) => s.applyView;
export const selectSetSearchQuery = (s: TodoStore) => s.setSearchQuery;
export const selectSetTheme = (s: TodoStore) => s.setTheme;

/** 액션 묶음. 매번 새 객체를 반환하므로 반드시 useShallow(selectActions)로 구독한다. */
export const selectActions = (s: TodoStore) => ({
  addTodo: s.addTodo,
  updateTodo: s.updateTodo,
  toggleTodo: s.toggleTodo,
  deleteTodo: s.deleteTodo,
  restoreTodo: s.restoreTodo,
  addCategory: s.addCategory,
  updateCategory: s.updateCategory,
  deleteCategory: s.deleteCategory,
  setTheme: s.setTheme,
  setFilter: s.setFilter,
  resetFilter: s.resetFilter,
  clearStorageError: s.clearStorageError,
});

/** 목록 표시 순서: 미완료 → 완료, 각 그룹 안에서는 주어진 순서 유지 (F-03) */
export function orderForDisplay(todos: readonly Todo[]): Todo[] {
  return [...todos.filter((t) => !t.completed), ...todos.filter((t) => t.completed)];
}

// ---------- 필터·정렬·검색 (F-10, F-11) ----------

export type ViewFilter = Partial<Omit<FilterState, 'sortBy' | 'sortDir'>>;

/** 상태·카테고리·우선순위·마감 조건을 모두 만족하는지 */
export function matchesFilter(todo: Todo, filter: FilterState, now: Date = new Date()): boolean {
  if (filter.status === 'active' && todo.completed) return false;
  if (filter.status === 'completed' && !todo.completed) return false;
  if (filter.categoryId !== null && todo.categoryId !== filter.categoryId) return false;
  if (filter.priority !== null && todo.priority !== filter.priority) return false;

  switch (filter.due) {
    case 'any':
      return true;
    case 'today':
      return todo.dueDate === todayString(now);
    case 'overdue':
      return isOverdue(todo, now);
    case 'upcoming':
      return !!todo.dueDate && todo.dueDate > todayString(now);
    case 'week': {
      const { start, end } = weekRange(now);
      return !!todo.dueDate && isInRange(todo.dueDate, start, end);
    }
  }
}

/** 제목·메모에서 대소문자 구분 없이 찾는다. 빈 검색어는 모두 통과. */
export function matchesQuery(todo: Todo, query: string): boolean {
  const q = query.trim().toLocaleLowerCase('ko-KR');
  if (q === '') return true;
  return (
    todo.title.toLocaleLowerCase('ko-KR').includes(q) ||
    (todo.note?.toLocaleLowerCase('ko-KR').includes(q) ?? false)
  );
}

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const PROGRESS_RANK: Record<Progress, number> = { todo: 0, doing: 1, done: 2 };
// ISO 날짜·시각 문자열은 사전순 = 시간순이라 localeCompare(로캘 처리, 느림) 대신 단순 비교를 쓴다
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
// 글자 컬럼(내용·카테고리·비고)은 가나다순, 숫자는 크기순('2장' < '10장')
const collator = new Intl.Collator('ko-KR', { numeric: true });
const TEXT_KEYS: ReadonlySet<SortKey> = new Set(['title', 'category', 'note']);
const newestFirst = (a: Todo, b: Todo) => cmp(b.createdAt, a.createdAt);
const dueAsc = (a: Todo, b: Todo) => {
  if (a.dueDate === b.dueDate) return 0;
  if (!a.dueDate) return 1; // 마감일 없는 항목은 뒤로
  if (!b.dueDate) return -1;
  return cmp(a.dueDate, b.dueDate);
};

type CategoryName = (id: string) => string | undefined;

function sortValue(t: Todo, key: SortKey, categoryName: CategoryName): string | number | undefined {
  switch (key) {
    case 'createdAt':
      return t.createdAt;
    case 'completedAt':
      return t.completedAt;
    case 'title':
      return t.title;
    case 'progress':
      return PROGRESS_RANK[getProgress(t)];
    case 'dueDate':
      return t.dueDate;
    case 'priority':
      return PRIORITY_RANK[t.priority];
    case 'category':
      return t.categoryId ? categoryName(t.categoryId) : undefined;
    case 'note':
      return t.note || undefined;
  }
}

/**
 * 컬럼 정렬. 값이 없는 항목(마감일 없음 등)은 방향과 상관없이 맨 뒤로 보낸다.
 * 같은 값끼리는 우선순위 정렬이면 마감일 빠른 순, 그 밖에는 등록일 최신 순.
 */
export function compareTodos(
  sortBy: SortKey,
  sortDir: SortDir = DEFAULT_SORT_DIR[sortBy],
  categoryName: CategoryName = () => undefined,
): (a: Todo, b: Todo) => number {
  const sign = sortDir === 'asc' ? 1 : -1;
  const text = TEXT_KEYS.has(sortBy);
  return (a, b) => {
    const va = sortValue(a, sortBy, categoryName);
    const vb = sortValue(b, sortBy, categoryName);
    let c = 0;
    if (va !== vb) {
      if (va === undefined) return 1;
      if (vb === undefined) return -1;
      c =
        sign *
        (text
          ? collator.compare(String(va), String(vb))
          : typeof va === 'number' && typeof vb === 'number'
            ? va - vb
            : cmp(String(va), String(vb)));
    }
    return c || (sortBy === 'priority' ? dueAsc(a, b) : 0) || newestFirst(a, b);
  };
}

/** 진행사항·완료일 정렬은 완료 여부가 곧 정렬 기준이라 '완료 항목은 아래로'를 적용하지 않는다 */
const KEEP_SORTED_ORDER: ReadonlySet<SortKey> = new Set(['progress', 'completedAt']);

/** 화면에 보일 목록: 필터 → 검색 → 정렬 → 완료 항목은 아래로 */
export function getVisibleTodos(
  todos: readonly Todo[],
  filter: FilterState,
  query: string,
  now: Date = new Date(),
  categories: readonly Category[] = [],
): Todo[] {
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const visible = todos.filter((t) => matchesFilter(t, filter, now) && matchesQuery(t, query));
  const sorted = visible.sort(compareTodos(filter.sortBy, filter.sortDir, (id) => names.get(id)));
  return KEEP_SORTED_ORDER.has(filter.sortBy) ? sorted : orderForDisplay(sorted);
}

/** 정렬 말고 조건이 하나라도 걸려 있는지 */
export function isFilterActive(filter: FilterState, query = ''): boolean {
  return (
    query.trim() !== '' ||
    filter.status !== DEFAULT_FILTER.status ||
    filter.categoryId !== DEFAULT_FILTER.categoryId ||
    filter.priority !== DEFAULT_FILTER.priority ||
    filter.due !== DEFAULT_FILTER.due
  );
}

/** 현재 필터가 보기 프리셋과 정확히 같은지 (사이드바·카드의 선택 표시용) */
export function isViewActive(filter: FilterState, view: ViewFilter): boolean {
  const target = { ...DEFAULT_FILTER, ...view };
  return (
    filter.status === target.status &&
    filter.categoryId === target.categoryId &&
    filter.priority === target.priority &&
    filter.due === target.due
  );
}
