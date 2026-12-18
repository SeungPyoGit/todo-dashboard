/**
 * 컴포넌트는 스토어를 직접 읽지 않고 이 셀렉터로 필요한 값만 구독한다.
 * 배열을 새로 만드는 파생 값(필터 결과, 통계)은 useShallow나 useMemo와 함께 쓴다.
 */
import type { TodoStore } from './useTodoStore';

export const selectTodos = (s: TodoStore) => s.todos;
export const selectCategories = (s: TodoStore) => s.categories;
export const selectFilter = (s: TodoStore) => s.preferences.filter;
export const selectTheme = (s: TodoStore) => s.preferences.theme;
export const selectStorageError = (s: TodoStore) => s.storageError;

export const selectTodoById = (id: string) => (s: TodoStore) => s.todos.find((t) => t.id === id);
export const selectCategoryById = (id: string) => (s: TodoStore) =>
  s.categories.find((c) => c.id === id);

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
