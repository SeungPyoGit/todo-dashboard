/** 막대 위에 뜨는 툴팁. 값이 강조되고 이름은 보조로 쓴다 (dataviz: values lead). */
export function ChartTooltip({ value, label }: { value: string; label: string }) {
  return (
    <div
      role="presentation"
      className="bg-popover text-popover-foreground pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 rounded-md border px-2 py-1 text-center whitespace-nowrap shadow-md"
    >
      <div className="text-sm font-semibold">{value}</div>
      <div className="text-muted-foreground text-xs">{label}</div>
    </div>
  );
}
