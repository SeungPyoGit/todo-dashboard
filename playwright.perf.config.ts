import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

/**
 * 성능 점검 전용 (npm run test:perf). PRD 비기능 요구사항: 첫 화면 1.5초, 1,000개 반응 100ms.
 * 실제 배포물과 같은 프로덕션 빌드로, 다른 테스트와 겹치지 않게 한 번에 하나씩 잰다.
 * 공유 CI 서버는 속도가 들쭉날쭉해 개발 PC에서 돌린다.
 */
export default defineConfig({
  testDir: './tests/perf',
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: 'msedge', use: { ...devices['Desktop Edge'], channel: 'msedge' } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
