import { expect, test } from '@playwright/test';

test('빈 레이아웃이 뜬다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'To-do 대시보드' })).toBeVisible();
  await expect(page.getByRole('button', { name: /새 할 일/ })).toBeVisible();
});
