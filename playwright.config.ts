import { defineConfig, devices } from '@playwright/test';

const PORT = 5173;

/**
 * PRD 비기능 요구사항: Chrome, Edge, Safari, Firefox.
 * 사내 PC에서는 Playwright가 내려받은 브라우저(Chromium·Firefox·WebKit) 실행이
 * 정책으로 막혀(spawn EPERM) 기본은 설치된 Edge·Chrome만 돌린다.
 * Firefox·WebKit(Safari 엔진)은 GitHub Actions(.github/workflows/ci.yml)에서 돌고,
 * 제한 없는 PC에서는 `E2E_ALL_BROWSERS=1 npm run test:e2e`로 함께 돌린다.
 * 성능 점검은 playwright.perf.config.ts (npm run test:perf).
 */
const allBrowsers = !!process.env.CI || !!process.env.E2E_ALL_BROWSERS;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  // 사내 PC는 동시 실행이 많으면 개발 서버 응답이 느려져 시간 초과가 난다
  workers: process.env.CI ? undefined : 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // CI에서는 실패 원인을 내려받아 볼 수 있게 HTML 보고서도 만든다
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'msedge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    ...(allBrowsers
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
