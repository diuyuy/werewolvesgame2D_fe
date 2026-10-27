import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import type {
  InvestigationResult,
  PlayerId,
  PublicPlayer,
} from '@/types/types';
import Phaser from 'phaser';
import { SOUNDS, TEXTURES } from '../assets';
import {
  CHARACTER_BOUNDS,
  CHARACTER_SCALE,
  DEATH_SCENE,
  DETECTIVE_MARK,
  ENGINEER_DEVICE,
  GROUND_SHADOW,
  IDLE_BOB,
  NAME_PLATE_GAP,
  ROLE_BADGE,
  SEAT_DIM,
  SEDATED_BADGE,
  SELECTION_RING,
  STUMP_BOUNDS,
  STUMP_HIT_AREA,
  STUMP_SCALE,
  STUMP_TOP_OFFSET,
  type Weapon,
} from '../config';
import {
  mirrorRect,
  seatPlacement,
  separationDistance,
  unionRect,
  type Rect,
} from '../layout';
import { playSfx } from '../sound';
import { playTweenChain } from '../tween';
import { DetectiveMark } from './DetectiveMark';
import { EngineerDevice } from './EngineerDevice';
import { HeldWeapon } from './HeldWeapon';
import { LassoRope } from './LassoRope';
import { NamePlate } from './NamePlate';
import { ProposalFlags, type Proposer } from './ProposalFlags';
import { RoleBadge } from './RoleBadge';
import { SuspectSign } from './SuspectSign';

/** 좌석이 상태에 따라 보여 줄 값. */
export interface SeatViewState {
  /** 득표 수. 집계 전이면 null. */
  votes: number | null;
  showCount: boolean;
  /** 투표 대상으로 고른 좌석이면 바닥에 불빛 타원을 띄운다. */
  selected: boolean;
  /** 대상을 고르는 중에 고를 수 없는 좌석이면 캐릭터·그루터기·이름표를 흐리게 그린다. */
  dimmed: boolean;
  /** 내가 투표한 대상이면 이름표를 가로등 색으로 칠한다. */
  voted: boolean;
  /** 이번 밤 마취됐으면 머리 위에 마취 아이콘을 띄운다. */
  sedated: boolean;
  /** 내가 아는 늑대 진영이면 이름을 붉은 글자로 쓴다. */
  wolf: boolean;
  /** 경비병·묘지기 조사로 알게 된 진영·직업. 머리 위에 직업 아이콘과 직업 이름을 띄운다. */
  investigation: Pick<InvestigationResult, 'team' | 'role'> | null;
  /** 공개된 탐정이면 머리 위에 돋보기를 띄운다. */
  detective: boolean;
  /** 탐정 결과의 용의자면 몸통에 "용의자" 팻말을 단다. */
  suspect: boolean;
  /** 카우보이 올가미에 묶여 이번 낮 투표를 못 하면 몸통에 밧줄을 두른다. */
  lassoed: boolean;
  /** 이 좌석을 늑대 투표 대상으로 제안한 늑대. 그루터기에 제안자 망토색 깃발을 꽂는다. */
  proposers: Proposer[];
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
  /** 캐릭터 발밑 그림자. 들썩이지 않도록 캐릭터 그림이 아닌 캐릭터 컨테이너에 둔다. */
  private characterShadow: Phaser.GameObjects.Graphics;
  private stumpShadow: Phaser.GameObjects.Graphics;
  private body: Phaser.GameObjects.Image;
  private detail: Phaser.GameObjects.Image;
  private cloakColor: number;
  /** 사격 페이즈에 든 무기. */
  private weapon: HeldWeapon | null = null;
  private facingLeft: boolean;
  /** 지금 캐릭터 그림이 바라보는 방향. 등 뒤의 대상을 겨누면 좌석 방향(facingLeft)과 달라진다. */
  private currentFacingLeft: boolean;
  private dead: boolean;
  private bobPhase: number;
  private ring: Phaser.GameObjects.Graphics;
  private count: Phaser.GameObjects.Text;
  /** 마지막으로 받은 득표 수. 쓰러질 때 글자를 다시 쓰는 데 쓴다. */
  private votes: number | null = null;
  private namePlate: NamePlate;
  /** 늑대 투표 제안 깃발. 득표 수·이름표 아래에 그린다. */
  private proposalFlags: ProposalFlags;
  /** 마취 아이콘. 들썩이지 않도록 캐릭터 그림이 아닌 캐릭터 컨테이너에 둔다. */
  private sedatedBadge: Phaser.GameObjects.Image;
  /** 조사로 알게 된 직업 표시. 마취 아이콘처럼 캐릭터 컨테이너에 둔다. */
  private roleBadge: RoleBadge | null = null;
  /** 탐정 돋보기. 직업 표시처럼 캐릭터 컨테이너에 두고, 직업 표시가 있으면 그 위에 올린다. */
  private detectiveMark: DetectiveMark | null = null;
  /** 용의자 팻말. 몸통에 걸려 함께 들썩이도록 캐릭터 그림에 둔다. */
  private suspectSign: SuspectSign | null = null;
  /** 올가미 밧줄. 몸통에 감겨 함께 들썩이도록 캐릭터 그림에 두고, 무기·용의자 팻말 아래에 그린다. */
  private lassoRope: LassoRope | null = null;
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
    this.currentFacingLeft = facingLeft;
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
    this.characterShadow = new Phaser.GameObjects.Graphics(scene);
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
      this.characterShadow,
      this.sprite,
      this.sedatedBadge,
    ]);

    const stumpImage = new Phaser.GameObjects.Image(scene, 0, 0, TEXTURES.stump)
      .setOrigin(0.5, 0.85)
      .setScale(STUMP_SCALE);

    if (onStumpClick) {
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

    this.stumpShadow = new Phaser.GameObjects.Graphics(scene);
    drawGroundShadow(this.stumpShadow, GROUND_SHADOW.stump);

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
        fontSize: '23px',
        color: cssVar('--blood-deep'),
        // 나이테 선과 겹쳐도 숫자가 묻히지 않도록 밝은 외곽선을 두른다.
        stroke: cssVar('--parchment'),
        strokeThickness: 3,
        resolution: RENDER_SCALE,
      },
    ).setOrigin(0.5);

    this.namePlate = new NamePlate(
      scene,
      player.nickname,
      STUMP_BOUNDS.top - NAME_PLATE_GAP,
      player.isMayor,
    );

    this.proposalFlags = new ProposalFlags(scene, facingLeft);

    // 그루터기(+이름표)가 캐릭터와 겹치지 않는 가장 가까운 거리만큼 바깥쪽으로 배치
    const distance = separationDistance(
      localCharacterBounds(facingLeft),
      unionRect(STUMP_BOUNDS, this.namePlate.bounds),
      cos,
      sin,
    );
    this.stump = new Phaser.GameObjects.Container(
      scene,
      x + distance * cos,
      y + distance * sin,
      [
        this.stumpShadow,
        this.ring,
        stumpImage,
        this.proposalFlags,
        this.count,
        this.namePlate,
      ],
    );
    this.stumpImage = stumpImage;
    this.deviceAnchor = deviceAnchor(player.seatIndex, facingLeft);
  }

  /** 득표 수, 선택 불빛, 흐림, 이름표 색, 마취 아이콘, 직업 표시, 탐정 돋보기, 용의자 팻말, 올가미, 제안 깃발을 갱신한다. */
  render({
    votes,
    showCount,
    selected,
    dimmed,
    voted,
    sedated,
    wolf,
    investigation,
    detective,
    suspect,
    lassoed,
    proposers,
  }: SeatViewState) {
    this.votes = votes;
    this.renderCount();
    this.count.setVisible(showCount);
    this.ring.setVisible(selected);
    // 마취 아이콘·직업 표시는 고를 수 없어도 읽을 수 있도록 흐리게 하지 않는다.
    const alpha = dimmed ? SEAT_DIM.alpha : 1;
    this.sprite.setAlpha(alpha);
    this.characterShadow.setAlpha(alpha);
    this.stumpShadow.setAlpha(alpha);
    this.stumpImage.setAlpha(alpha);
    this.namePlate.setAlpha(alpha);
    this.namePlate.setHighlighted(voted).setWolf(wolf);
    this.setRoleBadge(investigation);
    this.setDetectiveMark(detective);
    this.setSuspectSign(suspect);
    this.setLassoRope(lassoed);
    // 제안 깃발도 고를 수 없어도 읽을 수 있도록 흐리게 하지 않는다.
    this.proposalFlags.setProposers(proposers);
    this.sedatedBadge.setVisible(sedated).setY(this.sedatedBadgeY);
  }

  /** 그루터기 윗면 글자. 사망한 좌석은 득표 수 대신 X를 쓴다. */
  private renderCount() {
    const { votes } = this;
    this.count.setText(
      this.dead ? 'X' : votes === null ? '-' : formatVotes(votes),
    );
  }

  /** 직업 표시를 달거나(조사 결과) 뗀다(null). 진영·직업이 그대로면 다시 그리지 않는다. */
  private setRoleBadge(investigation: SeatViewState['investigation']) {
    const current = this.roleBadge;
    if (!investigation) {
      current?.destroy();
      this.roleBadge = null;
      return;
    }

    const { team, role } = investigation;
    if (current && current.team === team && current.role === role) return;

    current?.destroy();
    this.roleBadge = new RoleBadge(this.character.scene, team, role).setY(
      ROLE_BADGE.bottom,
    );
    this.character.add(this.roleBadge);
  }

  /**
   * 탐정 돋보기를 달거나 뗀다. 이미 달려 있으면 다시 그리지 않고, 직업 표시에 맞춰 높이만 맞춘다.
   * 마취는 밤에만, 탐정 공개는 낮에만 보이므로 마취 아이콘과는 겹치지 않는다.
   */
  private setDetectiveMark(detective: boolean) {
    if (!detective) {
      this.detectiveMark?.destroy();
      this.detectiveMark = null;
      return;
    }

    if (!this.detectiveMark) {
      this.detectiveMark = new DetectiveMark(this.character.scene).face(
        this.currentFacingLeft,
      );
      this.character.add(this.detectiveMark);
    }
    this.detectiveMark.setY(
      this.roleBadge
        ? this.roleBadgeTop - DETECTIVE_MARK.stackGap
        : DETECTIVE_MARK.bottom,
    );
  }

  /** 용의자 팻말을 달거나 뗀다. 이미 그 상태면 다시 그리지 않는다. */
  private setSuspectSign(suspect: boolean) {
    if (suspect === (this.suspectSign !== null)) return;

    this.suspectSign?.destroy();
    this.suspectSign = null;
    if (suspect) {
      this.suspectSign = new SuspectSign(this.character.scene).face(
        this.currentFacingLeft,
      );
      this.sprite.add(this.suspectSign);
    }
  }

  /** 올가미 밧줄을 두르거나 푼다. 이미 그 상태면 다시 그리지 않는다. */
  private setLassoRope(lassoed: boolean) {
    if (lassoed === (this.lassoRope !== null)) return;

    this.lassoRope?.destroy();
    this.lassoRope = null;
    if (lassoed) {
      this.lassoRope = new LassoRope(this.character.scene).face(
        this.currentFacingLeft,
      );
      // 캐릭터 그림(망토·윤곽) 바로 위에 두어 나중에 다는 무기·용의자 팻말이 밧줄을 덮게 한다.
      this.sprite.addAt(this.lassoRope, this.sprite.getIndex(this.detail) + 1);
    }
  }

  /** 올가미가 머리 위에서 떨어져 몸통에 감기게 한다. 낮 투표 시작 연출에서 쓴다. 밧줄이 없으면 바로 resolve된다. */
  throwLasso(): Promise<void> {
    return this.lassoRope?.throwIn() ?? Promise.resolve();
  }

  /**
   * 탐정 돋보기를 머리 위로 튀어나오게 하며 효과음을 낸다. 탐정 공개 연출에서 쓴다.
   * 돋보기가 없으면 소리 없이 바로 resolve된다.
   */
  popDetectiveMark(): Promise<void> {
    if (!this.detectiveMark) return Promise.resolve();
    playSfx(this.character.scene, SOUNDS.detectiveFind);
    return this.detectiveMark.pop();
  }

  /** 용의자 팻말이 날아와 몸통에 붙게 한다. 탐정 공개 연출에서 쓴다. 팻말이 없으면 바로 resolve된다. */
  slapSuspectSign(): Promise<void> {
    return this.suspectSign?.slap() ?? Promise.resolve();
  }

  /** 직업 표시 위 끝 위치. 그 위에 마취 아이콘·탐정 돋보기를 올린다. */
  private get roleBadgeTop(): number {
    return ROLE_BADGE.bottom - (this.roleBadge?.badgeHeight ?? 0);
  }

  /** 마취 아이콘 아래 끝 위치. 직업 표시가 있으면 겹치지 않도록 그 위로 올린다. */
  private get sedatedBadgeY(): number {
    if (!this.roleBadge) return SEDATED_BADGE.offset.y;
    return this.roleBadgeTop - ROLE_BADGE.stackGap;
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
    device.off(Phaser.GameObjects.Events.DESTROY, this.releaseDevice);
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
    device.once(Phaser.GameObjects.Events.DESTROY, this.releaseDevice);
  }

  /** 사라지는 연출이 끝나 제거된 장비를 놓아 준다. 떼어 낼 때 리스너도 함께 뗀다. */
  private releaseDevice = () => {
    this.device = null;
  };

  /** 캐릭터가 차지하는 월드 영역. 카메라 초점과 사망 효과 위치로 쓴다. */
  get characterBounds(): Rect {
    const bounds = localCharacterBounds(this.facingLeft);
    const { x, y } = this.character;
    return {
      left: x + bounds.left,
      right: x + bounds.right,
      top: y + bounds.top,
      bottom: y + bounds.bottom,
    };
  }

  /** 캐릭터와 그루터기(엔지니어 장비 포함)를 함께 담는 월드 영역. 장비를 보여 줄 때 카메라 초점으로 쓴다. */
  get seatBounds(): Rect {
    const { x, y } = this.stump;
    return unionRect(this.characterBounds, {
      left: x + STUMP_BOUNDS.left,
      right: x + STUMP_BOUNDS.right,
      top: y + STUMP_BOUNDS.top,
      bottom: y + STUMP_BOUNDS.bottom,
    });
  }

  /** 든 무기가 바라보는 방향과 회전. 무기를 들지 않았으면 null. */
  get aim(): { facingLeft: boolean; rotation: number } | null {
    if (!this.weapon) return null;
    return {
      facingLeft: this.weapon.facingLeft,
      rotation: this.weapon.rotation,
    };
  }

  /** 다시 만든 좌석이 앞 좌석이 겨누던 방향에서 이어 가도록 무기 방향과 회전을 그대로 옮긴다. */
  setAim({ facingLeft, rotation }: { facingLeft: boolean; rotation: number }) {
    if (!this.weapon) return;
    this.face(facingLeft);
    this.weapon.rotation = rotation;
  }

  /** 지금 캐릭터가 왼쪽을 바라보는지. 등 뒤의 대상을 겨누면 좌석 방향과 다를 수 있다. */
  get isFacingLeft(): boolean {
    return this.currentFacingLeft;
  }

  /** 다시 만든 좌석이 앞 좌석이 바라보던 방향을 이어 가도록 캐릭터(와 든 무기)의 방향을 바꾼다. */
  setFacing(left: boolean) {
    this.face(left);
  }

  /** 이름표의 시장 별을 튀어나오듯 띄운다. 시장 취임 연출에서 쓴다. */
  popMayorStar() {
    this.namePlate.popStar();
  }

  /** 든 무기의 손 위치(월드 좌표). 무기를 들지 않았으면 null. */
  get handPoint(): { x: number; y: number } | null {
    if (!this.weapon) return null;
    return {
      x: this.character.x + this.sprite.x + this.weapon.x,
      y: this.character.y + this.sprite.y + this.weapon.y,
    };
  }

  /** 바라보는 쪽으로 기울어지다 쓰러진 모습으로 바뀌고, 바닥에 닿으며 출렁인다. 끝나면 resolve된다. */
  collapse(): Promise<void> {
    const { scene } = this.character;
    const direction = this.currentFacingLeft ? -1 : 1;

    scene.tweens.killTweensOf(this.sprite);
    this.sprite.setY(0);

    return playTweenChain(scene, {
      targets: this.sprite,
      tweens: [
        {
          angle: DEATH_SCENE.tipAngle * direction,
          scaleY: 0.92,
          duration: DEATH_SCENE.tipMs,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.setDead(true);
            this.renderCount();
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
    });
  }

  /**
   * 씬 시간으로 높이를 계산해 좌석을 다시 만들어도 움직임이 이어지게 한다. 쓰러진 캐릭터는 움직이지 않는다.
   * 마취된 캐릭터는 잠든 듯 멈추고 마취 아이콘만 둥실거린다.
   */
  bob(time: number) {
    if (this.dead) return;
    if (this.sedatedBadge.visible) {
      const { floatAmplitude, floatPeriodMs } = SEDATED_BADGE;
      const t = (time / floatPeriodMs) * Math.PI * 2;
      this.sprite.y = 0;
      this.sedatedBadge.y =
        this.sedatedBadgeY -
        floatAmplitude * (0.5 - 0.5 * Math.cos(t + this.bobPhase));
      return;
    }
    const t = (time / IDLE_BOB.periodMs) * Math.PI * 2;
    // 발이 땅 아래로 내려가지 않도록 0 ~ -amplitude 사이에서만 움직인다.
    this.sprite.y =
      -IDLE_BOB.amplitude * (0.5 - 0.5 * Math.cos(t + this.bobPhase));
  }

  /**
   * 무기를 들거나(null이면) 내려놓는다. 손은 망토색으로 칠하고 캐릭터 그림 앞에 그린다.
   * 몸 방향은 그대로 두어, 등 뒤를 겨눈 채 총을 내려놓아도 그 방향을 바라본다.
   */
  setArmed(weapon: Weapon | null) {
    if (weapon === (this.weapon?.kind ?? null)) return;

    this.weapon?.destroy();
    this.weapon = null;
    if (weapon) {
      this.weapon = new HeldWeapon(
        this.character.scene,
        weapon,
        this.cloakColor,
      );
      this.sprite.add(this.weapon);
    }
    this.face(this.currentFacingLeft);
  }

  /**
   * 총구를 대상(월드 좌표) 쪽으로 돌린다. 대상이 등 뒤에 있으면 몸을 돌려 겨누고,
   * null이면 원래 방향으로 총을 수평으로 든다.
   */
  aimAt(target: { x: number; y: number } | null) {
    if (!this.weapon) return;

    this.face(target ? target.x < this.character.x : this.facingLeft);
    // 몸을 돌리면 손 위치도 바뀌므로 돌린 뒤에 손 위치를 구한다.
    const hand = this.handPoint;
    this.weapon.turnTo(
      target && hand ? { x: target.x - hand.x, y: target.y - hand.y } : null,
    );
  }

  /** 반동으로 총구가 살짝 들리며 뒤로 밀렸다가 겨누던 자세로 돌아온다. 끝나면 resolve된다. */
  fire(): Promise<void> {
    return this.weapon?.fire() ?? Promise.resolve();
  }

  /** 든 무기가 투명한 상태에서 서서히 나타난다. 끝나면 resolve된다. */
  arm(): Promise<void> {
    return this.weapon?.fadeIn() ?? Promise.resolve();
  }

  /** 든 무기가 서서히 사라진 뒤 내려놓는다. 끝나면 resolve된다. */
  async disarm(): Promise<void> {
    if (!this.weapon) return;
    await this.weapon.fadeOut();
    this.setArmed(null);
  }

  /** 캐릭터 그림과 총(과 용의자 팻말·올가미·탐정 돋보기)이 바라보는 방향을 바꾼다. 좌석 배치(그루터기 위치)는 그대로 둔다. */
  private face(left: boolean) {
    this.currentFacingLeft = left;
    this.body.setFlipX(left);
    this.detail.setFlipX(left);
    this.weapon?.face(left);
    this.suspectSign?.face(left);
    this.lassoRope?.face(left);
    this.detectiveMark?.face(left);
  }

  /** 서 있는 그림과 쓰러진 그림(그림자 크기 포함)을 바꾼다. */
  private setDead(dead: boolean) {
    this.dead = dead;
    drawGroundShadow(
      this.characterShadow,
      dead ? GROUND_SHADOW.deadCharacter : GROUND_SHADOW.character,
    );
    this.body.setTexture(
      dead ? TEXTURES.villagerDeadBody : TEXTURES.villagerIdleBody,
    );
    this.detail.setTexture(
      dead ? TEXTURES.villagerDeadDetail : TEXTURES.villagerIdleDetail,
    );
  }
}

/** 원점 기준 바닥 그림자 타원을 다시 그린다. */
function drawGroundShadow(
  graphics: Phaser.GameObjects.Graphics,
  { y, width, height }: { y: number; width: number; height: number },
) {
  graphics
    .clear()
    .fillStyle(cssColor(GROUND_SHADOW.color), GROUND_SHADOW.alpha)
    .fillEllipse(0, y, width, height);
}

/** 캐릭터 발 기준의 캐릭터 영역. 왼쪽을 보면 좌우를 뒤집는다. */
function localCharacterBounds(facingLeft: boolean): Rect {
  return facingLeft ? mirrorRect(CHARACTER_BOUNDS) : CHARACTER_BOUNDS;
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
  const cloakColor = cssColor(`--cloak-${player.color}`);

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
