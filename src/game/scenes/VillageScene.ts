import type { CloakColor } from '@/components/PlayerAvatar';
import type { PublicPlayer, VoteTally } from '@/types/types';
import Phaser from 'phaser';

/** 씬 상태는 game.registry로 주입한다. React(추후 소켓)가 값을 바꾸면 씬이 다시 그린다. */
export const REGISTRY_KEYS = {
  players: 'players',
  voteTally: 'voteTally',
} as const;

/** 월드 크기 = 배경 이미지 원본 크기. 화면 맞춤은 Scale Manager(FIT)가 담당. */
export const WORLD_WIDTH = 1672;
export const WORLD_HEIGHT = 941;

/** 좌석 번호별 망토 색. */
const SEAT_CLOAKS: CloakColor[] = [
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
const CLEARING = { x: 830, y: 500 };
const CHARACTER_RING = { rx: 380, ry: 165 };

const CHARACTER_SCALE = 0.16;
const STUMP_SCALE = 0.075;
/** 그루터기 이미지에서 바닥(원점)부터 윗면 중앙까지의 거리 (원본 px). */
const STUMP_TOP_OFFSET = 465;

/** 원점 기준으로 실제 그림(불투명 영역)이 차지하는 사각형 (월드 px). */
interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
/** 캐릭터 이미지의 불투명 영역 (원본 px 120~434, 43~491 / 원점 256, 486). */
const CHARACTER_BOUNDS: Rect = {
  left: -136 * CHARACTER_SCALE,
  right: 178 * CHARACTER_SCALE,
  top: -443 * CHARACTER_SCALE,
  bottom: 5 * CHARACTER_SCALE,
};
/** 그루터기 이미지의 불투명 영역 (원본 px 168~1257, 218~952 / 원점 713, 937). */
const STUMP_BOUNDS: Rect = {
  left: -545 * STUMP_SCALE,
  right: 544 * STUMP_SCALE,
  top: -719 * STUMP_SCALE,
  bottom: 15 * STUMP_SCALE,
};
/** 캐릭터와 그루터기(이름표 포함) 사이 최소 간격. */
const SEAT_GAP = 10;
/** 그루터기 윗부분과 이름표 사이 간격. */
const NAME_PLATE_GAP = 4;
const NAME_PLATE_SHADOW = 3;

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function cssColor(name: string): number {
  return Phaser.Display.Color.ValueToColor(cssVar(name)).color;
}

function formatVotes(votes: number): string {
  return Number.isInteger(votes) ? String(votes) : votes.toFixed(1);
}

export class VillageScene extends Phaser.Scene {
  private seatLayer!: Phaser.GameObjects.Container;

  constructor() {
    super('VillageScene');
  }

  preload() {
    this.load.image('background', '/images/background.png');
    this.load.image('stump', '/images/stump.png');
    this.load.image('villager_idle_body', '/images/villager_idle_body.png');
    this.load.image('villager_idle_detail', '/images/villager_idle_detail.png');
  }

  create() {
    this.add.image(0, 0, 'background').setOrigin(0);
    this.seatLayer = this.add.container();

    this.renderSeats();
    this.registry.events.on('changedata', this.renderSeats, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.registry.events.off('changedata', this.renderSeats, this);
    });
  }

  private renderSeats() {
    const players: PublicPlayer[] =
      this.registry.get(REGISTRY_KEYS.players) ?? [];
    const tally: VoteTally | null =
      this.registry.get(REGISTRY_KEYS.voteTally) ?? null;

    this.seatLayer.removeAll(true);

    players.forEach((player) => {
      // 0번 좌석을 맨 위에 두고 시계 방향으로 배치
      const angle =
        -Math.PI / 2 + (player.seatIndex / players.length) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const x = CLEARING.x + CHARACTER_RING.rx * cos;
      const y = CLEARING.y + CHARACTER_RING.ry * sin;

      this.addCharacter(player, x, y);

      const stump = this.createStump(
        player.nickname,
        tally ? formatVotes(tally.byTarget[player.id] ?? 0) : '-',
      );
      // 그루터기(+이름표)가 캐릭터와 겹치지 않는 가장 가까운 거리만큼 바깥쪽으로 배치
      const distance = separationDistance(
        CHARACTER_BOUNDS,
        stump.bounds,
        cos,
        sin,
      );
      stump.container.setPosition(x + distance * cos, y + distance * sin);
      this.seatLayer.add(stump.container);
    });

    // 아래쪽(화면 앞쪽)에 있는 오브젝트가 위에 그려지도록 발 위치 기준 정렬
    this.seatLayer.sort('y');
  }

  /** (x, y)는 캐릭터의 발 위치. */
  private addCharacter(player: PublicPlayer, x: number, y: number) {
    const cloak = SEAT_CLOAKS[player.seatIndex % SEAT_CLOAKS.length];
    const character = this.add.container(x, y);

    const body = this.add
      .image(0, 0, 'villager_idle_body')
      .setOrigin(0.5, 0.95)
      .setScale(CHARACTER_SCALE)
      .setTint(cssColor(`--cloak-${cloak}`));
    const detail = this.add
      .image(0, 0, 'villager_idle_detail')
      .setOrigin(0.5, 0.95)
      .setScale(CHARACTER_SCALE);

    character.add([body, detail]);
    this.seatLayer.add(character);
  }

  /** 양피지 패널 + 잉크 외곽선 이름표. bottom은 그림자를 포함한 이름표 아래쪽 기준. */
  private createNamePlate(text: string, bottom: number) {
    const label = this.add
      .text(0, 0, text, {
        fontFamily: cssVar('--typeface-display'),
        fontSize: '22px',
        color: cssVar('--ink'),
      })
      .setOrigin(0.5);

    const width = label.width + 24;
    const height = label.height + 8;
    const plate = this.add.graphics();
    plate.fillStyle(cssColor('--ink'));
    plate.fillRoundedRect(
      -width / 2,
      -height / 2 + NAME_PLATE_SHADOW,
      width,
      height,
      12,
    );
    plate.fillStyle(cssColor('--parchment'));
    plate.lineStyle(3, cssColor('--ink'));
    plate.fillRoundedRect(-width / 2, -height / 2, width, height, 12);
    plate.strokeRoundedRect(-width / 2, -height / 2, width, height, 12);

    const container = this.add.container(
      0,
      bottom - NAME_PLATE_SHADOW - height / 2,
      [plate, label],
    );
    const bounds: Rect = {
      left: -width / 2,
      right: width / 2,
      top: bottom - NAME_PLATE_SHADOW - height,
      bottom,
    };
    return { container, bounds };
  }

  /** 원점은 그루터기 바닥. 윗면에 득표 수, 그 위에 이름표를 표시한다. */
  private createStump(name: string, votes: string) {
    const stump = this.add
      .image(0, 0, 'stump')
      .setOrigin(0.5, 0.85)
      .setScale(STUMP_SCALE);

    const count = this.add
      .text(0, -STUMP_TOP_OFFSET * STUMP_SCALE, votes, {
        fontFamily: cssVar('--typeface-display'),
        fontSize: '34px',
        color: cssVar('--bark'),
      })
      .setOrigin(0.5);

    const namePlate = this.createNamePlate(
      name,
      STUMP_BOUNDS.top - NAME_PLATE_GAP,
    );

    return {
      container: this.add.container(0, 0, [stump, count, namePlate.container]),
      bounds: unionRect(STUMP_BOUNDS, namePlate.bounds),
    };
  }
}

function unionRect(a: Rect, b: Rect): Rect {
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
function separationDistance(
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
