import type { CategoryColor } from '@/types';

/** 카테고리 프리셋 색 → Tailwind 클래스 (클래스 이름은 빌드 시 탐지되도록 문자열 그대로 둔다) */
export const CATEGORY_DOT_CLASS: Record<CategoryColor, string> = {
  red: 'bg-red-500',
  orange: 'bg-orange-500',
  amber: 'bg-amber-400',
  green: 'bg-green-500',
  teal: 'bg-teal-500',
  blue: 'bg-blue-500',
  violet: 'bg-violet-500',
  pink: 'bg-pink-500',
};
