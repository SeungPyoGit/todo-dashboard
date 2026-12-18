import { useId, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CATEGORY_BG_CLASS, nextCategoryColor } from '@/lib/categoryColors';
import { strings } from '@/lib/strings';
import { selectAddCategory, selectCategories } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';
import { CATEGORY_COLORS, type CategoryColor } from '@/types';

/** 카테고리 만들기 (F-07): 이름과 프리셋 8색 중 하나. 기본 색은 아직 안 쓴 첫 색. */
export function CategoryEditor() {
  const addCategory = useTodoStore(selectAddCategory);
  const categories = useTodoStore(selectCategories);
  const [name, setName] = useState('');
  const [chosenColor, setColor] = useState<CategoryColor | null>(null);
  const color = chosenColor ?? nextCategoryColor(categories);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const groupName = useId();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = addCategory(name, color);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setName('');
    setColor(null);
    setError(null);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2">
      <div className="flex gap-1.5">
        <Input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          aria-label={strings.categories.nameLabel}
          placeholder={strings.categories.namePlaceholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-8 text-sm"
        />
        <Button type="submit" size="icon-sm" variant="outline" aria-label={strings.categories.add}>
          <Plus />
        </Button>
      </div>
      <fieldset className="flex flex-wrap gap-1.5 px-0.5">
        <legend className="sr-only">{strings.categories.colorLabel}</legend>
        {CATEGORY_COLORS.map((c) => (
          <label key={c} className="cursor-pointer" title={strings.categories.colors[c]}>
            <input
              type="radio"
              name={groupName}
              value={c}
              checked={color === c}
              onChange={() => setColor(c)}
              className="peer sr-only"
            />
            <span
              className={`peer-focus-visible:ring-ring/50 block size-4 rounded-full ring-offset-2 ring-offset-sidebar peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:ring-[3px] ${CATEGORY_BG_CLASS[c]}`}
            />
            <span className="sr-only">{strings.categories.colors[c]}</span>
          </label>
        ))}
      </fieldset>
      {error && (
        <p id={errorId} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </form>
  );
}
