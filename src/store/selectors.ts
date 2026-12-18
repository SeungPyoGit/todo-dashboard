/**
 * 컴포넌트는 스토어를 직접 읽지 않고 이 셀렉터로 필요한 값만 구독한다.
 * 배열을 새로 만드는 파생 값(필터 결과, 통계)은 useShallow나 useMemo와 함께 쓴다.
 */
import type { Todo } from '@/types';
import type { TodoStore } from './useTodoStore';

export const selectTodos = (s: TodoStore) => s.todos;
export const selectCategories = (s: TodoStore) => s.categories;
export const selectFilter = (s: TodoStore) => s.preferences.filter;
export const selectTheme = (s: TodoStore) => s.preferences.theme;
export const selectStorageError = (s: TodoStore) => s.storageError;

export const selectTodoById = (id: string | null) => (s: TodoStore) =>
  id === null ? undefined : s.todos.find((t) => t.id === id);
export const selectCategoryById = (id: string) => (s: TodoStore) =>
  s.categories.find((c) => c.id === id);

// 액션 (참조가 바뀌지 않는다)
export const selectAddTodo = (s: TodoStore) => s.addTodo;
export const selectUpdateTodo = (s: TodoStore) => s.updateTodo;
export const selectToggleTodo = (s: TodoStore) => s.toggleTodo;
export const selectDeleteTodo = (s: TodoStore) => s.deleteTodo;
export const selectRestoreTodo = (s: TodoStore) => s.restoreTodo;
export const selectAddCategory = (s: TodoStore) => s.addCategory;
export const selectDeleteCategory = (s: TodoStore) => s.deleteCategory;
export const selectClearStorageError = (s: TodoStore) => s.clearStorageError;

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

/** 목록 표시 순서: 미완료 → 완료, 각 그룹 안에서는 저장 순서 유지 (F-03) */
export function orderForDisplay(todos: readonly Todo[]): Todo[] {
  return [...todos.filter((t) => !t.completed), ...todos.filter((t) => t.completed)];
}
