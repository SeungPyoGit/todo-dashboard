import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { strings } from '@/lib/strings';
import { selectColumns, selectMoveColumn, selectResetColumns } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

const cols = strings.list.columns;

/**
 * 컬럼 순서 설정 (키보드·화면 낭독기용. 마우스로는 머리글을 끌어서 옮길 수도 있다).
 * 처음 열 때 불러온다.
 */
export function ColumnSettings({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const columns = useTodoStore(selectColumns);
  const moveColumn = useTodoStore(selectMoveColumn);
  const resetColumns = useTodoStore(selectResetColumns);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{strings.list.columnSettings}</DialogTitle>
          <DialogDescription>{strings.list.columnSettingsHint}</DialogDescription>
        </DialogHeader>
        <ol className="divide-y rounded-md border text-sm">
          {columns.map((key, i) => (
            <li key={key} className="flex items-center gap-2 px-3 py-1.5">
              <span className="text-muted-foreground w-5 text-xs tabular-nums">{i + 1}</span>
              <span className="flex-1">{cols[key]}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={i === 0}
                onClick={() => moveColumn(key, i - 1)}
                aria-label={strings.list.moveLeft(cols[key])}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={i === columns.length - 1}
                onClick={() => moveColumn(key, i + 1)}
                aria-label={strings.list.moveRight(cols[key])}
              >
                <ChevronRight />
              </Button>
            </li>
          ))}
        </ol>
        <DialogFooter showCloseButton>
          <Button variant="outline" onClick={resetColumns}>
            {strings.list.resetColumns}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
