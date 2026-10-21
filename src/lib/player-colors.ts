import type { PlayerColor } from '@/types/types';

/** 색 고르기에 보여 주는 순서. 방 안에서 색이 겹치지 않으므로 이 개수가 최대 인원이 된다. */
export const PLAYER_COLORS: PlayerColor[] = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
  'orange',
  'pink',
  'sky',
  'teal',
  'lime',
  'brown',
  'gray',
  'black',
  'white',
];

export const PLAYER_COLOR_LABELS: Record<PlayerColor, string> = {
  red: '빨강',
  blue: '파랑',
  green: '초록',
  yellow: '노랑',
  purple: '보라',
  orange: '주황',
  pink: '분홍',
  sky: '하늘',
  teal: '청록',
  lime: '연두',
  brown: '갈색',
  gray: '회색',
  black: '검정',
  white: '흰색',
};
