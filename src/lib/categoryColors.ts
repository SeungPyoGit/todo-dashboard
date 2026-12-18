import { CATEGORY_COLORS, type Category, type CategoryColor } from '@/types';

/**
 * 카테고리 색 → Tailwind 배경 클래스. 실제 색은 index.css의 --cat-* 변수(라이트/다크 각각 검증됨).
 * 클래스 이름은 빌드 시 탐지되도록 문자열 그대로 둔다.
 */
export const CATEGORY_BG_CLASS: Record<CategoryColor, string> = {
  blue: 'bg-cat-blue',
  orange: 'bg-cat-orange',
  aqua: 'bg-cat-aqua',
  yellow: 'bg-cat-yellow',
  magenta: 'bg-cat-magenta',
  green: 'bg-cat-green',
  violet: 'bg-cat-violet',
  red: 'bg-cat-red',
};

/** 아직 쓰지 않은 색 중 프리셋 순서상 첫 번째 (모두 썼으면 첫 색) */
export function nextCategoryColor(categories: readonly Pick<Category, 'color'>[]): CategoryColor {
  const used = new Set(categories.map((c) => c.color));
  return CATEGORY_COLORS.find((c) => !used.has(c)) ?? CATEGORY_COLORS[0];
}

/** M2까지 쓰던 색 이름을 새 팔레트로 옮긴다. 모르는 값은 첫 색으로. */
const LEGACY_COLORS: Record<string, CategoryColor> = {
  amber: 'yellow',
  teal: 'aqua',
  pink: 'magenta',
};

export function normalizeCategoryColor(value: unknown): CategoryColor {
  if (typeof value !== 'string') return CATEGORY_COLORS[0];
  if ((CATEGORY_COLORS as readonly string[]).includes(value)) return value as CategoryColor;
  return LEGACY_COLORS[value] ?? CATEGORY_COLORS[0];
}
