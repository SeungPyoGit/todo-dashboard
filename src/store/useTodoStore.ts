/**
 * 앱 상태의 단일 변경 지점 (CLAUDE.md: 상태는 이 파일에서만 변경).
 * persist 미들웨어로 localStorage의 'todo-dashboard:v1' 키에 저장한다.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { normalizeCategoryColor } from '@/lib/categoryColors';
import { isValidLocalDate, localDateToIso } from '@/lib/date';
import { withProgress } from '@/lib/progress';
import { createSafeStorage, STORAGE_KEY } from '@/lib/storage';
import { strings } from '@/lib/strings';
import { getDateBounds, isWithinBounds } from '@/lib/todoDates';
import {
  CATEGORY_COLORS,
  COLUMN_KEYS,
  DEFAULT_FILTER,
  DEFAULT_SORT_DIR,
  LIMITS,
  normalizeColumns,
  type AppState,
  type Category,
  type CategoryColor,
  type ColumnKey,
  type FilterState,
  type SortDir,
  type SortKey,
  type Priority,
  type Progress,
  type ThemePreference,
  type Todo,
} from '@/types';

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/** 사용자가 수정할 수 있는 필드. 값을 undefined로 주면 해당 필드를 비운다. */
export type TodoPatch = Partial<
  Pick<Todo, 'title' | 'note' | 'dueDate' | 'priority' | 'categoryId'>
>;
export type CategoryPatch = Partial<Pick<Category, 'name' | 'color'>>;

/** 삭제 후 실행 취소(F-04)에 쓰는 정보 */
export interface DeletedTodo {
  todo: Todo;
  index: number;
}

export type PersistedState = Omit<AppState, 'version'>;

export interface TodoStoreState extends PersistedState {
  /** 저장 실패 메시지. 저장되지 않으며 UI가 사용자에게 알린다. */
  storageError: string | null;
  /** 검색어 (F-11). 입력 후 디바운스된 값이며 저장하지 않는다. */
  searchQuery: string;
}

export interface TodoStoreActions {
  addTodo: (title: string, fields?: Omit<TodoPatch, 'title'>) => Result<Todo>;
  updateTodo: (id: string, patch: TodoPatch) => Result<Todo>;
  toggleTodo: (id: string) => void;
  /** 진행사항 3단계 변경 (대기·진행 중·완료) */
  setProgress: (id: string, progress: Progress) => void;
  /**
   * 등록일·완료일을 달력으로 고친다 (로컬 'YYYY-MM-DD'). 시각은 원래 값을 유지한다.
   * 완료하지 않은 할 일에 완료일을 고르면 그 날짜로 완료 처리한다.
   */
  setTodoDate: (id: string, field: 'createdAt' | 'completedAt', date: string) => Result<Todo>;
  deleteTodo: (id: string) => DeletedTodo | null;
  restoreTodo: (deleted: DeletedTodo) => void;
  addCategory: (name: string, color: CategoryColor) => Result<Category>;
  updateCategory: (id: string, patch: CategoryPatch) => Result<Category>;
  deleteCategory: (id: string) => void;
  setTheme: (theme: ThemePreference) => void;
  setFilter: (patch: Partial<FilterState>) => void;
  resetFilter: () => void;
  /** 보기 프리셋 적용: 정렬은 유지하고 나머지 조건은 기본값 위에 덮어쓴다 */
  applyView: (view: Partial<Omit<FilterState, 'sortBy' | 'sortDir'>>) => void;
  /**
   * 정렬 기준 변경. 방향을 주지 않으면: 같은 기준이면 방향을 뒤집고(머리글을 다시 누름),
   * 다른 기준이면 그 기준의 기본 방향으로 시작한다.
   */
  setSort: (sortBy: SortKey, sortDir?: SortDir) => void;
  /** 컬럼을 to 위치(0부터)로 옮긴다 */
  moveColumn: (key: ColumnKey, to: number) => void;
  resetColumns: () => void;
  setSearchQuery: (query: string) => void;
  clearStorageError: () => void;
}

export type TodoStore = TodoStoreState & TodoStoreActions;

export const SCHEMA_VERSION: AppState['version'] = 1;

export function createInitialState(): TodoStoreState {
  return {
    todos: [],
    categories: [],
    preferences: { theme: 'system', filter: { ...DEFAULT_FILTER }, columns: [...COLUMN_KEYS] },
    storageError: null,
    searchQuery: '',
  };
}

/** 저장된 데이터를 현재 스키마로 바꾼다. 알 수 없는 버전은 빈 상태로 시작한다. */
export function migrate(persisted: unknown, version: number): PersistedState {
  if (version === SCHEMA_VERSION && persisted && typeof persisted === 'object') {
    return persisted as PersistedState;
  }
  const { todos, categories, preferences } = createInitialState();
  return { todos, categories, preferences };
}

// ---------- 검증 ----------

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

function validateTodoFields(patch: TodoPatch, categories: readonly Category[]): string | null {
  if ('title' in patch) {
    const title = patch.title?.trim() ?? '';
    if (title.length === 0) return strings.errors.titleRequired;
    if (title.length > LIMITS.titleMax) return strings.errors.titleTooLong;
  }
  if (patch.note !== undefined && patch.note.length > LIMITS.noteMax) {
    return strings.errors.noteTooLong;
  }
  if (patch.dueDate !== undefined && !isValidLocalDate(patch.dueDate)) {
    return strings.errors.invalidDate;
  }
  if (patch.categoryId !== undefined && !categories.some((c) => c.id === patch.categoryId)) {
    return strings.errors.categoryNotFound;
  }
  return null;
}

function validateCategory(
  name: string,
  color: CategoryColor,
  categories: readonly Category[],
  selfId?: string,
): string | null {
  if (name.length === 0) return strings.errors.categoryNameRequired;
  if (name.length > LIMITS.categoryNameMax) return strings.errors.categoryNameTooLong;
  const lower = name.toLocaleLowerCase('ko-KR');
  if (categories.some((c) => c.id !== selfId && c.name.toLocaleLowerCase('ko-KR') === lower)) {
    return strings.errors.categoryNameDuplicate;
  }
  if (!CATEGORY_COLORS.includes(color)) return strings.errors.invalidColor;
  return null;
}

/** patch를 적용하고, undefined로 지정된 선택 필드는 지운다 */
function applyPatch(todo: Todo, patch: TodoPatch, now: string): Todo {
  const next: Todo = { ...todo, ...patch, updatedAt: now };
  if (patch.title !== undefined) next.title = patch.title.trim();
  if ('note' in patch && patch.note === undefined) delete next.note;
  if ('dueDate' in patch && patch.dueDate === undefined) delete next.dueDate;
  if ('categoryId' in patch && patch.categoryId === undefined) delete next.categoryId;
  return next;
}

const nowIso = () => new Date().toISOString();

/**
 * 저장된 필터를 현재 형식으로. 정렬 방향(sortDir)이 없던 예전 데이터는
 * 그 정렬 기준의 기본 방향을 써서 예전과 같은 순서를 유지한다.
 */
function mergeFilter(current: FilterState, saved: Partial<FilterState> | undefined): FilterState {
  const merged = { ...current, ...saved };
  if (!(merged.sortBy in DEFAULT_SORT_DIR)) merged.sortBy = DEFAULT_FILTER.sortBy;
  if (!saved?.sortDir) merged.sortDir = DEFAULT_SORT_DIR[merged.sortBy];
  return merged;
}

// ---------- 스토어 ----------

export const useTodoStore = create<TodoStore>()(
  persist(
    (set, get) => ({
      ...createInitialState(),

      addTodo: (title, fields = {}) => {
        const patch: TodoPatch = { ...fields, title };
        const error = validateTodoFields(patch, get().categories);
        if (error) return fail(error);
        const now = nowIso();
        const base: Todo = {
          id: crypto.randomUUID(),
          title: '',
          priority: 'medium' satisfies Priority,
          completed: false,
          createdAt: now,
          updatedAt: now,
        };
        const todo = applyPatch(base, patch, now);
        set((s) => ({ todos: [todo, ...s.todos] }));
        return { ok: true, value: todo };
      },

      updateTodo: (id, patch) => {
        const { todos, categories } = get();
        const current = todos.find((t) => t.id === id);
        if (!current) return fail(strings.errors.todoNotFound);
        const error = validateTodoFields(patch, categories);
        if (error) return fail(error);
        const updated = applyPatch(current, patch, nowIso());
        set((s) => ({ todos: s.todos.map((t) => (t.id === id ? updated : t)) }));
        return { ok: true, value: updated };
      },

      // 완료를 풀면 시작 기록(startedAt) 여부에 따라 '진행 중' 또는 '대기'로 돌아간다
      toggleTodo: (id) => {
        const now = nowIso();
        set((s) => ({
          todos: s.todos.map((t) => {
            if (t.id !== id) return t;
            if (t.completed) {
              const { completedAt: _removed, ...rest } = t;
              return { ...rest, completed: false, updatedAt: now };
            }
            return { ...t, completed: true, completedAt: now, updatedAt: now };
          }),
        }));
      },

      setProgress: (id, progress) => {
        const now = nowIso();
        set((s) => ({
          todos: s.todos.map((t) => (t.id === id ? withProgress(t, progress, now) : t)),
        }));
      },

      setTodoDate: (id, field, date) => {
        const current = get().todos.find((t) => t.id === id);
        if (!current) return fail(strings.errors.todoNotFound);
        if (!isValidLocalDate(date)) return fail(strings.errors.invalidDate);
        if (!isWithinBounds(date, getDateBounds(current, field))) {
          return fail(strings.errors.dateOutOfRange);
        }
        const now = nowIso();
        const updated: Todo =
          field === 'createdAt'
            ? { ...current, createdAt: localDateToIso(date, current.createdAt), updatedAt: now }
            : {
                ...withProgress(current, 'done', now),
                completedAt: localDateToIso(date, current.completedAt ?? now),
                updatedAt: now,
              };
        set((s) => ({ todos: s.todos.map((t) => (t.id === id ? updated : t)) }));
        return { ok: true, value: updated };
      },

      deleteTodo: (id) => {
        const { todos } = get();
        const index = todos.findIndex((t) => t.id === id);
        const todo = todos[index];
        if (!todo) return null;
        set({ todos: todos.filter((t) => t.id !== id) });
        return { todo, index };
      },

      restoreTodo: ({ todo, index }) => {
        const { todos, categories } = get();
        if (todos.some((t) => t.id === todo.id)) return;
        let restored = todo;
        if (todo.categoryId && !categories.some((c) => c.id === todo.categoryId)) {
          const { categoryId: _removed, ...rest } = todo;
          restored = rest;
        }
        const at = Math.min(Math.max(index, 0), todos.length);
        set({ todos: [...todos.slice(0, at), restored, ...todos.slice(at)] });
      },

      addCategory: (rawName, color) => {
        const { categories } = get();
        if (categories.length >= LIMITS.categoryMax) return fail(strings.errors.categoryLimit);
        const name = rawName.trim();
        const error = validateCategory(name, color, categories);
        if (error) return fail(error);
        const category: Category = { id: crypto.randomUUID(), name, color };
        set({ categories: [...categories, category] });
        return { ok: true, value: category };
      },

      updateCategory: (id, patch) => {
        const { categories } = get();
        const current = categories.find((c) => c.id === id);
        if (!current) return fail(strings.errors.categoryNotFound);
        const next: Category = {
          ...current,
          name: patch.name?.trim() ?? current.name,
          color: patch.color ?? current.color,
        };
        const error = validateCategory(next.name, next.color, categories, id);
        if (error) return fail(error);
        set({ categories: categories.map((c) => (c.id === id ? next : c)) });
        return { ok: true, value: next };
      },

      // 카테고리를 지우면 할 일은 남기고 categoryId만 비운다 (PRD 데이터 모델)
      deleteCategory: (id) => {
        const now = nowIso();
        set((s) => ({
          categories: s.categories.filter((c) => c.id !== id),
          todos: s.todos.map((t) => {
            if (t.categoryId !== id) return t;
            const { categoryId: _removed, ...rest } = t;
            return { ...rest, updatedAt: now };
          }),
          preferences:
            s.preferences.filter.categoryId === id
              ? { ...s.preferences, filter: { ...s.preferences.filter, categoryId: null } }
              : s.preferences,
        }));
      },

      setTheme: (theme) => set((s) => ({ preferences: { ...s.preferences, theme } })),

      setFilter: (patch) =>
        set((s) => ({
          preferences: { ...s.preferences, filter: { ...s.preferences.filter, ...patch } },
        })),

      // 필터 초기화는 검색어도 비운다
      resetFilter: () =>
        set((s) => ({
          preferences: { ...s.preferences, filter: { ...DEFAULT_FILTER } },
          searchQuery: '',
        })),

      applyView: (view) =>
        set((s) => ({
          preferences: {
            ...s.preferences,
            filter: {
              ...DEFAULT_FILTER,
              ...view,
              sortBy: s.preferences.filter.sortBy,
              sortDir: s.preferences.filter.sortDir,
            },
          },
        })),

      setSort: (sortBy, sortDir) =>
        set((s) => {
          const f = s.preferences.filter;
          const dir =
            sortDir ??
            (f.sortBy === sortBy
              ? f.sortDir === 'asc'
                ? 'desc'
                : 'asc'
              : DEFAULT_SORT_DIR[sortBy]);
          return { preferences: { ...s.preferences, filter: { ...f, sortBy, sortDir: dir } } };
        }),

      moveColumn: (key, to) =>
        set((s) => {
          const rest = s.preferences.columns.filter((k) => k !== key);
          const at = Math.min(Math.max(to, 0), rest.length);
          const columns = [...rest.slice(0, at), key, ...rest.slice(at)];
          return { preferences: { ...s.preferences, columns } };
        }),

      resetColumns: () =>
        set((s) => ({ preferences: { ...s.preferences, columns: [...COLUMN_KEYS] } })),

      setSearchQuery: (query) => set({ searchQuery: query }),

      clearStorageError: () => set({ storageError: null }),
    }),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() =>
        createSafeStorage(() => {
          // 같은 오류를 다시 set하면 persist가 또 저장을 시도하므로 한 번만 기록한다
          if (useTodoStore.getState().storageError === null) {
            useTodoStore.setState({ storageError: strings.errors.storageFailed });
          }
        }),
      ),
      partialize: ({ todos, categories, preferences }): PersistedState => ({
        todos,
        categories,
        preferences,
      }),
      migrate,
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<PersistedState>;
        return {
          ...current,
          ...saved,
          // M2까지의 색 이름(amber·teal·pink)을 새 팔레트로 옮긴다
          categories: (saved.categories ?? current.categories).map((c) => ({
            ...c,
            color: normalizeCategoryColor(c.color),
          })),
          preferences: {
            ...current.preferences,
            ...saved.preferences,
            filter: mergeFilter(current.preferences.filter, saved.preferences?.filter),
            columns: normalizeColumns(saved.preferences?.columns),
          },
        };
      },
    },
  ),
);
