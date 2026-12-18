import { strings } from '@/lib/strings';
import type { ViewFilter } from '@/store/selectors';

/** 사이드바 '보기' 프리셋 */
export const SIDEBAR_VIEWS: { key: string; label: string; view: ViewFilter }[] = [
  { key: 'today', label: strings.sidebar.views.today, view: { due: 'today' } },
  {
    key: 'upcoming',
    label: strings.sidebar.views.upcoming,
    view: { status: 'active', due: 'upcoming' },
  },
  { key: 'all', label: strings.sidebar.views.all, view: {} },
  { key: 'completed', label: strings.sidebar.views.completed, view: { status: 'completed' } },
];

/** 요약 카드를 누르면 걸리는 조건 (PRD: 카드 클릭 시 해당 조건으로 목록 필터) */
export const CARD_VIEWS = {
  total: { status: 'active' },
  dueToday: { status: 'active', due: 'today' },
  overdue: { due: 'overdue' },
  weekly: { due: 'week' },
} satisfies Record<string, ViewFilter>;
