import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { strings } from '@/lib/strings';
import { SidebarContent } from './SidebarContent';

/** 768px 미만에서 메뉴 버튼으로 여는 사이드바 (PRD 반응형). 처음 열 때 불러온다. */
export function MobileSidebar({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 overflow-y-auto">
        <SheetHeader className="pb-0">
          <SheetTitle>{strings.appTitle}</SheetTitle>
          <SheetDescription className="sr-only">{strings.sidebar.label}</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-4">
          <SidebarContent idPrefix="mobile" />
        </div>
      </SheetContent>
    </Sheet>
  );
}
