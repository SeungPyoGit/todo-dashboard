/**
 * 날짜 판정 순수 함수. 모든 계산은 로컬 날짜('YYYY-MM-DD') 기준이다.
 * 'YYYY-MM-DD' 문자열은 사전순 비교가 곧 날짜순 비교다.
 */
import { strings } from '@/lib/strings';
import type { Todo } from '@/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Date → 로컬 날짜 문자열 'YYYY-MM-DD' */
export function toLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 'YYYY-MM-DD' → 그 날 로컬 자정의 Date */
export function parseLocalDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y ?? NaN, (m ?? NaN) - 1, d ?? NaN);
}

/** 'YYYY-MM-DD' 형식이면서 실제 존재하는 날짜인지 */
export function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toLocalDateString(parseLocalDate(value)) === value;
}

export function todayString(now: Date = new Date()): string {
  return toLocalDateString(now);
}

/** 날짜 문자열에 n일을 더한다 (DST 영향 없이 달력 기준) */
export function addDays(value: string, days: number): string {
  const date = parseLocalDate(value);
  date.setDate(date.getDate() + days);
  return toLocalDateString(date);
}

/** b - a 의 일수 차이 (달력 기준) */
export function diffInDays(a: string, b: string): number {
  const ms = Date.UTC(...ymd(b)) - Date.UTC(...ymd(a));
  return Math.round(ms / 86_400_000);
}

function ymd(value: string): [number, number, number] {
  const d = parseLocalDate(value);
  return [d.getFullYear(), d.getMonth(), d.getDate()];
}

/** ISO 시각(예: completedAt) → 그 시각의 로컬 날짜 */
export function isoToLocalDate(iso: string): string {
  return toLocalDateString(new Date(iso));
}

/**
 * 로컬 날짜 → ISO 시각. 날짜만 바꾸고 시각은 keepTimeOf(ISO)의 로컬 시각을 그대로 쓴다.
 * keepTimeOf가 없으면 정오로 둔다(시간대가 바뀌어도 날짜가 밀리지 않도록).
 */
export function localDateToIso(value: string, keepTimeOf?: string): string {
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const t = keepTimeOf ? new Date(keepTimeOf) : null;
  return new Date(
    y,
    m - 1,
    d,
    t ? t.getHours() : 12,
    t ? t.getMinutes() : 0,
    t ? t.getSeconds() : 0,
    t ? t.getMilliseconds() : 0,
  ).toISOString();
}

/** 이번 주(월요일 시작) 월요일과 일요일 */
export function weekRange(now: Date = new Date()): { start: string; end: string } {
  const today = todayString(now);
  const day = now.getDay(); // 0=일 ... 6=토
  const start = addDays(today, -((day + 6) % 7));
  return { start, end: addDays(start, 6) };
}

/** 오늘을 마지막으로 하는 최근 n일 (오래된 날짜 → 오늘 순) */
export function lastNDays(n: number, now: Date = new Date()): string[] {
  const today = todayString(now);
  return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
}

export function isInRange(value: string, start: string, end: string): boolean {
  return value >= start && value <= end;
}

/** 지연: 미완료이고 마감일이 오늘보다 이전 (PRD 정의) */
export function isOverdue(
  todo: Pick<Todo, 'completed' | 'dueDate'>,
  now: Date = new Date(),
): boolean {
  return !todo.completed && !!todo.dueDate && todo.dueDate < todayString(now);
}

export type DueStatus = 'overdue' | 'today' | 'upcoming' | 'none';

/** 마감 상태: 색·아이콘 표시용 (F-05). 완료한 할 일은 'upcoming'/'none'만 가진다. */
export function getDueStatus(
  todo: Pick<Todo, 'completed' | 'dueDate'>,
  now: Date = new Date(),
): DueStatus {
  if (!todo.dueDate) return 'none';
  if (todo.completed) return 'upcoming';
  if (isOverdue(todo, now)) return 'overdue';
  if (isDueToday(todo, now)) return 'today';
  return 'upcoming';
}

/** 요일 짧은 이름 ('금') */
export function formatWeekday(value: string): string {
  return strings.date.weekdays[parseLocalDate(value).getDay()] ?? '';
}

/** '2026년 12월 18일 (금)' — 마우스를 올렸을 때 보이는 실제 날짜 */
export function formatFullDate(value: string): string {
  const d = parseLocalDate(value);
  return strings.date.full(d.getFullYear(), d.getMonth() + 1, d.getDate(), formatWeekday(value));
}

/** '12월 25일' */
export function formatMonthDay(value: string): string {
  const d = parseLocalDate(value);
  return strings.date.monthDay(d.getMonth() + 1, d.getDate());
}

/** 목록 칸용 짧은 날짜: 올해면 '12월 25일', 아니면 '25. 12. 25.' */
export function formatShortDate(value: string, now: Date = new Date()): string {
  const d = parseLocalDate(value);
  return d.getFullYear() === now.getFullYear()
    ? formatMonthDay(value)
    : strings.date.short(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export interface RelativeLabels {
  today: string;
  tomorrow: string;
  inDays: (n: number) => string;
  overdue: (n: number) => string;
}

/**
 * 상대 날짜 표기: '오늘', '내일', 'N일 후'(7일 미만), 'N일 지남', 그 밖에는 'M월 D일'.
 * 문구는 strings.ts에서 받는다.
 */
export function formatRelativeDate(
  value: string,
  labels: RelativeLabels,
  now: Date = new Date(),
): string {
  const diff = diffInDays(todayString(now), value);
  if (diff === 0) return labels.today;
  if (diff === 1) return labels.tomorrow;
  if (diff < 0) return labels.overdue(-diff);
  if (diff < 7) return labels.inDays(diff);
  return formatMonthDay(value);
}

/** 오늘 마감 (완료 여부와 무관하게 마감일이 오늘) */
export function isDueToday(todo: Pick<Todo, 'dueDate'>, now: Date = new Date()): boolean {
  return todo.dueDate === todayString(now);
}
