import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import type { PlayerId, PublicPlayer } from '@/types/types';
import Phaser from 'phaser';
import { TEXTURES } from '../assets';
import {
  CHARACTER_BOUNDS,
  CHARACTER_SCALE,
  IDLE_BOB,
  NAME_PLATE_GAP,
  SEAT_CLOAKS,
  SELECTION_RING,
  STUMP_BOUNDS,
  STUMP_HIT_AREA,
  STUMP_SCALE,
  STUMP_TOP_OFFSET,
} from '../config';
import {
  mirrorRect,
  seatPlacement,
  separationDistance,
  unionRect,
} from '../layout';
import { NamePlate } from './NamePlate';

/** 좌석이 상태에 따라 보여 줄 값. */
export interface SeatViewState {
  /** 득표 수. 집계 전이면 null. */
  votes: number | null;
  showCount: boolean;
  /** 투표 대상으로 고른 좌석이면 바닥에 불빛 타원을 띄운다. */
  selected: boolean;
  /** 내가 투표한 대상이면 이름표를 가로등 색으로 칠한다. */
  voted: boolean;
}

function formatVotes(votes: number): string {
  return Number.isInteger(votes) ? String(votes) : votes.toFixed(1);
}

/**
 * 한 좌석의 캐릭터와 그루터기(득표 수·선택 불빛·이름표).
 * 좌석 생성 시 한 번 만들고 render로 값만 갱신한다.
 * 캐릭터와 그루터기는 다른 좌석과 섞여 y 정렬되어야 하므로 별도 오브젝트로 두고,
 * 씬이 두 오브젝트를 같은 레이어에 넣는다.
 */
export class SeatView {
  /** 원점은 캐릭터의 발 위치. */
  readonly character: Phaser.GameObjects.Container;
  /** 원점은 그루터기 바닥. */
  readonly stump: Phaser.GameObjects.Container;

  /** 들썩임을 적용할 캐릭터 그림. */
  private sprite: Phaser.GameObjects.Container;
  private bobPhase: number;
  private ring: Phaser.GameObjects.Graphics;
  private count: Phaser.GameObjects.Text;
  private namePlate: NamePlate;

  constructor(
    scene: Phaser.Scene,
    player: PublicPlayer,
    totalSeats: number,
    onStumpClick: (playerId: PlayerId) => void,
  ) {
    const { x, y, cos, sin, facingLeft } = seatPlacement(
      player.seatIndex,
      totalSeats,
    );
    this.bobPhase = player.seatIndex * IDLE_BOB.seatPhase;

    // 정렬 기준인 character.y(발 위치)는 고정하고, 안쪽 그림만 들썩이게 한다.
    this.sprite = createCharacterSprite(scene, player, facingLeft);
    this.character = new Phaser.GameObjects.Container(scene, x, y, [
      this.sprite,
    ]);

    const stumpImage = new Phaser.GameObjects.Image(scene, 0, 0, TEXTURES.stump)
      .setOrigin(0.5, 0.85)
      .setScale(STUMP_SCALE);

    if (player.alive) {
      stumpImage
        .setInteractive({
          hitArea: STUMP_HIT_AREA,
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true,
        })
        .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
          onStumpClick(player.id);
        });
    }

    // 선택 불빛은 미리 그려 두고 표시 여부만 바꾼다.
    this.ring = new Phaser.GameObjects.Graphics(scene).setVisible(false);
    this.ring.fillStyle(cssColor('--pond'), 0.45);
    this.ring.lineStyle(4, cssColor('--pond'));
    this.ring.fillEllipse(0, 0, SELECTION_RING.width, SELECTION_RING.height);
    this.ring.strokeEllipse(0, 0, SELECTION_RING.width, SELECTION_RING.height);

    // 그루터기 윗면에 득표 수, 그 위에 이름표를 표시한다.
    this.count = new Phaser.GameObjects.Text(
      scene,
      0,
      -STUMP_TOP_OFFSET * STUMP_SCALE,
      '-',
      {
        fontFamily: cssVar('--typeface-display'),
        fontSize: '24px',
        color: cssVar('--blood-deep'),
        resolution: RENDER_SCALE,
      },
    ).setOrigin(0.5);

    this.namePlate = new NamePlate(
      scene,
      player.nickname,
      STUMP_BOUNDS.top - NAME_PLATE_GAP,
    );

    // 그루터기(+이름표)가 캐릭터와 겹치지 않는 가장 가까운 거리만큼 바깥쪽으로 배치
    const distance = separationDistance(
      facingLeft ? mirrorRect(CHARACTER_BOUNDS) : CHARACTER_BOUNDS,
      unionRect(STUMP_BOUNDS, this.namePlate.bounds),
      cos,
      sin,
    );
    this.stump = new Phaser.GameObjects.Container(
      scene,
      x + distance * cos,
      y + distance * sin,
      [this.ring, stumpImage, this.count, this.namePlate],
    );
  }

  /** 득표 수, 선택 불빛, 이름표 색을 갱신한다. */
  render({ votes, showCount, selected, voted }: SeatViewState) {
    this.count
      .setText(votes === null ? '-' : formatVotes(votes))
      .setVisible(showCount);
    this.ring.setVisible(selected);
    this.namePlate.setHighlighted(voted);
  }

  /** 씬 시간으로 높이를 계산해 좌석을 다시 만들어도 움직임이 이어지게 한다. */
  bob(time: number) {
    const t = (time / IDLE_BOB.periodMs) * Math.PI * 2;
    // 발이 땅 아래로 내려가지 않도록 0 ~ -amplitude 사이에서만 움직인다.
    this.sprite.y =
      -IDLE_BOB.amplitude * (0.5 - 0.5 * Math.cos(t + this.bobPhase));
  }
}

/** 망토색을 입힌 캐릭터 그림. 원본 이미지는 오른쪽을 바라본다. */
function createCharacterSprite(
  scene: Phaser.Scene,
  player: PublicPlayer,
  facingLeft: boolean,
) {
  const cloak = SEAT_CLOAKS[player.seatIndex % SEAT_CLOAKS.length];

  const body = new Phaser.GameObjects.Image(
    scene,
    0,
    0,
    TEXTURES.villagerIdleBody,
  )
    .setOrigin(0.5, 0.95)
    .setScale(CHARACTER_SCALE)
    .setFlipX(facingLeft)
    .setTint(cssColor(`--cloak-${cloak}`));
  const detail = new Phaser.GameObjects.Image(
    scene,
    0,
    0,
    TEXTURES.villagerIdleDetail,
  )
    .setOrigin(0.5, 0.95)
    .setScale(CHARACTER_SCALE)
    .setFlipX(facingLeft);

  return new Phaser.GameObjects.Container(scene, 0, 0, [body, detail]);
}
