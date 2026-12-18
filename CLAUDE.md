# Todo Dashboard

요구사항은 docs/PRD.md를 따른다. 기능 ID(F-01 등)를 커밋 메시지에 적는다.

## 명령어

- npm run dev / npm run build
- npm run test (Vitest), npm run test:e2e (Playwright)
- npm run lint, npm run typecheck
- npm run format (Prettier)

## 규칙

- TypeScript strict, any 금지
- 상태는 src/store/useTodoStore.ts 한 곳에서만 변경
- 날짜 계산은 src/lib/date.ts 함수만 사용 (로컬 날짜 기준)
- UI 문구는 한국어, src/lib/strings.ts에 모음
- 새 로직에는 테스트를 함께 작성하고, 작업 끝에 lint·typecheck·test를 모두 통과시킨다
- 새 라이브러리 추가 전에 먼저 묻는다

## 환경 메모

- TypeScript는 6.0.x로 고정: typescript-eslint가 아직 TS 7을 지원하지 않는다 (peer: <6.1)
- shadcn/ui는 Radix 기반(`components.json`), 컴포넌트 추가는 `npx shadcn@latest add <name>`
