import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { buildState, MORNING, seed } from './helpers';

/**
 * PRD 비기능 요구사항 점검: 접근성(axe), 개인정보(외부 전송 없음).
 * 성능은 다른 테스트와 동시에 돌면 값이 흔들려 tests/perf에서 따로 잰다 (npm run test:perf).
 */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  // 실패하면 어떤 규칙·요소인지 바로 보이도록 요약해서 비교한다
  return result.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
  }));
}

test.describe('접근성: axe WCAG 2.1 AA 오류 0건', () => {
  // axe 분석은 페이지 전체를 훑어 느리다. 다른 테스트와 동시에 돌 때도 넉넉하게.
  test.describe.configure({ timeout: 60_000 });

  for (const theme of ['light', 'dark'] as const) {
    test(`대시보드 (${theme})`, async ({ page }) => {
      await seed(page, {
        ...MORNING,
        state: { ...MORNING.state, preferences: { ...MORNING.state.preferences, theme } },
      });
      await expect(page.getByRole('list', { name: '할 일 목록' })).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });
  }

  test('상세 패널', async ({ page }) => {
    await seed(page, MORNING);
    await page.getByRole('button', { name: '"분기 예산 검토" 상세 보기' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });

  test('단축키 도움말', async ({ page }) => {
    await seed(page, MORNING);
    await page.locator('body').press('?');
    await expect(page.getByRole('dialog', { name: '키보드 단축키' })).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });

  test('빈 상태', async ({ page }) => {
    await seed(page, buildState([]));
    await expect(page.getByRole('button', { name: '첫 할 일 추가' })).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });

  test('모바일 메뉴', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await seed(page, MORNING);
    await page.getByRole('button', { name: '메뉴 열기' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });
});

test('개인정보: 앱 밖으로 나가는 요청이 없다', async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.origin !== new URL(baseURL ?? '').origin && !url.protocol.startsWith('data')) {
      external.push(req.url());
    }
  });
  await seed(page, MORNING);
  // 주요 동작을 한 번씩 거친다
  await page.locator('body').press('n');
  await page.keyboard.type('네트워크 점검');
  await page.keyboard.press('Enter');
  await page.getByRole('checkbox', { name: '"네트워크 점검" 완료' }).click();
  await page.getByRole('button', { name: '"분기 예산 검토" 상세 보기' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('searchbox', { name: '할 일 검색' }).fill('보고서');
  await page.waitForTimeout(300);
  expect(external).toEqual([]);
});
