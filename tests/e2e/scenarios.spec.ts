import { expect, test, type Page } from '@playwright/test';
import { localDate, MORNING, seed } from './helpers';

/**
 * PRD '대상 사용자와 시나리오' 1~5.
 * 데이터는 helpers.ts의 MORNING (오늘 기준 상대 날짜):
 *   진행 중 5개 — 주간 보고서 제출(오늘·높음·업무), 분기 예산 검토(2일 지남·업무),
 *     세탁소 들르기(1일 지남·집안일), 치과 예약(오늘·낮음·집안일), TypeScript 강의 3장(3일 후·공부)
 *   완료 5개 — 고객 미팅 자료(오늘 완료·업무), 코드 리뷰(2일 전·업무),
 *     스터디 발표 준비(3일 전·공부), 설거지(3일 전·집안일), 독서 30분(5일 전·공부)
 */

const list = (page: Page) => page.getByRole('list', { name: '할 일 목록' });
const titles = (page: Page) => list(page).locator('[data-slot="todo-title"]');
const summary = (page: Page) => page.getByRole('region', { name: '요약' });
const card = (page: Page, label: string) =>
  summary(page).getByRole('button', { name: new RegExp(`^${label}`) });
const cardValue = (page: Page, label: string) => card(page, label).locator('span').nth(1);
const sidebarView = (page: Page, name: string) =>
  page.getByRole('navigation', { name: '보기' }).getByRole('button', { name, exact: true });
const weeklyBars = (page: Page) =>
  page
    .getByRole('region', { name: '최근 7일 완료 추이' })
    .getByRole('list', { name: '최근 7일 완료 추이' })
    .getByRole('listitem');
const categoryRows = (page: Page) =>
  page
    .getByRole('region', { name: '카테고리별 진행률' })
    .getByRole('list', { name: '카테고리별 진행률' })
    .getByRole('listitem');

/** 이번 주(월~일) 마감 할 일의 완료율을 테스트 쪽에서 따로 계산한다 */
function weeklyRate(items: { due?: number; done: boolean }[]): string {
  const now = new Date();
  const mondayOffset = -((now.getDay() + 6) % 7);
  const [start, end] = [localDate(mondayOffset), localDate(mondayOffset + 6)];
  const inWeek = items.filter((t) => {
    if (t.due === undefined) return false;
    const d = localDate(t.due);
    return d >= start && d <= end;
  });
  if (inWeek.length === 0) return '–';
  return `${Math.round((inWeek.filter((t) => t.done).length / inWeek.length) * 100)}%`;
}
const MORNING_DUES = [
  { title: '주간 보고서 제출', due: 0, done: false },
  { title: '분기 예산 검토', due: -2, done: false },
  { title: '세탁소 들르기', due: -1, done: false },
  { title: '치과 예약', due: 0, done: false },
  { title: 'TypeScript 강의 3장', due: 3, done: false },
  { title: '고객 미팅 자료', due: 0, done: true },
  { title: '코드 리뷰', due: -2, done: true },
  { title: '스터디 발표 준비', due: -3, done: true },
];

test('시나리오 1 · 아침 계획: 요약 카드와 오늘 목록만 보고 우선순위를 정한다 (F-05, F-09, F-10)', async ({
  page,
}) => {
  await seed(page, MORNING);

  // 요약 카드: 진행 중 5 · 오늘 마감 2 · 지연 2(경고색은 지연만)
  await expect(cardValue(page, '전체')).toHaveText('5');
  await expect(cardValue(page, '오늘 마감')).toHaveText('2');
  await expect(cardValue(page, '지연')).toHaveText('2');
  await expect(card(page, '지연')).toHaveAttribute('data-warning', 'true');
  await expect(card(page, '오늘 마감')).not.toHaveAttribute('data-warning');

  // 지연 카드 → 지연 항목만, 빨간 'N일 지남' 표기 + 마우스를 올리면 실제 날짜
  await card(page, '지연').click();
  await expect(titles(page)).toHaveText(['분기 예산 검토', '세탁소 들르기']);
  const overdue = list(page).locator('time[data-status="overdue"]');
  await expect(overdue).toHaveText([/2일 지남$/, /1일 지남$/]); // 앞에 화면 낭독용 '마감'
  await expect(overdue.first()).toHaveAttribute('title', /^\d{4}년 \d{1,2}월 \d{1,2}일 \(.\)$/);

  // '오늘 할 일' 보기 + 우선순위순 → 높음이 맨 위, 이미 끝낸 일은 맨 아래
  await sidebarView(page, '오늘 할 일').click();
  await page.getByRole('combobox', { name: '정렬' }).selectOption('priority');
  await expect(titles(page)).toHaveText(['주간 보고서 제출', '치과 예약', '고객 미팅 자료']);
  await expect(list(page).locator('time[data-status="today"]').first()).toHaveText(/오늘$/);
});

test('시나리오 2 · 빠른 입력: N → 제목 → Enter로 1초 안에 추가하고, 마감일·우선순위는 나중에 채운다 (F-01, F-02, F-06, F-13)', async ({
  page,
}) => {
  await seed(page, MORNING);
  const input = page.getByRole('textbox', { name: '새 할 일 제목' });

  await page.locator('body').press('n');
  await expect(input).toBeFocused();
  await page.keyboard.type('발표 자료 검토');
  const start = Date.now();
  await page.keyboard.press('Enter');
  await expect(titles(page).first()).toHaveText('발표 자료 검토');
  expect(Date.now() - start).toBeLessThan(1000);
  await expect(input).toHaveValue(''); // 다음 항목을 바로 칠 수 있다

  // 제목만으로 생성: 마감일 없음, 우선순위 기본 '보통', 진행사항 '대기', 등록일 오늘
  const row = list(page).getByRole('listitem').filter({ hasText: '발표 자료 검토' });
  const due = row.locator('time[data-status]');
  await expect(due).toHaveCount(0);
  await expect(row).not.toContainText(/높음|낮음/);
  await expect(row.getByRole('combobox', { name: '"발표 자료 검토" 진행사항' })).toHaveValue(
    'todo',
  );
  await expect(row).toContainText(/등록일 \d+월 \d+일/);

  // 나중에 상세 패널에서 마감일(오늘)과 우선순위(높음)를 채운다
  await page.getByRole('button', { name: '"발표 자료 검토" 상세 보기' }).click();
  const panel = page.getByRole('dialog', { name: '할 일 상세' });
  await panel.getByRole('button', { name: '마감일 날짜 선택' }).click();
  await page.locator('[data-today] button').click();
  await expect(panel.getByRole('button', { name: /^마감일 \d{4}년/ })).toBeVisible();
  await panel.getByRole('combobox', { name: '우선순위' }).click();
  await page.getByRole('option', { name: '높음' }).click();
  await expect(panel.getByRole('button', { name: /^마감일 \d{4}년/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();

  await expect(due).toHaveText(/오늘$/);
  await expect(row).toContainText('높음');
  await expect(cardValue(page, '오늘 마감')).toHaveText('3');

  // 빈 제목은 저장되지 않고 오류가 보인다
  await input.press('Enter');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(cardValue(page, '전체')).toHaveText('6');
});

test('시나리오 3 · 완료 처리: 체크박스나 Space로 완료하면 완료율과 차트가 바로 갱신된다 (F-03, F-09, F-12, F-13)', async ({
  page,
}) => {
  await seed(page, MORNING);
  const today = weeklyBars(page).last();
  const work = categoryRows(page).filter({ hasText: '업무' });

  await expect(card(page, '주간 완료율')).toContainText(weeklyRate(MORNING_DUES));
  await expect(today).toHaveAccessibleName(/완료 1개$/);
  await expect(work).toHaveAccessibleName('업무: 4개 중 2개 완료 (50%)');

  // 체크박스 클릭
  await page.getByRole('checkbox', { name: '"주간 보고서 제출" 완료' }).click();
  const afterClick = MORNING_DUES.map((t) =>
    t.title === '주간 보고서 제출' ? { ...t, done: true } : t,
  );
  await expect(cardValue(page, '오늘 마감')).toHaveText('1');
  await expect(card(page, '주간 완료율')).toContainText(weeklyRate(afterClick));
  await expect(today).toHaveAccessibleName(/완료 2개$/);
  await expect(work).toHaveAccessibleName('업무: 4개 중 3개 완료 (75%)');
  // 완료 항목은 아래로 내려가고 흐리게(취소선) 보인다
  await expect(titles(page).last()).not.toHaveText('주간 보고서 제출');
  await expect(
    list(page).locator('[data-completed]').filter({ hasText: '주간 보고서 제출' }),
  ).toHaveCount(1);

  // 키보드: 행에 포커스 → Space
  await page.getByRole('button', { name: '"치과 예약" 상세 보기' }).focus();
  await page.keyboard.press('Space');
  const afterSpace = afterClick.map((t) => (t.title === '치과 예약' ? { ...t, done: true } : t));
  await expect(page.getByRole('checkbox', { name: '"치과 예약" 완료' })).toBeChecked();
  await expect(cardValue(page, '오늘 마감')).toHaveText('0');
  await expect(card(page, '주간 완료율')).toContainText(weeklyRate(afterSpace));
  await expect(today).toHaveAccessibleName(/완료 3개$/);

  // 완료 해제하면 되돌아간다
  await page.getByRole('checkbox', { name: '"치과 예약" 완료' }).click();
  await expect(cardValue(page, '오늘 마감')).toHaveText('1');
  await expect(today).toHaveAccessibleName(/완료 2개$/);
});

test('시나리오 4 · 정리: 카테고리·우선순위·상태로 거르고 검색, 새로고침 후에도 필터가 남는다 (F-08, F-10, F-11)', async ({
  page,
}) => {
  await seed(page, MORNING);
  const filters = page.getByRole('region', { name: '필터와 정렬' });

  await filters.getByRole('button', { name: '진행' }).click();
  await filters.getByRole('combobox', { name: '카테고리 필터' }).selectOption({ label: '업무' });
  await expect(titles(page)).toHaveText(['주간 보고서 제출', '분기 예산 검토']);
  await expect(filters).toContainText('10개 중 2개');

  await filters.getByRole('combobox', { name: '우선순위 필터' }).selectOption({ label: '높음' });
  await expect(titles(page)).toHaveText(['주간 보고서 제출']);
  await filters
    .getByRole('combobox', { name: '우선순위 필터' })
    .selectOption({ label: '모든 우선순위' });

  // / → 검색: 대소문자 무시, 메모까지
  await page.locator('body').press('/');
  await page.getByRole('searchbox', { name: '할 일 검색' }).fill('예산');
  await expect(titles(page)).toHaveText(['분기 예산 검토']);

  // 새로고침: 필터는 남고(검색어는 비워짐) 같은 항목이 보인다
  await page.reload();
  await expect(filters.getByRole('button', { name: '진행' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(filters.getByRole('combobox', { name: '카테고리 필터' })).toHaveValue('cat-0');
  await expect(page.getByRole('searchbox', { name: '할 일 검색' })).toHaveValue('');
  await expect(titles(page)).toHaveText(['주간 보고서 제출', '분기 예산 검토']);

  // 초기화하면 전체가 돌아온다
  await filters.getByRole('button', { name: '필터 초기화' }).click();
  await expect(titles(page)).toHaveCount(10);
});

test('시나리오 5 · 주간 회고: 최근 7일 완료 추이와 카테고리별 진행률을 본다 (F-12)', async ({
  page,
}) => {
  await seed(page, MORNING);

  // 6일 전 → 오늘 순서로 일별 완료 수
  const expected = [0, 1, 0, 2, 1, 0, 1];
  const bars = weeklyBars(page);
  await expect(bars).toHaveCount(7);
  for (const [i, n] of expected.entries()) {
    await expect(bars.nth(i)).toHaveAccessibleName(new RegExp(`완료 ${n}개$`));
  }
  await expect(bars.last()).toContainText('오늘');

  // 막대에 포커스하면 값 툴팁
  await bars.nth(3).focus();
  await expect(bars.nth(3)).toContainText('2개');

  // 카테고리별 완료율 (카테고리 순서대로)
  await expect(categoryRows(page)).toHaveText([/업무\s*50%/, /집안일\s*33%/, /공부\s*67%/]);

  // 같은 데이터를 표로도 볼 수 있다
  const weekly = page.getByRole('region', { name: '최근 7일 완료 추이' });
  await weekly.getByRole('button', { name: '표로 보기' }).click();
  await expect(weekly.getByRole('row')).toHaveCount(8); // 머리글 + 7일
  const progress = page.getByRole('region', { name: '카테고리별 진행률' });
  await progress.getByRole('button', { name: '표로 보기' }).click();
  await expect(progress.getByRole('table')).toContainText('공부2 / 367%');
});
