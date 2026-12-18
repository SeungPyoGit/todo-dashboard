import { useId, useState, type ReactNode } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { strings } from '@/lib/strings';

interface ChartCardProps {
  title: string;
  subtitle: string;
  className?: string;
  /** 차트 본문 */
  chart: ReactNode;
  /** 같은 데이터를 담은 표 (차트 대체 수단) */
  table: ReactNode;
}

/** 차트 카드: 제목·부제와 '표로 보기' 전환을 공통으로 제공한다. */
export function ChartCard({ title, subtitle, className = '', chart, table }: ChartCardProps) {
  const [asTable, setAsTable] = useState(false);
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={`bg-card flex min-w-0 flex-col rounded-lg border p-4 ${className}`}
    >
      <div className="mb-3 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-sm font-medium">
            {title}
          </h2>
          <p className="text-muted-foreground text-xs">{subtitle}</p>
        </div>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => setAsTable((v) => !v)}
          aria-pressed={asTable}
          className="text-muted-foreground"
        >
          {asTable ? <BarChart3 aria-hidden /> : <Table2 aria-hidden />}
          {asTable ? strings.charts.showChart : strings.charts.showTable}
        </Button>
      </div>
      <div className="min-h-0 flex-1">{asTable ? table : chart}</div>
    </section>
  );
}

/** 차트 대체 표의 공통 스타일 */
export function DataTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="max-h-56 overflow-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-muted-foreground border-b text-xs">
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={`py-1.5 font-medium ${i === 0 ? 'text-left' : 'text-right'}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((row) => (
            <tr key={String(row[0])} className="border-b last:border-0">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="py-1.5 text-left font-normal">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="py-1.5 text-right">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
