import { expect, test } from '@playwright/test';

test('다크 모드: 시스템 설정을 따르고, 수동 전환 값이 새로고침 후에도 유지된다 (F-14)', async ({
  page,
}) => {
  const html = page.locator('html');

  // 시스템 설정을 따른다
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(html).toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).not.toHaveClass(/dark/);

  // 수동 전환: 시스템 → 라이트 → 다크
  const toggle = page.getByRole('button', { name: /^테마:/ });
  await toggle.click();
  await toggle.click();
  await expect(html).toHaveClass(/dark/);

  // 저장값이 시스템 설정보다 우선하고, 새로고침 후에도 유지된다
  await page.reload();
  await expect(html).toHaveClass(/dark/);
});
