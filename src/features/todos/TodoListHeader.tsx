import { strings } from '@/lib/strings';
import { COL, ROW_GRID } from './columns';

const cols = strings.list.columns;

/**
 * 컬럼 머리글 (넓은 화면에서만 보인다). 낭독기는 각 칸에 붙은 이름표를 읽으므로 머리글은 숨긴다.
 */
export function TodoListHeader() {
  return (
    <div
      aria-hidden
      className={`text-muted-foreground hidden border-b px-2 pb-2 text-xs font-medium ${ROW_GRID}`}
    >
      <span className={COL.createdAt}>{cols.createdAt}</span>
      <span className={COL.completedAt}>{cols.completedAt}</span>
      <span className={COL.title}>{cols.title}</span>
      <span className={COL.progress}>{cols.progress}</span>
      <span className={COL.dueDate}>{cols.dueDate}</span>
      <span className={COL.priority}>{cols.priority}</span>
      <span className={COL.category}>{cols.category}</span>
      <span className={COL.note}>{cols.note}</span>
    </div>
  );
}
