import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import type { PlayerId, PublicPlayer } from '@/types/types';
import Phaser from 'phaser';
import { TEXTURES, WEAPON_TEXTURES } from '../assets';
import {
  AIM,
  CHARACTER_BOUNDS,
  CHARACTER_SCALE,
  DEATH_SCENE,
  ENGINEER_DEVICE,
  IDLE_BOB,
  NAME_PLATE_GAP,
  SEAT_CLOAKS,
  SEDATED_BADGE,
  SELECTION_RING,
  SHOT_SCENE,
  STUMP_BOUNDS,
  STUMP_HIT_AREA,
  STUMP_SCALE,
  STUMP_TOP_OFFSET,
  WEAPONS,
  type Weapon,
} from '../config';
import {
  mirrorRect,
  seatPlacement,
  separationDistance,
  unionRect,
  type Rect,
} from '../layout';
import { EngineerDevice } from './EngineerDevice';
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
  /** 이번 밤 마취됐으면 머리 위에 마취 아이콘을 띄운다. */
  sedated: boolean;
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
  private body: Phaser.GameObjects.Image;
  private detail: Phaser.GameObjects.Image;
  private cloakColor: number;
  /** 사격 페이즈에 든 무기. 원점은 손이며 손을 축으로 돌려 겨눈다. */
  private gun: Phaser.GameObjects.Container | null = null;
  private weapon: Weapon | null = null;
  private facingLeft: boolean;
  private dead: boolean;
  private bobPhase: number;
  private ring: Phaser.GameObjects.Graphics;
  private count: Phaser.GameObjects.Text;
  private namePlate: NamePlate;
  /** 마취 아이콘. 들썩이지 않도록 캐릭터 그림이 아닌 캐릭터 컨테이너에 둔다. */
  private sedatedBadge: Phaser.GameObjects.Image;
  /** 엔지니어 장비와 그 위치. 그루터기 그림 바로 위(득표 수·이름표 아래)에 그린다. */
  private device: EngineerDevice | null = null;
  private deviceAnchor: { x: number; y: number };
  private stumpImage: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    player: PublicPlayer,
    totalSeats: number,
    /** null이면 그루터기를 누를 수 없다. */
    onStumpClick: ((playerId: PlayerId) => void) | null,
  ) {
    const { x, y, cos, sin, facingLeft } = seatPlacement(
      player.seatIndex,
      totalSeats,
    );
    this.bobPhase = player.seatIndex * IDLE_BOB.seatPhase;
    this.facingLeft = facingLeft;
    this.dead = !player.alive;

    // 정렬 기준인 character.y(발 위치)는 고정하고, 안쪽 그림만 들썩이게 한다.
    const { body, detail, cloakColor } = createCharacterImages(
      scene,
      player,
      facingLeft,
    );
    this.body = body;
    this.detail = detail;
    this.cloakColor = cloakColor;
    this.sprite = new Phaser.GameObjects.Container(scene, 0, 0, [body, detail]);
    this.setDead(this.dead);
    const { offset, scale } = SEDATED_BADGE;
    this.sedatedBadge = new Phaser.GameObjects.Image(
      scene,
      offset.x * (facingLeft ? -1 : 1),
      offset.y,
      TEXTURES.statusSedated,
    )
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setVisible(false);
    this.character = new Phaser.GameObjects.Container(scene, x, y, [
      this.sprite,
      this.sedatedBadge,
    ]);

    const stumpImage = new Phaser.GameObjects.Image(scene, 0, 0, TEXTURES.stump)
      .setOrigin(0.5, 0.85)
      .setScale(STUMP_SCALE);

    if (player.alive && onStumpClick) {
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
    this.ring.fillStyle(cssColor('--blood'), 0.45);
    this.ring.lineStyle(4, cssColor('--blood'));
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
      player.isMayor,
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
    this.stumpImage = stumpImage;
    this.deviceAnchor = deviceAnchor(player.seatIndex, facingLeft);
  }

  /** 득표 수, 선택 불빛, 이름표 색, 마취 아이콘을 갱신한다. */
  render({ votes, showCount, selected, voted, sedated }: SeatViewState) {
    this.count
      .setText(votes === null ? '-' : formatVotes(votes))
      .setVisible(showCount);
    this.ring.setVisible(selected);
    this.namePlate.setHighlighted(voted);
    this.sedatedBadge.setVisible(sedated);
  }

  /**
   * 엔지니어 장비를 달거나(능력 사용 여부) 뗀다(null). 상태가 그대로면 진행 중인 연출을 건드리지 않는다.
   * animate면 위에서 떨어지며 달리고 서서히 사라지며 떼어지고, 아니면 바로 최종 상태로 보여 준다.
   */
  setDevice(
    usedAbility: boolean | null,
    { animate, blink }: { animate: boolean; blink: boolean },
  ) {
    const current = this.device;
    if (usedAbility === null) {
      if (!current || current.removing) return;
      if (animate) current.fadeOut();
      else current.destroy();
      return;
    }
    if (current && !current.removing && current.usedAbility === usedAbility) {
      return;
    }

    current?.destroy();
    const { scene } = this.character;
    const { x, y } = this.deviceAnchor;
    const device = new EngineerDevice(scene, x, y, usedAbility, blink);
    this.attachDevice(device);
    if (animate) void device.drop();
    else device.place();
  }

  /** 좌석을 다시 만들기 전에 장비를 떼어 낸다. 진행 중인 연출(사라지는 중 포함)은 그대로 이어진다. */
  detachDevice(): EngineerDevice | null {
    const { device } = this;
    if (!device) return null;
    device.parentContainer?.remove(device);
    this.device = null;
    return device;
  }

  /** 장비를 단다. 앞 좌석에서 떼어 낸 장비도 같은 자리에 그대로 옮겨 단다. */
  attachDevice(device: EngineerDevice) {
    if (ENGINEER_DEVICE.mount === 'avatar') {
      this.character.addAt(device, this.character.getIndex(this.sedatedBadge));
    } else {
      this.stump.addAt(device, this.stump.getIndex(this.stumpImage) + 1);
    }
    this.device = device;
    // 사라지는 연출이 끝나 제거되면 놓아 준다.
    device.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (this.device === device) this.device = null;
    });
  }

  /** 캐릭터가 차지하는 월드 영역. 카메라 초점과 사망 효과 위치로 쓴다. */
  get characterBounds(): Rect {
    const bounds = this.facingLeft
      ? mirrorRect(CHARACTER_BOUNDS)
      : CHARACTER_BOUNDS;
    const { x, y } = this.character;
    return {
      left: x + bounds.left,
      right: x + bounds.right,
      top: y + bounds.top,
      bottom: y + bounds.bottom,
    };
  }

  /** 든 무기가 바라보는 방향과 회전. 무기를 들지 않았으면 null. */
  get aim(): { facingLeft: boolean; rotation: number } | null {
    if (!this.gun) return null;
    return { facingLeft: this.gun.scaleX < 0, rotation: this.gun.rotation };
  }

  /** 다시 만든 좌석이 앞 좌석이 겨누던 방향에서 이어 가도록 무기 방향과 회전을 그대로 옮긴다. */
  setAim({ facingLeft, rotation }: { facingLeft: boolean; rotation: number }) {
    if (!this.gun) return;
    this.face(facingLeft);
    this.gun.rotation = rotation;
  }

  /** 든 무기의 손 위치(월드 좌표). 무기를 들지 않았으면 null. */
  get handPoint(): { x: number; y: number } | null {
    if (!this.gun) return null;
    return {
      x: this.character.x + this.sprite.x + this.gun.x,
      y: this.character.y + this.sprite.y + this.gun.y,
    };
  }

  /** 바라보는 쪽으로 기울어지다 쓰러진 모습으로 바뀌고, 바닥에 닿으며 출렁인다. 끝나면 resolve된다. */
  collapse(): Promise<void> {
    const { scene } = this.character;
    const direction = this.facingLeft ? -1 : 1;

    scene.tweens.killTweensOf(this.sprite);
    this.sprite.setY(0);

    return new Promise((resolve) => {
      scene.tweens.chain({
        targets: this.sprite,
        tweens: [
          {
            angle: DEATH_SCENE.tipAngle * direction,
            scaleY: 0.92,
            duration: DEATH_SCENE.tipMs,
            ease: 'Quad.easeIn',
            onComplete: () => {
              this.setDead(true);
              this.sprite.setAngle(0).setScale(1.12, 0.84);
            },
          },
          {
            scaleX: 1,
            scaleY: 1,
            duration: DEATH_SCENE.settleMs,
            ease: 'Back.easeOut',
          },
        ],
        onComplete: () => resolve(),
      });
    });
  }

  /**
   * 씬 시간으로 높이를 계산해 좌석을 다시 만들어도 움직임이 이어지게 한다. 쓰러진 캐릭터는 움직이지 않는다.
   * 마취된 캐릭터는 잠든 듯 멈추고 마취 아이콘만 둥실거린다.
   */
  bob(time: number) {
    if (this.dead) return;
    if (this.sedatedBadge.visible) {
      const { offset, floatAmplitude, floatPeriodMs } = SEDATED_BADGE;
      const t = (time / floatPeriodMs) * Math.PI * 2;
      this.sprite.y = 0;
      this.sedatedBadge.y =
        offset.y - floatAmplitude * (0.5 - 0.5 * Math.cos(t + this.bobPhase));
      return;
    }
    const t = (time / IDLE_BOB.periodMs) * Math.PI * 2;
    // 발이 땅 아래로 내려가지 않도록 0 ~ -amplitude 사이에서만 움직인다.
    this.sprite.y =
      -IDLE_BOB.amplitude * (0.5 - 0.5 * Math.cos(t + this.bobPhase));
  }

  /** 무기를 들거나(null이면) 내려놓는다. 손은 망토색으로 칠하고 캐릭터 그림 앞에 그린다. */
  setArmed(weapon: Weapon | null) {
    if (weapon === this.weapon) return;

    if (this.gun) {
      this.character.scene.tweens.killTweensOf(this.gun);
      this.gun.destroy();
      this.gun = null;
    }
    this.weapon = weapon;
    if (!weapon) {
      this.face(this.facingLeft);
      return;
    }

    const { scene } = this.character;
    const { origin, scale } = WEAPONS[weapon];
    const textures = WEAPON_TEXTURES[weapon];
    const [hand, gun] = [textures.hand, textures.detail].map((key) =>
      new Phaser.GameObjects.Image(scene, 0, 0, key)
        .setOrigin(origin.x, origin.y)
        .setScale(scale),
    );
    hand.setTint(this.cloakColor);

    // 왼쪽을 볼 때는 이미지 대신 컨테이너를 뒤집어, 회전 축(손)이 그대로 따라가게 한다.
    this.gun = new Phaser.GameObjects.Container(scene, 0, 0, [hand, gun]);
    this.sprite.add(this.gun);
    this.face(this.facingLeft);
  }

  /**
   * 총구를 대상(월드 좌표) 쪽으로 돌린다. 대상이 등 뒤에 있으면 몸을 돌려 겨누고,
   * null이면 원래 방향으로 총을 수평으로 든다.
   */
  aimAt(target: { x: number; y: number } | null) {
    const { gun } = this;
    if (!gun) return;

    const facingLeft = target ? target.x < this.character.x : this.facingLeft;
    this.face(facingLeft);

    let rotation = 0;
    if (target) {
      const direction = facingLeft ? -1 : 1;
      // 바라보는 방향 기준의 앞쪽 거리와 아래쪽 거리로 각도를 구한다.
      const forward = (target.x - (this.character.x + gun.x)) * direction;
      const down = target.y - (this.character.y + gun.y);
      const angle = Phaser.Math.Clamp(
        Math.atan2(down, Math.max(forward, 1)),
        -AIM.maxAngle,
        AIM.maxAngle,
      );
      // 뒤집힌 컨테이너는 회전 방향도 거울처럼 바뀐다.
      rotation = angle * direction;
    }

    const { scene } = this.character;
    scene.tweens.killTweensOf(gun);
    scene.tweens.add({
      targets: gun,
      rotation,
      duration: AIM.turnMs,
      ease: 'Sine.easeOut',
    });
  }

  /** 반동으로 총구가 살짝 들리며 뒤로 밀렸다가 겨누던 자세로 돌아온다. 끝나면 resolve된다. */
  fire(): Promise<void> {
    const { gun } = this;
    if (!gun) return Promise.resolve();

    const { scene } = this.character;
    // 뒤집힌 컨테이너는 회전 방향도 거울처럼 바뀐다.
    const direction = Math.sign(gun.scaleX);
    const { rotation, x } = gun;

    scene.tweens.killTweensOf(gun);
    return new Promise((resolve) => {
      scene.tweens.chain({
        targets: gun,
        tweens: [
          {
            rotation: rotation - SHOT_SCENE.recoilAngle * direction,
            x: x - SHOT_SCENE.recoilKickback * direction,
            duration: SHOT_SCENE.recoilMs,
            ease: 'Quad.easeOut',
          },
          {
            rotation,
            x,
            duration: SHOT_SCENE.recoilReturnMs,
            ease: 'Sine.easeInOut',
          },
        ],
        onComplete: () => resolve(),
      });
    });
  }

  /** 든 무기가 투명한 상태에서 서서히 나타난다. 끝나면 resolve된다. */
  arm(): Promise<void> {
    const { gun } = this;
    if (!gun) return Promise.resolve();

    const { scene } = this.character;
    scene.tweens.killTweensOf(gun);
    gun.setAlpha(0);
    return new Promise((resolve) => {
      scene.tweens.add({
        targets: gun,
        alpha: 1,
        duration: SHOT_SCENE.disarmMs,
        onComplete: () => resolve(),
      });
    });
  }

  /** 든 무기가 서서히 사라진 뒤 내려놓는다. 끝나면 resolve된다. */
  disarm(): Promise<void> {
    const { gun } = this;
    if (!gun) return Promise.resolve();

    const { scene } = this.character;
    scene.tweens.killTweensOf(gun);
    return new Promise((resolve) => {
      scene.tweens.add({
        targets: gun,
        alpha: 0,
        duration: SHOT_SCENE.disarmMs,
        onComplete: () => {
          this.setArmed(null);
          resolve();
        },
      });
    });
  }

  /** 캐릭터 그림과 총이 바라보는 방향을 바꾼다. 좌석 배치(그루터기 위치)는 그대로 둔다. */
  private face(left: boolean) {
    this.body.setFlipX(left);
    this.detail.setFlipX(left);
    if (!this.gun) return;

    const direction = left ? -1 : 1;
    // 방향이 바뀌면 거울에 비친 각도에서 이어서 돌도록 회전도 뒤집는다.
    if (Math.sign(this.gun.scaleX) !== direction) {
      this.gun.rotation = -this.gun.rotation;
    }
    this.gun
      .setPosition(AIM.handOffset.x * direction, AIM.handOffset.y)
      .setScale(direction, 1);
  }

  /** 서 있는 그림과 쓰러진 그림을 바꾼다. */
  private setDead(dead: boolean) {
    this.dead = dead;
    this.body.setTexture(
      dead ? TEXTURES.villagerDeadBody : TEXTURES.villagerIdleBody,
    );
    this.detail.setTexture(
      dead ? TEXTURES.villagerDeadDetail : TEXTURES.villagerIdleDetail,
    );
  }
}

/**
 * 장비 위치. 그루터기 부착이면 그루터기 원점, 아바타 부착이면 캐릭터 발 기준이다.
 * 화면 오른쪽 좌석(왼쪽을 봄)은 좌우를 뒤집어 그루터기 왼쪽(아바타 왼쪽 발치)에 붙인다.
 */
function deviceAnchor(seatIndex: number, facingLeft: boolean) {
  const { mount, stumpAnchor, avatarAnchor, seatAnchors } = ENGINEER_DEVICE;
  const anchor = mount === 'avatar' ? avatarAnchor : stumpAnchor;
  const adjust = seatAnchors[seatIndex] ?? { x: 0, y: 0 };
  return {
    x: anchor.x * (facingLeft ? -1 : 1) + adjust.x,
    y: anchor.y + adjust.y,
  };
}

/** 망토색을 입힌 캐릭터 그림. 원본 이미지는 오른쪽을 바라본다. */
function createCharacterImages(
  scene: Phaser.Scene,
  player: PublicPlayer,
  facingLeft: boolean,
) {
  const cloak = SEAT_CLOAKS[player.seatIndex % SEAT_CLOAKS.length];
  const cloakColor = cssColor(`--cloak-${cloak}`);

  const body = new Phaser.GameObjects.Image(
    scene,
    0,
    0,
    TEXTURES.villagerIdleBody,
  )
    .setOrigin(0.5, 0.95)
    .setScale(CHARACTER_SCALE)
    .setFlipX(facingLeft)
    .setTint(cloakColor);
  const detail = new Phaser.GameObjects.Image(
    scene,
    0,
    0,
    TEXTURES.villagerIdleDetail,
  )
    .setOrigin(0.5, 0.95)
    .setScale(CHARACTER_SCALE)
    .setFlipX(facingLeft);

  return { body, detail, cloakColor };
}
