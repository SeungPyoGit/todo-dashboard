import { expect, test } from '@playwright/test';
import { buildState, seed } from '../e2e/helpers';

/**
 * PRD 비기능 요구사항: 성능. 프로덕션 빌드로, 다른 테스트 없이 한 번에 하나씩 잰다.
 * 실행: npm run test:perf (playwright.perf.config.ts)
 */

test('첫 화면 표시 1.5초 이내 (CPU 4배 감속 = Lighthouse 모바일 조건)', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'To-do 대시보드' })).toBeVisible();
  const fcp = await page.evaluate(
    () => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1,
  );
  test.info().annotations.push({ type: 'FCP(ms)', description: fcp.toFixed(0) });
  console.log(`첫 화면(FCP) ${fcp.toFixed(0)}ms`);
  expect(fcp).toBeGreaterThan(0);
  expect(fcp).toBeLessThan(1500);
});

test('할 일 1,000개에서 입력·완료 반응 100ms 이내', async ({ page }) => {
  const todos = Array.from({ length: 1000 }, (_, i) => ({
    title: `할 일 ${i + 1}`,
    due: (i % 30) - 10,
    priority: (['high', 'medium', 'low'] as const)[i % 3],
    category: ['업무', '집안일', '공부'][i % 3],
    ...(i % 4 === 0 ? { doneDay: -(i % 7) } : {}),
  }));
  const state = buildState(todos, [
    { name: '업무', color: 'blue' },
    { name: '집안일', color: 'orange' },
    { name: '공부', color: 'aqua' },
  ]);
  await seed(page, state);
  await expect(page.locator('[data-slot="todo-open"]')).toHaveCount(1000);

  // 입력 시점부터 다음 화면이 그려진 직후까지(rAF 안의 setTimeout은 paint 뒤 실행)를 5번 재고 중앙값을 쓴다
  const { toggleMs, addMs } = await page.evaluate(async () => {
    const afterPaint = () =>
      new Promise<void>((res) => requestAnimationFrame(() => setTimeout(res, 0)));
    const settle = () => new Promise((res) => setTimeout(res, 200));
    const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? -1;

    const toggles: number[] = [];
    for (let i = 0; i < 5; i++) {
      await settle();
      const box = document.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')[i * 3];
      if (!box) return { toggleMs: -1, addMs: -1 };
      const start = performance.now();
      box.click();
      await afterPaint();
      toggles.push(performance.now() - start);
    }

    const adds: number[] = [];
    const input = document.querySelector<HTMLInputElement>('input[aria-label="새 할 일 제목"]');
    const form = input?.closest('form');
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (!input || !form || !setValue) return { toggleMs: -1, addMs: -1 };
    for (let i = 0; i < 5; i++) {
      setValue.call(input, `성능 측정 ${i}`);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await settle();
      const start = performance.now();
      form.requestSubmit();
      await afterPaint();
      const added = Array.from(document.querySelectorAll('[data-slot="todo-title"]')).some(
        (el) => el.textContent === `성능 측정 ${i}`,
      );
      if (!added) return { toggleMs: -1, addMs: -1 };
      adds.push(performance.now() - start);
    }
    return { toggleMs: median(toggles), addMs: median(adds) };
  });

  test.info().annotations.push({ type: '완료(ms)', description: toggleMs.toFixed(0) });
  test.info().annotations.push({ type: '추가(ms)', description: addMs.toFixed(0) });
  console.log(`1,000개: 완료 ${toggleMs.toFixed(0)}ms, 추가 ${addMs.toFixed(0)}ms`);
  expect(toggleMs).toBeGreaterThan(0);
  expect(toggleMs).toBeLessThan(100);
  expect(addMs).toBeGreaterThan(0);
  expect(addMs).toBeLessThan(100);
});
