import { useCallback } from 'react';
import { toast } from 'sonner';
import { strings } from '@/lib/strings';
import { selectDeleteTodo, selectRestoreTodo } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

export const UNDO_DURATION_MS = 5000;

/** 삭제 후 5초간 '실행 취소' 토스트를 띄운다 (F-04). */
export function useDeleteWithUndo() {
  const deleteTodo = useTodoStore(selectDeleteTodo);
  const restoreTodo = useTodoStore(selectRestoreTodo);

  return useCallback(
    (id: string) => {
      const deleted = deleteTodo(id);
      if (!deleted) return;
      toast(strings.todo.deleted, {
        description: deleted.todo.title,
        duration: UNDO_DURATION_MS,
        action: {
          label: strings.todo.undo,
          onClick: () => restoreTodo(deleted),
        },
      });
    },
    [deleteTodo, restoreTodo],
  );
}
