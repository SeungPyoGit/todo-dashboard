/** PRD '데이터 모델' 기준 타입 */

export type Priority = 'high' | 'medium' | 'low';

export interface Todo {
  id: string; // crypto.randomUUID()
  title: string; // 1~200자
  note?: string; // 최대 2,000자
  dueDate?: string; // 'YYYY-MM-DD' (로컬 날짜)
  priority: Priority; // 기본 'medium'
  categoryId?: string;
  completed: boolean;
  completedAt?: string; // ISO 8601, 완료 시각
  startedAt?: string; // ISO 8601, '진행 중'으로 바꾼 시각 (진행사항 3단계의 근거)
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

/**
 * 진행사항 3단계. 따로 저장하지 않고 completed·startedAt에서 계산한다(lib/progress.ts):
 * 완료면 'done', 시작했으면 'doing', 아니면 'todo'. 그래서 기존 데이터도 변환 없이 그대로 읽힌다.
 */
export type Progress = 'todo' | 'doing' | 'done';
export const PROGRESS_STEPS: readonly Progress[] = ['todo', 'doing', 'done'];

export interface Category {
  id: string;
  name: string; // 1~30자, 중복 불가
  color: CategoryColor; // 프리셋 8색 중 하나
}

export type StatusFilter = 'all' | 'active' | 'completed';

/** 할 일 목록 컬럼. 이 순서가 기본 배치다 (사용자가 바꾼 순서는 preferences.columns에 저장) */
export const COLUMN_KEYS = [
  'createdAt',
  'completedAt',
  'title',
  'progress',
  'dueDate',
  'priority',
  'category',
  'note',
] as const;
export type ColumnKey = (typeof COLUMN_KEYS)[number];

/** 모든 컬럼으로 정렬할 수 있다 */
export type SortKey = ColumnKey;
export type SortDir = 'asc' | 'desc';
/**
 * 정렬 기준을 처음 고를 때의 방향. 등록일·완료일은 최신 먼저, 나머지는 오름차순.
 * 오름차순: 날짜는 빠른 날부터, 글자는 가나다순, 진행사항은 대기→완료, 우선순위는 높음→낮음.
 */
export const DEFAULT_SORT_DIR: Record<SortKey, SortDir> = {
  createdAt: 'desc',
  completedAt: 'desc',
  title: 'asc',
  progress: 'asc',
  dueDate: 'asc',
  priority: 'asc',
  category: 'asc',
  note: 'asc',
};
/** 마감 조건: 사이드바 보기와 요약 카드 클릭에서 쓴다 */
export type DueFilter = 'any' | 'today' | 'overdue' | 'upcoming' | 'week';

/** 필터·정렬 상태 (F-10). 새로고침 후에도 유지된다. */
export interface FilterState {
  status: StatusFilter;
  categoryId: string | null; // null = 전체 카테고리
  priority: Priority | null; // null = 전체 우선순위
  due: DueFilter;
  sortBy: SortKey;
  sortDir: SortDir;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Preferences {
  theme: ThemePreference;
  filter: FilterState;
  /** 목록 컬럼 순서 (넓은 화면의 표 배치) */
  columns: ColumnKey[];
}

export interface AppState {
  version: 1; // 스키마 마이그레이션용
  todos: Todo[];
  categories: Category[];
  preferences: Preferences;
}

/**
 * 카테고리 프리셋 8색. 순서가 색각 이상 대비 안전장치다:
 * 이 순서로 인접한 두 색이 색각 이상 시뮬레이션에서도 구분되도록 검증했다 (dataviz 검증기).
 * 새 카테고리는 이 순서대로 비어 있는 색을 기본값으로 받는다.
 */
export const CATEGORY_COLORS = [
  'blue',
  'orange',
  'aqua',
  'yellow',
  'magenta',
  'green',
  'violet',
  'red',
] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export const LIMITS = {
  titleMax: 200,
  noteMax: 2000,
  categoryNameMax: 30,
  categoryMax: 20,
} as const;

export const DEFAULT_FILTER: FilterState = {
  status: 'all',
  categoryId: null,
  priority: null,
  due: 'any',
  // 빠른 입력으로 추가한 항목(마감일 없음)이 바로 보이도록 최신순이 기본
  sortBy: 'createdAt',
  sortDir: 'desc',
};

/** 저장된 컬럼 순서를 검증한다: 모르는 값·중복은 버리고, 빠진 컬럼은 뒤에 붙인다 */
export function normalizeColumns(saved: unknown): ColumnKey[] {
  const known = new Set<string>(COLUMN_KEYS);
  const kept = Array.isArray(saved)
    ? saved.filter((k, i): k is ColumnKey => known.has(k) && saved.indexOf(k) === i)
    : [];
  return [...kept, ...COLUMN_KEYS.filter((k) => !kept.includes(k))];
}
