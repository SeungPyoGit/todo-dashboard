import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { strings } from '@/lib/strings';

/** 단축키 도움말 (F-13, `?`). 처음 열 때 불러온다. */
export function ShortcutHelp({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{strings.shortcuts.heading}</DialogTitle>
          <DialogDescription>{strings.shortcuts.description}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
          {strings.shortcuts.items.map(([key, desc]) => (
            <div key={key} className="contents">
              <dt>
                <kbd className="bg-muted inline-block min-w-8 rounded border px-1.5 py-0.5 text-center font-mono text-xs">
                  {key}
                </kbd>
              </dt>
              <dd>{desc}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
