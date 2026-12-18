/**
 * 할 일 목록 컬럼 배치. 넓은 화면(xl, 1280px 이상)에서만 표처럼 칸을 맞추고,
 * 그보다 좁으면 행 안에서 줄바꿈되는 카드 형태로 보인다.
 * 칸 위치를 col-start로 고정해서, HTML 순서(키보드 이동 순서)는 모바일에 맞춰 둘 수 있다.
 */
export const ROW_GRID =
  'xl:grid xl:grid-cols-[1.25rem_4.75rem_4.75rem_minmax(8rem,2fr)_6.25rem_5.5rem_4.25rem_minmax(4.5rem,7rem)_minmax(5rem,1.5fr)_2rem] xl:items-center xl:gap-x-3';

export const COL = {
  check: 'xl:col-start-1 xl:row-start-1',
  createdAt: 'xl:col-start-2 xl:row-start-1',
  completedAt: 'xl:col-start-3 xl:row-start-1',
  title: 'xl:col-start-4 xl:row-start-1',
  progress: 'xl:col-start-5 xl:row-start-1',
  dueDate: 'xl:col-start-6 xl:row-start-1',
  priority: 'xl:col-start-7 xl:row-start-1',
  category: 'xl:col-start-8 xl:row-start-1',
  note: 'xl:col-start-9 xl:row-start-1',
  actions: 'xl:col-start-10 xl:row-start-1',
} as const;
