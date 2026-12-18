import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { MORNING, seed } from './helpers';

/** 할 일 목록 컬럼: 머리글 정렬, 끌어서 순서 변경, 날짜 칸 달력 (넓은 화면) */

const headers = (page: Page) =>
  page
    .locator('[data-slot="column-sort"]')
    .evaluateAll((els) => els.map((e) => (e.firstElementChild?.textContent ?? '').trim()));
const titles = (page: Page) =>
  page
    .getByRole('list', { name: '할 일 목록' })
    .locator('[data-slot="todo-title"]')
    .allTextContents();
const sortButton = (page: Page, label: string) =>
  page.locator('[data-slot="column-sort"]', { has: page.locator(`text="${label}"`) });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seed(page, MORNING);
});

test('머리글을 누르면 정렬되고, 다시 누르면 방향이 바뀐다 (새로고침 후 유지)', async ({ page }) => {
  await sortButton(page, '마감일').click();
  // 마감일 빠른 순: 미완료 중 2일 지남이 맨 위
  await expect.poll(async () => (await titles(page))[0]).toBe('분기 예산 검토');
  await expect(page.getByRole('combobox', { name: '정렬', exact: true })).toHaveValue('dueDate');

  await sortButton(page, '마감일').click();
  await expect.poll(async () => (await titles(page))[0]).toBe('TypeScript 강의 3장');

  await page.reload();
  await expect.poll(async () => (await titles(page))[0]).toBe('TypeScript 강의 3장');
});

test('머리글을 끌어서 컬럼 순서를 바꾸면 모든 줄이 따라가고, 새로고침 후에도 유지된다', async ({
  page,
}) => {
  await sortButton(page, '비고').dragTo(sortButton(page, '내용'));
  await expect
    .poll(() => headers(page))
    .toEqual(['등록일', '완료일', '비고', '내용', '진행사항', '마감일', '우선순위', '카테고리']);

  // 진행사항 칸이 머리글과 같은 x에 있다
  const headerX = (await sortButton(page, '진행사항').boundingBox())?.x ?? -1;
  const selectX =
    (await page.locator('[data-slot="todo-progress"]').first().boundingBox())?.x ?? -2;
  expect(Math.abs(headerX - selectX)).toBeLessThan(12);

  await page.reload();
  await expect.poll(() => headers(page)).toContain('비고');
  expect((await headers(page)).indexOf('비고')).toBe(2);

  // 설정 창에서 기본 순서로
  await page.getByRole('button', { name: '컬럼 순서 설정' }).click();
  const dialog = page.getByRole('dialog', { name: '컬럼 순서 설정' });
  expect(await new AxeBuilder({ page }).include('[role="dialog"]').analyze()).toHaveProperty(
    'violations',
    [],
  );
  await dialog.getByRole('button', { name: '기본 순서로' }).click();
  await page.keyboard.press('Escape');
  await expect
    .poll(() => headers(page))
    .toEqual(['등록일', '완료일', '내용', '진행사항', '마감일', '우선순위', '카테고리', '비고']);
});

test('날짜 칸을 누르면 달력이 열리고, 고른 날짜가 저장된다', async ({ page }) => {
  const row = page
    .getByRole('list', { name: '할 일 목록' })
    .getByRole('listitem')
    .filter({ hasText: '분기 예산 검토' });

  // 빈 완료일 칸 → 달력에서 오늘 선택 → 완료 처리
  await row.getByRole('button', { name: '완료일 선택' }).click();
  const picker = page.getByRole('dialog', { name: '"분기 예산 검토" 완료일' });
  await expect(picker).toBeVisible();
  expect(await new AxeBuilder({ page }).include('[role="dialog"]').analyze()).toHaveProperty(
    'violations',
    [],
  );
  await picker.locator('[data-today] button').click();
  await expect(picker).toBeHidden();
  await expect(row.getByRole('checkbox')).toBeChecked();
  await expect(row.getByRole('combobox', { name: '"분기 예산 검토" 진행사항' })).toHaveValue(
    'done',
  );

  // 마감일 칸 → 지우기
  await row.locator('[data-slot="todo-date"]', { has: page.locator('time[data-status]') }).click();
  await page.getByRole('button', { name: '마감일 지우기' }).click();
  await expect(row.locator('time[data-status]')).toHaveCount(0);
});
