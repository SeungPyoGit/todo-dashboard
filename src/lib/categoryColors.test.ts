import { describe, expect, it } from 'vitest';
import { CATEGORY_COLORS } from '@/types';
import { nextCategoryColor, normalizeCategoryColor } from './categoryColors';

describe('nextCategoryColor', () => {
  it('프리셋 순서대로 아직 안 쓴 첫 색을 고른다', () => {
    expect(nextCategoryColor([])).toBe('blue');
    expect(nextCategoryColor([{ color: 'blue' }])).toBe('orange');
    expect(nextCategoryColor([{ color: 'orange' }])).toBe('blue');
  });

  it('모두 썼으면 첫 색', () => {
    expect(nextCategoryColor(CATEGORY_COLORS.map((color) => ({ color })))).toBe('blue');
  });
});

describe('normalizeCategoryColor', () => {
  it('현재 색은 그대로, 예전 이름은 새 색으로, 모르는 값은 첫 색으로', () => {
    expect(normalizeCategoryColor('violet')).toBe('violet');
    expect(normalizeCategoryColor('amber')).toBe('yellow');
    expect(normalizeCategoryColor('teal')).toBe('aqua');
    expect(normalizeCategoryColor('pink')).toBe('magenta');
    expect(normalizeCategoryColor('black')).toBe('blue');
    expect(normalizeCategoryColor(undefined)).toBe('blue');
  });
});
