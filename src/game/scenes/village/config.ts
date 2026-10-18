import type { CloakColor } from '@/components/PlayerAvatar';
import Phaser from 'phaser';
import type { Rect } from './layout';

/** 좌석 번호별 망토 색. */
export const SEAT_CLOAKS: CloakColor[] = [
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

/** 공터(흙바닥) 중심과 캐릭터가 놓이는 타원 반지름 (월드 좌표). */
export const CLEARING = { x: 830, y: 500 };
export const CHARACTER_RING = { rx: 440, ry: 165 };

export const CHARACTER_SCALE = 0.5;
export const STUMP_SCALE = 0.5;
/** 그루터기 이미지에서 바닥(원점)부터 윗면 중앙까지의 거리 (원본 px). */
export const STUMP_TOP_OFFSET = 70;

/** 캐릭터 이미지의 불투명 영역 (원본 px 36~141, 11~159 / 원점 82, 156). */
export const CHARACTER_BOUNDS: Rect = {
  left: -46 * CHARACTER_SCALE,
  right: 59 * CHARACTER_SCALE,
  top: -145 * CHARACTER_SCALE,
  bottom: 3 * CHARACTER_SCALE,
};
/** 그루터기 이미지의 불투명 영역 (원본 px 23~190, 30~144 / 원점 107, 140). */
export const STUMP_BOUNDS: Rect = {
  left: -84 * STUMP_SCALE,
  right: 83 * STUMP_SCALE,
  top: -110 * STUMP_SCALE,
  bottom: 4 * STUMP_SCALE,
};
/** 그루터기 클릭 영역 = 불투명 영역 (원본 텍스처 px). */
export const STUMP_HIT_AREA = new Phaser.Geom.Rectangle(23, 30, 167, 114);
/** 선택된 그루터기 바닥에 깔리는 불빛 타원 (월드 px). */
export const SELECTION_RING = { width: 116, height: 36 };
/** 대기 중 캐릭터가 위아래로 들썩이는 움직임. 좌석마다 위상을 어긋나게 한다. */
export const IDLE_BOB = { amplitude: 2, periodMs: 2000, seatPhase: 0.9 };
/**
 * 밤 연출. 낮 배경 위에 달빛 막을 덮고, 가로등(배경 이미지 속 위치)에 빛을 더한다.
 * 빛은 반투명 타원을 겹쳐 그린 가산 합성으로 방사형 그라데이션을 흉내 낸다.
 */
export const NIGHT = {
  shadeAlpha: 0.62,
  fadeMs: 900,
  lantern: { x: 591, y: 72, width: 220, height: 220, alpha: 0.07 },
  glowSteps: 8,
};
/** 캐릭터와 그루터기(이름표 포함) 사이 최소 간격. */
export const SEAT_GAP = 10;
/** 그루터기 윗부분과 이름표 사이 간격. */
export const NAME_PLATE_GAP = 4;
export const NAME_PLATE_SHADOW = 3;
