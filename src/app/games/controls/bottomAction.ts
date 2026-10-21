/** 하단 행동 버튼 줄의 위치. 높이가 낮으면 우측 하단으로 옮긴다. */
export const BOTTOM_ACTION_POSITION =
  'absolute bottom-safe-4 left-1/2 -translate-x-1/2 roomy:bottom-safe-6 short:right-safe-4 short:left-auto short:translate-x-0';

/** 여러 버튼을 담는 줄. 높이가 낮으면 세로로 두고 주요 행동(마지막 버튼)을 위에 둔다. */
export const BOTTOM_ACTION_ROW = `${BOTTOM_ACTION_POSITION} flex gap-3 roomy:gap-4 short:flex-col-reverse`;

/** 작은 화면에서는 sm 크기로 시작해 너비·높이가 모두 넉넉하면(roomy) md 크기로 키운다. */
export const BOTTOM_ACTION_BUTTON =
  'w-28 roomy:min-h-11 roomy:w-40 roomy:px-5 roomy:text-lead';

export const BOTTOM_ACTION_ICON = 'size-4 roomy:size-5';
