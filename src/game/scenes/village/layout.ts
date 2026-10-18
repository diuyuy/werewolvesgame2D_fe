import { CHARACTER_RING, CLEARING, SEAT_GAP } from './config';

/** 원점 기준으로 실제 그림(불투명 영역)이 차지하는 사각형 (월드 px). */
export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * 좌석 번호에 따른 캐릭터 발 위치와 바깥 방향.
 * 0번 좌석을 맨 위에 두고 시계 방향으로 배치한다.
 */
export function seatPlacement(seatIndex: number, total: number) {
  const angle = -Math.PI / 2 + (seatIndex / total) * Math.PI * 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: CLEARING.x + CHARACTER_RING.rx * cos,
    y: CLEARING.y + CHARACTER_RING.ry * sin,
    cos,
    sin,
    facingLeft: isFacingLeft(cos, sin),
  };
}

/** 오른쪽 좌석과 정중앙 상단 좌석은 공터 안쪽을 보도록 왼쪽을 바라본다. */
export function isFacingLeft(cos: number, sin: number): boolean {
  const EPSILON = 1e-6;

  return cos > EPSILON || (Math.abs(cos) <= EPSILON && sin < 0);
}

/** 사각형의 가운데 점. */
export function center(rect: Rect) {
  return {
    x: (rect.left + rect.right) / 2,
    y: (rect.top + rect.bottom) / 2,
  };
}

/** 원점 기준 좌우 반전된 사각형. */
export function mirrorRect(rect: Rect): Rect {
  return { ...rect, left: -rect.right, right: -rect.left };
}

export function unionRect(a: Rect, b: Rect): Rect {
  return {
    left: Math.min(a.left, b.left),
    right: Math.max(a.right, b.right),
    top: Math.min(a.top, b.top),
    bottom: Math.max(a.bottom, b.bottom),
  };
}

/**
 * 같은 원점에 놓인 사각형 moving을 (dx, dy) 방향으로 밀어낼 때,
 * fixed와 SEAT_GAP 이상 떨어지게 되는 최소 이동 거리.
 * x축 또는 y축 중 하나만 분리되면 겹치지 않으므로 둘 중 짧은 쪽을 택한다.
 */
export function separationDistance(
  fixed: Rect,
  moving: Rect,
  dx: number,
  dy: number,
): number {
  const EPSILON = 1e-6;

  const alongX =
    dx > EPSILON
      ? (fixed.right + SEAT_GAP - moving.left) / dx
      : dx < -EPSILON
        ? (moving.right - fixed.left + SEAT_GAP) / -dx
        : Infinity;

  const alongY =
    dy > EPSILON
      ? (fixed.bottom + SEAT_GAP - moving.top) / dy
      : dy < -EPSILON
        ? (moving.bottom - fixed.top + SEAT_GAP) / -dy
        : Infinity;

  return Math.max(0, Math.min(alongX, alongY));
}
