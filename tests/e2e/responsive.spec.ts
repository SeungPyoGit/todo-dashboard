import { expect, test, type Locator, type Page } from '@playwright/test';
import { MORNING, seed } from './helpers';

/**
 * PRD 반응형: 360px(모바일)~1440px 이상, 768px 미만에서는 사이드바를 접는다.
 * 모바일은 요약 카드 2×2, 차트는 세로로 쌓는다. 뷰포트별 스크린샷을 남긴다.
 */

const box = async (l: Locator) => {
  const b = await l.boundingBox();
  if (!b) throw new Error('보이지 않는 요소');
  return b;
};

async function layout(page: Page) {
  const cards = page.getByRole('region', { name: '요약' }).getByRole('button');
  const weekly = page.getByRole('region', { name: '최근 7일 완료 추이' });
  const progress = page.getByRole('region', { name: '카테고리별 진행률' });
  const c = await Promise.all([0, 1, 2, 3].map((i) => box(cards.nth(i))));
  const rows = new Set(c.map((b) => Math.round(b.y))).size; // 카드가 몇 줄인지
  const [w, p] = [await box(weekly), await box(progress)];
  return { cardRows: rows, chartsStacked: p.y >= w.y + w.height - 1, weekly: w, progress: p };
}

async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, '가로 스크롤이 생기면 안 된다').toBeLessThanOrEqual(0);
}

// 레이아웃은 브라우저 엔진마다 다를 수 있어 모든 브라우저에서 돌린다
test.describe('반응형', () => {
  test('360px: 사이드바는 메뉴로 접히고, 카드 2×2, 차트 세로, 상세 패널 전체 화면', async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await seed(page, MORNING);
    await noHorizontalScroll(page);

    await expect(page.getByRole('complementary', { name: '사이드바' })).toBeHidden();
    await expect(page.getByRole('button', { name: '메뉴 열기' })).toBeVisible();
    const l = await layout(page);
    expect(l.cardRows).toBe(2);
    expect(l.chartsStacked).toBe(true);
    // 할 일 목록은 머리글 없이 카드 형태: 진행사항이 제목 아래 줄에 온다
    await expect(page.getByText('진행사항', { exact: true })).toBeHidden();
    const firstRow = page.getByRole('list', { name: '할 일 목록' }).getByRole('listitem').first();
    const title = await box(firstRow.locator('[data-slot="todo-title"]'));
    const select = await box(firstRow.locator('[data-slot="todo-progress"]'));
    expect(select.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
    await page.screenshot({ path: info.outputPath('360-dashboard.png'), fullPage: true });

    // 메뉴로 사이드바를 열어 보기를 바꾸고 카테고리를 만든다
    await page.getByRole('button', { name: '메뉴 열기' }).click();
    const menu = page.getByRole('dialog');
    await expect(menu.getByRole('navigation', { name: '보기' })).toBeVisible();
    await menu.getByRole('textbox', { name: '새 카테고리 이름' }).fill('운동');
    await menu.getByRole('button', { name: '카테고리 추가' }).click();
    await expect(menu.getByRole('button', { name: '운동', exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath('360-menu.png') });
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    // 상세 패널은 화면 전체 폭
    await page.getByRole('button', { name: '"분기 예산 검토" 상세 보기' }).click();
    const panel = page.getByRole('dialog', { name: '할 일 상세' });
    await expect(panel).toBeVisible();
    expect(Math.round((await box(panel)).width)).toBe(360);
    await page.screenshot({ path: info.outputPath('360-detail.png') });
  });

  test('768px: 사이드바가 보이고, 카드 2×2, 차트 세로', async ({ page }, info) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await seed(page, MORNING);
    await noHorizontalScroll(page);

    await expect(page.getByRole('complementary', { name: '사이드바' })).toBeVisible();
    await expect(page.getByRole('button', { name: '메뉴 열기' })).toBeHidden();
    const l = await layout(page);
    expect(l.cardRows).toBe(2);
    expect(l.chartsStacked).toBe(true);
    await page.screenshot({ path: info.outputPath('768-dashboard.png'), fullPage: true });
  });

  test('1440px: 사이드바, 카드 4개 한 줄, 차트 2:1 나란히, 상세 패널 400px', async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seed(page, MORNING);
    await noHorizontalScroll(page);

    await expect(page.getByRole('complementary', { name: '사이드바' })).toBeVisible();
    const l = await layout(page);
    expect(l.cardRows).toBe(1);
    expect(l.chartsStacked).toBe(false);
    expect(Math.round(l.weekly.y)).toBe(Math.round(l.progress.y));
    expect(l.weekly.width / l.progress.width).toBeGreaterThan(1.8); // 2:1 배치

    // 할 일 목록: 컬럼 머리글이 보이고, 모든 줄의 진행사항 칸이 머리글 칸과 같은 x에서 시작한다
    const header = page.locator('[data-column="progress"]');
    await expect(header).toBeVisible();
    const headerX = Math.round((await box(header)).x);
    const selects = page.locator('[data-slot="todo-progress"]');
    for (let i = 0; i < (await selects.count()); i++) {
      expect(Math.round((await box(selects.nth(i))).x)).toBe(headerX);
    }
    await page.screenshot({ path: info.outputPath('1440-dashboard.png'), fullPage: true });

    await page.getByRole('button', { name: '"분기 예산 검토" 상세 보기' }).click();
    const panel = page.getByRole('dialog', { name: '할 일 상세' });
    await expect(panel).toBeVisible();
    expect(Math.round((await box(panel)).width)).toBe(400);
    await page.screenshot({ path: info.outputPath('1440-detail.png') });
  });
});
