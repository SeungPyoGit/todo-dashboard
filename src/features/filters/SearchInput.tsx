import { useEffect, useState, type Ref } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { strings } from '@/lib/strings';
import { selectSearchQuery, selectSetSearchQuery } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

export const SEARCH_DEBOUNCE_MS = 200;

/** 실시간 검색 (F-11): 입력 후 200ms 디바운스, Esc로 지우고 빠져나간다 */
export function SearchInput({ ref }: { ref?: Ref<HTMLInputElement> }) {
  const storeQuery = useTodoStore(selectSearchQuery);
  const setSearchQuery = useTodoStore(selectSetSearchQuery);
  const [value, setValue] = useState(storeQuery);
  const [lastStoreQuery, setLastStoreQuery] = useState(storeQuery);

  // 밖에서(필터 초기화 등) 검색어가 바뀌면 입력값도 맞춘다 (렌더 중 상태 조정 패턴)
  if (storeQuery !== lastStoreQuery) {
    setLastStoreQuery(storeQuery);
    if (storeQuery !== value) setValue(storeQuery);
  }

  useEffect(() => {
    if (value === storeQuery) return;
    const timer = setTimeout(() => setSearchQuery(value), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, storeQuery, setSearchQuery]);

  const clear = () => {
    setValue('');
    setSearchQuery('');
  };

  return (
    <div className="relative w-full sm:w-64">
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
        aria-hidden
      />
      <Input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            clear();
            e.currentTarget.blur();
          }
        }}
        aria-label={strings.search.label}
        placeholder={strings.search.placeholder}
        autoComplete="off"
        className="pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={clear}
          aria-label={strings.search.clear}
          className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-0.5"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
