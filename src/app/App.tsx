import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { strings } from '@/lib/strings';

/** 빈 레이아웃 (M0). 각 영역은 이후 마일스톤에서 features/* 컴포넌트로 채운다. */
export function App() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center gap-4 border-b px-4 py-3 md:px-6">
        <h1 className="text-lg font-semibold">{strings.appTitle}</h1>
        <div className="text-muted-foreground ml-auto hidden h-9 w-64 items-center gap-2 rounded-md border px-3 text-sm sm:flex">
          <Search className="size-4" aria-hidden />
          <span>{strings.header.searchPlaceholder}</span>
        </div>
        <Button className="ml-auto sm:ml-0">
          <Plus aria-hidden />
          {strings.header.newTodo}
          <kbd className="ml-1 text-xs opacity-70">{strings.header.newTodoShortcut}</kbd>
        </Button>
      </header>

      <div className="flex flex-1">
        <aside
          aria-label={strings.sidebar.label}
          className="bg-sidebar hidden w-56 shrink-0 border-r p-4 md:block"
        >
          <nav className="space-y-6 text-sm">
            <section>
              <h2 className="text-muted-foreground mb-2 text-xs font-medium">
                {strings.sidebar.viewsHeading}
              </h2>
              <ul className="space-y-1">
                {Object.values(strings.sidebar.views).map((label) => (
                  <li key={label} className="rounded-md px-2 py-1.5">
                    {label}
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="text-muted-foreground mb-2 text-xs font-medium">
                {strings.sidebar.categoriesHeading}
              </h2>
            </section>
          </nav>
        </aside>

        <main className="flex-1 space-y-4 p-4 md:p-6">
          <section
            aria-label={strings.summary.heading}
            className="grid grid-cols-2 gap-4 lg:grid-cols-4"
          >
            {[
              strings.summary.total,
              strings.summary.dueToday,
              strings.summary.overdue,
              strings.summary.weeklyCompletion,
            ].map((label) => (
              <div key={label} className="bg-card rounded-lg border p-4">
                <p className="text-muted-foreground text-sm">{label}</p>
                <p className="mt-1 text-2xl font-semibold">–</p>
              </div>
            ))}
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="bg-card h-48 rounded-lg border p-4 lg:col-span-2">
              <h2 className="text-sm font-medium">{strings.charts.weekly}</h2>
            </section>
            <section className="bg-card h-48 rounded-lg border p-4">
              <h2 className="text-sm font-medium">{strings.charts.categoryProgress}</h2>
            </section>
          </div>

          <section aria-label={strings.filters.label} className="h-12 rounded-lg border" />

          <section className="bg-card rounded-lg border p-4">
            <h2 className="text-sm font-medium">{strings.list.heading}</h2>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-muted-foreground">{strings.list.emptyTitle}</p>
              <Button variant="outline">{strings.list.emptyAction}</Button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
