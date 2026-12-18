import { ko } from 'react-day-picker/locale/ko';
import type { Matcher, Modifiers } from 'react-day-picker';
import { Calendar } from '@/components/ui/calendar';
import { parseLocalDate, toLocalDateString } from '@/lib/date';
import { strings } from '@/lib/strings';

/**
 * 날짜 버튼의 읽히는 이름. 보이는 글자('29')가 이름에 낱말로 들어가야 해서(WCAG 2.5.3)
 * 기본 한국어 표기('29일') 대신 '2026년 11월 29, 일요일'처럼 숫자를 떼어 쓴다.
 */
function labelDayButton(date: Date, modifiers: Modifiers): string {
  const label = strings.date.dayButton(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    strings.date.weekdays[date.getDay()] ?? '',
  );
  return [modifiers.today && strings.date.today, label, modifiers.selected && strings.date.selected]
    .filter(Boolean)
    .join(', ');
}

/**
 * 할 일 날짜용 달력 (상세 패널과 목록의 날짜 칸이 함께 쓴다).
 * min·max 밖의 날짜는 고를 수 없게 흐리게 표시한다. 이 파일은 처음 쓸 때 불러온다(메인 번들 제외).
 */
export function TodoCalendar({
  value,
  min,
  max,
  onSelect,
}: {
  value: string | undefined;
  min?: string;
  max?: string;
  onSelect: (date: string) => void;
}) {
  const disabled: Matcher[] = [];
  if (min) disabled.push({ before: parseLocalDate(min) });
  if (max) disabled.push({ after: parseLocalDate(max) });
  const selected = value ? parseLocalDate(value) : undefined;

  return (
    <Calendar
      mode="single"
      locale={ko}
      selected={selected}
      defaultMonth={selected ?? (max ? parseLocalDate(max) : undefined)}
      disabled={disabled}
      labels={{ labelDayButton }}
      // 같은 날을 다시 누르면 react-day-picker는 선택 해제(undefined)를 준다: 값은 그대로 둔다
      onSelect={(date) => date && onSelect(toLocalDateString(date))}
      autoFocus
    />
  );
}
