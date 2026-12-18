import { expect, test } from '@playwright/test';

test('할 일을 추가·완료·삭제하고, 새로고침 후에도 유지된다 (F-01, F-03, F-04, F-08)', async ({
  page,
}) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: '새 할 일 제목' });
  const list = page.getByRole('list', { name: '할 일 목록' });

  await input.fill('장보기');
  await input.press('Enter');
  await input.fill('보고서 쓰기');
  await input.press('Enter');
  await expect(list.getByRole('listitem')).toHaveCount(2);

  await page.getByRole('checkbox', { name: '"장보기" 완료' }).click();
  await expect(page.getByRole('checkbox', { name: '"장보기" 완료' })).toBeChecked();

  await page.reload();
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('checkbox', { name: '"장보기" 완료' })).toBeChecked();
  // 완료 항목은 아래로
  await expect(list.getByRole('listitem').last()).toContainText('장보기');

  await page.getByRole('button', { name: '"보고서 쓰기" 삭제' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: '실행 취소' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(2);
});
