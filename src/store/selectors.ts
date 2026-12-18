/**
 * 컴포넌트는 스토어를 직접 읽지 않고 이 셀렉터로 필요한 값만 구독한다.
 * 배열을 새로 만드는 파생 값(필터 결과, 통계)은 useShallow나 useMemo와 함께 쓴다.
 */
import { isInRange, isOverdue, todayString, weekRange } from '@/lib/date';
import { DEFAULT_FILTER, type FilterState, type Priority, type SortKey, type Todo } from '@/types';
import type { TodoStore } from './useTodoStore';

export const selectTodos = (s: TodoStore) => s.todos;
export const selectCategories = (s: TodoStore) => s.categories;
export const selectFilter = (s: TodoStore) => s.preferences.filter;
export const selectTheme = (s: TodoStore) => s.preferences.theme;
export const selectStorageError = (s: TodoStore) => s.storageError;
export const selectSearchQuery = (s: TodoStore) => s.searchQuery;

export const selectTodoById = (id: string | null) => (s: TodoStore) =>
  id === null ? undefined : s.todos.find((t) => t.id === id);
export const selectCategoryById = (id: string) => (s: TodoStore) =>
  s.categories.find((c) => c.id === id);

// 액션 (참조가 바뀌지 않는다)
export const selectAddTodo = (s: TodoStore) => s.addTodo;
export const selectUpdateTodo = (s: TodoStore) => s.updateTodo;
export const selectToggleTodo = (s: TodoStore) => s.toggleTodo;
export const selectSetProgress = (s: TodoStore) => s.setProgress;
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

export type ViewFilter = Partial<Omit<FilterState, 'sortBy'>>;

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
// ISO 날짜·시각 문자열은 사전순 = 시간순이라 localeCompare(로캘 처리, 느림) 대신 단순 비교를 쓴다
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const newestFirst = (a: Todo, b: Todo) => cmp(b.createdAt, a.createdAt);
const dueAsc = (a: Todo, b: Todo) => {
  if (a.dueDate === b.dueDate) return 0;
  if (!a.dueDate) return 1; // 마감일 없는 항목은 뒤로
  if (!b.dueDate) return -1;
  return cmp(a.dueDate, b.dueDate);
};

/** 정렬 기준: 마감일(빠른 순, 없음은 뒤) · 우선순위(높음 먼저) · 생성일(최신 먼저) */
export function compareTodos(sortBy: SortKey): (a: Todo, b: Todo) => number {
  switch (sortBy) {
    case 'dueDate':
      return (a, b) => dueAsc(a, b) || newestFirst(a, b);
    case 'priority':
      return (a, b) =>
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || dueAsc(a, b) || newestFirst(a, b);
    case 'createdAt':
      return newestFirst;
  }
}

/** 화면에 보일 목록: 필터 → 검색 → 정렬 → 완료 항목은 아래로 */
export function getVisibleTodos(
  todos: readonly Todo[],
  filter: FilterState,
  query: string,
  now: Date = new Date(),
): Todo[] {
  const visible = todos.filter((t) => matchesFilter(t, filter, now) && matchesQuery(t, query));
  return orderForDisplay(visible.sort(compareTodos(filter.sortBy)));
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
