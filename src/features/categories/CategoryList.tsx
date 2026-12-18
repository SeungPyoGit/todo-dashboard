import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CATEGORY_DOT_CLASS } from '@/lib/categoryColors';
import { strings } from '@/lib/strings';
import { selectCategories, selectDeleteCategory } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

/** 카테고리 목록 (F-07). 삭제해도 할 일은 남고 카테고리만 비워진다. */
export function CategoryList() {
  const categories = useTodoStore(selectCategories);
  const deleteCategory = useTodoStore(selectDeleteCategory);

  if (categories.length === 0) {
    return <p className="text-muted-foreground px-2 text-xs">{strings.categories.empty}</p>;
  }

  return (
    <ul className="space-y-0.5">
      {categories.map((c) => (
        <li key={c.id} className="group flex items-center gap-2 rounded-md py-0.5 pr-0.5 pl-2">
          <span
            className={`size-2.5 shrink-0 rounded-full ${CATEGORY_DOT_CLASS[c.color]}`}
            aria-hidden
          />
          <span className="min-w-0 flex-1 truncate">{c.name}</span>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => deleteCategory(c.id)}
            aria-label={strings.categories.remove(c.name)}
            className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <X />
          </Button>
        </li>
      ))}
    </ul>
  );
}
