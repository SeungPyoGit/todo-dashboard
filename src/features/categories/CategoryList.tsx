import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CATEGORY_BG_CLASS } from '@/lib/categoryColors';
import { strings } from '@/lib/strings';
import {
  selectCategories,
  selectDeleteCategory,
  selectFilter,
  selectSetFilter,
} from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

/**
 * 카테고리 목록 (F-07). 이름을 누르면 그 카테고리만 보고, 다시 누르면 해제한다 (F-10).
 * 삭제해도 할 일은 남고 카테고리만 비워진다.
 */
export function CategoryList() {
  const categories = useTodoStore(selectCategories);
  const deleteCategory = useTodoStore(selectDeleteCategory);
  const filter = useTodoStore(selectFilter);
  const setFilter = useTodoStore(selectSetFilter);

  if (categories.length === 0) {
    return <p className="text-muted-foreground px-2 text-xs">{strings.categories.empty}</p>;
  }

  return (
    <ul className="space-y-0.5">
      {categories.map((c) => {
        const selected = filter.categoryId === c.id;
        return (
          <li key={c.id} className="group flex items-center gap-1 rounded-md pr-0.5">
            <button
              type="button"
              aria-pressed={selected}
              title={strings.sidebar.filterByCategory(c.name)}
              onClick={() => setFilter({ categoryId: selected ? null : c.id })}
              className="hover:bg-accent aria-pressed:bg-accent focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left outline-none focus-visible:ring-[3px] aria-pressed:font-medium"
            >
              <span
                className={`size-2.5 shrink-0 rounded-full ${CATEGORY_BG_CLASS[c.color]}`}
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
            </button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => deleteCategory(c.id)}
              aria-label={strings.categories.remove(c.name)}
              className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <X />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
