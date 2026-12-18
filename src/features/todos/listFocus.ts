/** 목록 행의 '열기' 버튼 (키보드 이동 대상, F-13) */
export const ROW_BUTTON = '[data-slot="todo-open"]';
export const TODO_LIST_ID = 'todo-list';

/** 목록 행의 열기 버튼 사이에서 포커스를 옮긴다. 범위를 넘으면 처음·끝에 멈춘다. 대상이 없으면 false */
export function focusRow(list: HTMLElement | null, index: number): boolean {
  const buttons = list?.querySelectorAll<HTMLElement>(ROW_BUTTON);
  if (!buttons || buttons.length === 0) return false;
  const target = buttons[Math.max(0, Math.min(index, buttons.length - 1))];
  target?.focus();
  return !!target;
}
