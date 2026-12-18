import { CategoryEditor } from '@/features/categories/CategoryEditor';
import { CategoryList } from '@/features/categories/CategoryList';
import { SIDEBAR_VIEWS } from '@/features/filters/views';
import { strings } from '@/lib/strings';
import { isViewActive, selectApplyView, selectFilter } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

/** 사이드바 내용: 보기 프리셋(F-10)과 카테고리(F-07). 데스크톱 aside와 모바일 메뉴가 함께 쓴다. */
export function SidebarContent({ idPrefix }: { idPrefix: string }) {
  const filter = useTodoStore(selectFilter);
  const applyView = useTodoStore(selectApplyView);
  const headingId = `${idPrefix}-categories-heading`;

  return (
    <div className="space-y-6 text-sm">
      <nav aria-label={strings.sidebar.viewsHeading}>
        <h2 className="text-muted-foreground mb-2 text-xs font-medium">
          {strings.sidebar.viewsHeading}
        </h2>
        <ul className="space-y-0.5">
          {SIDEBAR_VIEWS.map(({ key, label, view }) => {
            const current = isViewActive(filter, view);
            return (
              <li key={key}>
                <button
                  type="button"
                  aria-current={current ? 'true' : undefined}
                  onClick={() => applyView(view)}
                  className="hover:bg-accent aria-[current]:bg-accent focus-visible:ring-ring/50 w-full rounded-md px-2 py-1.5 text-left outline-none focus-visible:ring-[3px] aria-[current]:font-medium"
                >
                  {label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <section aria-labelledby={headingId} className="space-y-3">
        <h2 id={headingId} className="text-muted-foreground text-xs font-medium">
          {strings.sidebar.categoriesHeading}
        </h2>
        <CategoryList />
        <CategoryEditor />
      </section>
    </div>
  );
}
