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
];

/** 공터(흙바닥) 중심과 캐릭터가 놓이는 타원 반지름 (월드 좌표). */
export const CLEARING = { x: 830, y: 500 };
export const CHARACTER_RING = { rx: 380, ry: 165 };

export const CHARACTER_SCALE = 0.16;
export const STUMP_SCALE = 0.075;
/** 그루터기 이미지에서 바닥(원점)부터 윗면 중앙까지의 거리 (원본 px). */
export const STUMP_TOP_OFFSET = 465;

/** 캐릭터 이미지의 불투명 영역 (원본 px 120~434, 43~491 / 원점 256, 486). */
export const CHARACTER_BOUNDS: Rect = {
  left: -136 * CHARACTER_SCALE,
  right: 178 * CHARACTER_SCALE,
  top: -443 * CHARACTER_SCALE,
  bottom: 5 * CHARACTER_SCALE,
};
/** 그루터기 이미지의 불투명 영역 (원본 px 168~1257, 218~952 / 원점 713, 937). */
export const STUMP_BOUNDS: Rect = {
  left: -545 * STUMP_SCALE,
  right: 544 * STUMP_SCALE,
  top: -719 * STUMP_SCALE,
  bottom: 15 * STUMP_SCALE,
};
/** 그루터기 클릭 영역 = 불투명 영역 (원본 텍스처 px). */
export const STUMP_HIT_AREA = new Phaser.Geom.Rectangle(168, 218, 1089, 734);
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
