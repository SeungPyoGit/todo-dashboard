import { expect, test } from '@playwright/test';

test('단축키로 추가하고, 필터·검색한 뒤 새로고침해도 필터가 남는다 (F-10, F-11, F-13, 시나리오 2·4)', async ({
  page,
}) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: '새 할 일 제목' });
  const list = page.getByRole('list', { name: '할 일 목록' });
  const filters = page.getByRole('region', { name: '필터와 정렬' });

  // N → 제목 → Enter
  await page.locator('body').press('n');
  await expect(input).toBeFocused();
  for (const title of ['장보기', '주간 보고서', 'Weekly Review']) {
    await input.fill(title);
    await input.press('Enter');
  }
  await expect(list.getByRole('listitem')).toHaveCount(3);

  // ↓로 목록에 들어가 Space로 완료
  await input.blur();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('button', { name: '"Weekly Review" 상세 보기' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('checkbox', { name: '"Weekly Review" 완료' })).toBeChecked();

  // 진행 중만
  await filters.getByRole('button', { name: '진행' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(2);

  // / → 검색 (대소문자 무시, 디바운스)
  await page.locator('body').press('/');
  await page.getByRole('searchbox', { name: '할 일 검색' }).fill('보고');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText('주간 보고서');

  // 새로고침: 필터는 남고 검색어는 비워진다
  await page.reload();
  await expect(filters.getByRole('button', { name: '진행' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(list.getByRole('listitem')).toHaveCount(2);
});

test('다크 모드 수동 전환 값이 새로고침 후에도 유지된다 (F-14)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/dark/);

  const toggle = page.getByRole('button', { name: /^테마:/ });
  await toggle.click(); // 시스템 → 라이트
  await toggle.click(); // 라이트 → 다크
  await expect(html).toHaveClass(/dark/);

  await page.reload();
  await expect(html).toHaveClass(/dark/);
});

test('모바일에서 메뉴 버튼으로 사이드바를 열어 카테고리를 만든다 (반응형)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  const menu = page.getByRole('dialog');
  await menu.getByRole('textbox', { name: '새 카테고리 이름' }).fill('운동');
  await menu.getByRole('button', { name: '카테고리 추가' }).click();
  await expect(menu.getByRole('button', { name: '운동', exact: true })).toBeVisible();
});
