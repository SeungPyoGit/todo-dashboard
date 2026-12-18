import { useId, useState, type FormEvent, type Ref } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { strings } from '@/lib/strings';
import { selectAddTodo } from '@/store/selectors';
import { useTodoStore } from '@/store/useTodoStore';

interface TodoFormProps {
  ref?: Ref<HTMLInputElement>;
}

/** 빠른 입력창 (F-01): 제목만 쓰고 Enter로 추가한다. */
export function TodoForm({ ref }: TodoFormProps) {
  const addTodo = useTodoStore(selectAddTodo);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = addTodo(title);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setTitle('');
    setError(null);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-1.5">
      <div className="flex gap-2">
        <Input
          ref={ref}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError(null);
          }}
          aria-label={strings.todo.quickAddLabel}
          placeholder={strings.todo.quickAddPlaceholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
        />
        <Button type="submit" variant="outline">
          <Plus aria-hidden />
          {strings.todo.quickAddSubmit}
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </form>
  );
}
