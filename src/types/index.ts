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
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface Category {
  id: string;
  name: string; // 1~30자, 중복 불가
  color: CategoryColor; // 프리셋 8색 중 하나
}

export type StatusFilter = 'all' | 'active' | 'completed';
export type SortKey = 'dueDate' | 'priority' | 'createdAt';
/** 마감 조건: 사이드바 보기와 요약 카드 클릭에서 쓴다 */
export type DueFilter = 'any' | 'today' | 'overdue' | 'upcoming' | 'week';

/** 필터·정렬 상태 (F-10). 새로고침 후에도 유지된다. */
export interface FilterState {
  status: StatusFilter;
  categoryId: string | null; // null = 전체 카테고리
  priority: Priority | null; // null = 전체 우선순위
  due: DueFilter;
  sortBy: SortKey;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Preferences {
  theme: ThemePreference;
  filter: FilterState;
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
};
