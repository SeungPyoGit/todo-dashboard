import type { CSSProperties } from 'react';
import type { ColumnKey } from '@/types';

/**
 * 할 일 목록 컬럼 배치. 넓은 화면(xl, 1280px 이상)에서만 표처럼 칸을 맞추고,
 * 그보다 좁으면 행 안에서 줄바꿈되는 카드 형태로 보인다.
 *
 * 컬럼 순서는 사용자가 바꿀 수 있다. 순서는 목록을 감싼 요소의 CSS 변수
 * (--todo-cols: 칸 너비 목록, --col-<키>: 칸 번호)로만 전달하므로,
 * 순서를 바꿔도 각 행(TodoItem)은 다시 그려지지 않는다 (1,000개에서도 가볍게).
 * HTML 순서(키보드 이동 순서)는 카드 형태에 맞춰 고정이다.
 */
export const ROW_GRID = 'xl:grid xl:grid-cols-[var(--todo-cols)] xl:items-center xl:gap-x-3';

/** 칸 너비 */
const WIDTH: Record<ColumnKey, string> = {
  createdAt: '5.25rem',
  completedAt: '5.25rem',
  title: 'minmax(8rem,2fr)',
  progress: '6.25rem',
  dueDate: '5.75rem',
  priority: '4.75rem',
  category: 'minmax(5rem,7rem)',
  note: 'minmax(5rem,1.5fr)',
};

/** 체크박스(첫 칸)와 삭제·컬럼 설정 버튼(끝 칸) 사이에 사용자 순서대로 컬럼을 놓는다 */
export function columnStyle(order: readonly ColumnKey[]): CSSProperties {
  const style: Record<string, string> = {
    '--todo-cols': ['1.25rem', ...order.map((k) => WIDTH[k]), '2rem'].join(' '),
    '--col-actions': String(order.length + 2),
  };
  order.forEach((k, i) => {
    style[`--col-${k}`] = String(i + 2);
  });
  return style as CSSProperties;
}

// Tailwind가 찾을 수 있도록 클래스 이름을 문자열 그대로 적는다
export const COL = {
  check: 'xl:col-start-1 xl:row-start-1',
  createdAt: 'xl:col-start-[var(--col-createdAt)] xl:row-start-1',
  completedAt: 'xl:col-start-[var(--col-completedAt)] xl:row-start-1',
  title: 'xl:col-start-[var(--col-title)] xl:row-start-1',
  progress: 'xl:col-start-[var(--col-progress)] xl:row-start-1',
  dueDate: 'xl:col-start-[var(--col-dueDate)] xl:row-start-1',
  priority: 'xl:col-start-[var(--col-priority)] xl:row-start-1',
  category: 'xl:col-start-[var(--col-category)] xl:row-start-1',
  note: 'xl:col-start-[var(--col-note)] xl:row-start-1',
  actions: 'xl:col-start-[var(--col-actions)] xl:row-start-1',
} as const satisfies Record<ColumnKey | 'check' | 'actions', string>;
