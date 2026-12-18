/** UI 문구 모음 (추후 번역 대비, PRD 비기능 요구사항: 국제화) */
export const strings = {
  appTitle: 'To-do 대시보드',
  header: {
    searchPlaceholder: '검색 (/)',
    newTodo: '새 할 일',
    newTodoShortcut: 'N',
  },
  sidebar: {
    label: '사이드바',
    viewsHeading: '보기',
    views: {
      today: '오늘 할 일',
      upcoming: '예정',
      all: '전체',
      completed: '완료',
    },
    categoriesHeading: '카테고리',
    addCategory: '카테고리 추가',
  },
  summary: {
    heading: '요약',
    total: '전체',
    dueToday: '오늘 마감',
    overdue: '지연',
    weeklyCompletion: '주간 완료율',
  },
  charts: {
    weekly: '최근 7일 완료 추이',
    categoryProgress: '카테고리별 진행률',
  },
  filters: {
    label: '필터와 정렬',
  },
  list: {
    heading: '할 일 목록',
    emptyTitle: '아직 할 일이 없어요',
    emptyAction: '첫 할 일 추가',
  },
  errors: {
    titleRequired: '제목을 입력해 주세요.',
    titleTooLong: '제목은 200자 이하로 입력해 주세요.',
    noteTooLong: '메모는 2,000자 이하로 입력해 주세요.',
    invalidDate: '올바른 날짜가 아닙니다.',
    todoNotFound: '할 일을 찾을 수 없습니다.',
    categoryNotFound: '카테고리를 찾을 수 없습니다.',
    categoryNameRequired: '카테고리 이름을 입력해 주세요.',
    categoryNameTooLong: '카테고리 이름은 30자 이하로 입력해 주세요.',
    categoryNameDuplicate: '같은 이름의 카테고리가 이미 있습니다.',
    categoryLimit: '카테고리는 최대 20개까지 만들 수 있습니다.',
    invalidColor: '선택할 수 없는 색입니다.',
    storageFailed: '브라우저에 저장하지 못했습니다. 저장 공간을 확인해 주세요.',
  },
} as const;
