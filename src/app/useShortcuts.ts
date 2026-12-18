import { useEffect, useRef } from 'react';
import { TODO_LIST_ID } from '@/features/todos/listFocus';

export interface ShortcutHandlers {
  newTodo: () => void;
  search: () => void;
  help: () => void;
  /** 목록 밖에서 ↑↓를 누르면 목록 첫 항목으로 들어간다 */
  enterList: () => void;
}

/** 글자를 입력하는 곳이면 단축키를 쓰지 않는다 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type;
    return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
  }
  return false;
}

/**
 * 전역 단축키 (F-13): N 새 할 일, / 검색, ? 도움말, ↑↓ 목록 진입.
 * 목록 안의 ↑↓·Space·Del은 TodoList가 처리한다.
 * 한글 자판에서도 동작하도록 글자(key) 대신 물리 키(code)도 본다.
 */
export function useShortcuts(handlers: ShortcutHandlers) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (isTypingTarget(e.target)) return;
      // 열린 대화상자(상세 패널·도움말) 안에서는 쓰지 않는다
      if (e.target instanceof Element && e.target.closest('[role="dialog"]')) return;
      const h = ref.current;

      if (e.key === '?' || (e.code === 'Slash' && e.shiftKey)) {
        e.preventDefault();
        h.help();
      } else if (e.key === '/' || e.code === 'Slash') {
        e.preventDefault();
        h.search();
      } else if ((e.key === 'n' || e.key === 'N' || e.code === 'KeyN') && !e.shiftKey) {
        e.preventDefault();
        h.newTodo();
      } else if (
        (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
        !(e.target instanceof Element && e.target.closest(`#${TODO_LIST_ID}`))
      ) {
        // 목록 밖(본문 등)에 포커스가 있을 때만
        if (e.target === document.body || e.target === document.documentElement) {
          e.preventDefault();
          h.enterList();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
