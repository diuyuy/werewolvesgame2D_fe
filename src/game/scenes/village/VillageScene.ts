import {
  GAME_EVENTS,
  REGISTRY_KEYS,
  RENDER_SCALE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type SettingsAnchor,
} from '@/game/bridge';
import { readSafeAreaInsets } from '@/lib/safe-area';
import type {
  DetectiveReveal,
  EngineerDetection,
  InformantReveal,
  InvestigationResult,
  PlayerId,
  PublicDeath,
} from '@/types/types';
import Phaser from 'phaser';
import { BGM, preloadVillageAssets, SOUNDS, TEXTURES } from './assets';
import {
  BGM_VOLUME,
  DEATH_SCENE,
  DETECTIVE_SCENE,
  ENGINEER_DEVICE,
  ENGINEER_SCENE,
  LASSO,
  MAYOR_INAUGURATION,
  PHASE_CLOCK,
  PHASE_START_AUTO_CLOSE_MS,
  PHASE_START_TITLES,
  ROLE_LIST,
  SETTINGS_BUTTON,
  SHOOTING_WEAPONS,
  SHOT_RESULT_WEAPONS,
  SHOT_SCENE,
  type Weapon,
} from './config';
import { center, type Rect } from './layout';
import { AimReticle } from './objects/AimReticle';
import {
  AnnouncementDialog,
  infectionNoticeContent,
  informantRevealContent,
  roleRevealContent,
  teamRevealContent,
  wizardShieldNoticeContent,
  type AnnouncementContent,
} from './objects/AnnouncementDialog';
import { playDeathEffect } from './objects/DeathEffect';
import { playHealEffect } from './objects/HealEffect';
import { playInfectionEffect } from './objects/InfectionEffect';
import { playMayorEffect } from './objects/MayorEffect';
import { NightOverlay } from './objects/NightOverlay';
import { PhaseClock } from './objects/PhaseClock';
import type { Proposer } from './objects/ProposalFlags';
import { playRevealEffect } from './objects/RevealEffect';
import { roleEntries, RoleList, teamEntries } from './objects/RoleList';
import { SeatView } from './objects/SeatView';
import { SettingsButton } from './objects/SettingsButton';
import { playWizardShieldEffect } from './objects/WizardShieldEffect';
import { playSfx } from './sound';
import { readVillageState } from './state';

/** 사격 페이즈의 사격자와 그가 드는 무기. */
interface Shooter {
  id: PlayerId;
  weapon: Weapon;
}

/** 제안받지 않은 좌석의 제안자 목록. */
const NO_PROPOSERS: Proposer[] = [];

/** 연출 도중 페이즈가 바뀌어 남은 단계를 건너뛸 때 던진다. */
class StaleSequenceError extends Error {}

export class VillageScene extends Phaser.Scene {
  private nightOverlay!: NightOverlay;
  private seatLayer!: Phaser.GameObjects.Container;
  private effectLayer!: Phaser.GameObjects.Container;
  private announcement!: AnnouncementDialog;
  private aimReticle!: AimReticle;
  private phaseClock!: PhaseClock;
  private settingsButton!: SettingsButton;
  /** 반복 재생 중인 배경음. 소리를 끈 설정이면 null. */
  private bgm: HTMLAudioElement | null = null;
  /** 배경음 음량 노드. Web Audio를 못 쓰는 환경이면 null이고 audio.volume으로 조절한다. */
  private bgmGain: GainNode | null = null;
  private teamList!: RoleList;
  private roleList!: RoleList;
  private seats = new Map<PlayerId, SeatView>();
  /** 지금 좌석에 무기를 든 모습으로 그려진 사격자. */
  private armedShooter: Shooter | null = null;
  /**
   * 사망 연출을 아직 보여 주지 않은 플레이어. 서버 상태에서는 이미 죽었어도
   * 연출 차례가 올 때까지 서 있는 모습으로 그린다.
   */
  private unrevealedDeathIds = new Set<PlayerId>();
  /**
   * 밤·투표·독재자 사격 결과에서 피격 연출을 마치고 쓰러지는 대신 총을 든 사냥꾼.
   * 사냥꾼 페이즈를 기다리는 동안 서 있는 모습으로 장총을 든다. 페이즈가 바뀌면 초기화한다.
   */
  private standingHunterId: PlayerId | null = null;
  /** 이번 결과 페이즈(밤·투표·사격 결과)의 연출을 이미 시작했는지. 페이즈가 바뀌면 초기화한다. */
  private resultPlayed = false;
  /** 페이즈가 바뀔 때마다 올린다. 시작할 때와 값이 다른 결과 연출은 더 이어 가지 않는다. */
  private sequenceId = 0;
  /**
   * 이번 사격 결과 페이즈에서 사격자가 총을 내려놓았는지. 그 전까지는 쏜 대상을 겨눈 모습으로 그린다.
   * 페이즈가 바뀌면 초기화한다.
   */
  private shotDisarmed = false;
  /**
   * 이번 사격 결과 페이즈에서 사격자가 마지막으로 겨눈 방향. 총을 내려놓은 뒤 좌석을 다시 만들어도
   * 그 방향을 바라보게 한다. 페이즈가 바뀌면 초기화한다.
   */
  private shotFacing: { id: PlayerId; facingLeft: boolean } | null = null;
  /** DICTATOR 페이즈에 들어설 때의 시장. 독재자 사격 결과에서 시장 취임 연출 전까지 이 시장에게 별을 띄운다. */
  private preShotMayorId: PlayerId | null = null;
  /**
   * 시장 취임 연출 차례가 오기 전까지 이름표에 별을 띄울 시장(없으면 null).
   * undefined면 서버 상태대로 띄운다. 페이즈가 바뀌면 초기화한다.
   */
  private heldMayorId: PlayerId | null | undefined = undefined;
  /**
   * 밀고자가 공개했지만 공개 연출 차례가 오지 않은 플레이어. 그동안은 머리 위에 직업 표시를 띄우지 않는다.
   * 페이즈가 바뀌면 비운다.
   */
  private unrevealedInformantIds = new Set<PlayerId>();
  /**
   * 공개 연출 차례가 오지 않은 탐정과 용의자. 그동안은 돋보기·용의자 팻말을 띄우지 않는다.
   * 페이즈가 바뀌면 비운다.
   */
  private unrevealedDetectiveIds = new Set<PlayerId>();
  private unrevealedSuspectIds = new Set<PlayerId>();
  /**
   * 올가미 연출 차례가 오지 않은 플레이어. 그동안은 밧줄을 두르지 않는다. 페이즈가 바뀌면 비운다.
   */
  private unrevealedLassoIds = new Set<PlayerId>();
  /** 이번 DAY 페이즈에 올가미 연출을 이미 시작했는지. 페이즈가 바뀌면 초기화한다. */
  private lassoPlayed = false;
  /** 이번 페이즈 시작 알림창이 닫히면 resolve된다. 알림창이 없는 페이즈면 바로 resolve된다. */
  private phaseStartClosed: Promise<void> = Promise.resolve();
  /** 이번 DAY_ANNOUNCE 연출에서 엔지니어 장비를 보여 줄 차례가 왔는지. 페이즈가 바뀌면 초기화한다. */
  private devicesRevealed = false;
  /** 이번 ROLE_REVEAL 페이즈에 내 직업을 이미 알렸는지. 페이즈가 바뀌면 초기화한다. */
  private roleRevealPlayed = false;
  /** 내 직업 알림창이 열려 있는지. ROLE_REVEAL이 끝나면 누르지 않았어도 닫는다. */
  private roleRevealOpen = false;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    .matches;

  constructor() {
    super('VillageScene');
  }

  preload() {
    preloadVillageAssets(this.load);
  }

  create() {
    // 캔버스는 RENDER_SCALE배 크기이므로 카메라를 그만큼 확대해 월드 전체를 맞춘다.
    // 사망 연출로 확대·이동해도 월드 밖이 보이지 않도록 경계를 둔다.
    this.cameras.main
      .setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
      .setZoom(RENDER_SCALE)
      .centerOn(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);

    this.add.image(0, 0, TEXTURES.background).setOrigin(0);
    // 좌석(캐릭터·이름표)은 밤에도 잘 보이도록 밤 연출 위에 그린다.
    this.nightOverlay = new NightOverlay(this);
    this.seatLayer = this.add.container();
    this.effectLayer = this.add.container();
    this.aimReticle = new AimReticle(this, this.reducedMotion);
    // 알림창은 모든 오브젝트 위에 띄운다.
    this.announcement = new AnnouncementDialog(this, this.reducedMotion);
    this.createHud();

    this.buildSeats();
    // 재접속 등으로 DAY 도중에 씬을 만들면 장비를 연출 없이 바로 보여 준다.
    this.updateDevices(false);
    this.applyTimeOfDay(false);
    this.phaseClock.setPhase(readVillageState(this.registry).phase);
    this.phaseClock.setEndsAt(readVillageState(this.registry).phaseEndsAt);
    // 게임 시작 직후 씬이 만들어지는 동안 이미 ROLE_REVEAL이 되었을 수 있다.
    this.playRoleReveal();
    this.playBgm();

    // 처음 set되는 키는 setdata, 이후 값 변경은 changedata로 들어온다.
    this.registry.events.on('setdata', this.handleRegistryChange, this);
    this.registry.events.on('changedata', this.handleRegistryChange, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layoutHud, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.registry.events.off('setdata', this.handleRegistryChange, this);
      this.registry.events.off('changedata', this.handleRegistryChange, this);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layoutHud, this);
      this.stopBgm();
    });
  }

  /**
   * 타이머처럼 화면에 고정되는 HUD는 별도 카메라로 그려 사망 연출의 확대·이동에 휩쓸리지 않게 한다.
   * HUD 카메라는 지금까지 씬에 추가된 오브젝트를 모두 무시하므로, 월드 오브젝트는 그 전에 만들어야 한다.
   * (좌석·연출은 각 레이어 컨테이너 안에 추가되므로 레이어만 무시하면 된다.)
   */
  private createHud() {
    const worldObjects = [...this.children.list];
    this.phaseClock = new PhaseClock(this);
    this.settingsButton = new SettingsButton(
      this,
      this.phaseClock.plateHeight - PHASE_CLOCK.shadow,
      () => {
        this.game.events.emit(GAME_EVENTS.settingsClick, this.settingsAnchor());
      },
    );
    this.teamList = this.createTeamList();
    this.roleList = this.createRoleList();

    this.cameras.main.ignore([
      this.phaseClock,
      this.settingsButton,
      this.teamList,
      this.roleList,
    ]);
    this.cameras
      .add(0, 0, this.scale.width, this.scale.height)
      .setZoom(RENDER_SCALE)
      .centerOn(WORLD_WIDTH / 2, WORLD_HEIGHT / 2)
      .ignore(worldObjects);

    this.layoutHud();
  }

  /**
   * 화면 비율이 월드와 달라 가장자리가 잘려도(ENVELOP) 타이머가 보이도록,
   * 실제로 보이는 영역의 오른쪽 위 끝 기준으로 놓는다.
   * 가운데 위는 맨 위 좌석의 이름표와 겹치므로 오른쪽 모서리에 둔다.
   * 설정 버튼은 오른쪽 끝에 두고 타이머는 그 왼쪽에 둔다. 타이머가 숨어도 설정 버튼 자리는 그대로다.
   * 진영 목록은 같은 이유로 보이는 영역의 왼쪽 위 끝에 놓는다.
   * 직업 목록은 보이는 영역의 왼쪽 끝, 세로 가운데에 놓되 진영 목록과 겹치지 않게 그 아래로 민다.
   * 노치·상태바에 가려지는 가장자리(safe-area)는 보이지 않는 영역으로 친다.
   */
  private layoutHud() {
    const { displaySize, parentSize } = this.scale;
    const safe = readSafeAreaInsets();
    const croppedHeight = Math.max(0, displaySize.height - parentSize.height);
    const croppedWidth = Math.max(0, displaySize.width - parentSize.width);
    const visibleTop =
      displaySize.height > 0
        ? ((croppedHeight / 2 + safe.top) / displaySize.height) * WORLD_HEIGHT
        : 0;
    const visibleLeft =
      displaySize.width > 0
        ? ((croppedWidth / 2 + safe.left) / displaySize.width) * WORLD_WIDTH
        : 0;
    const visibleRight =
      displaySize.width > 0
        ? WORLD_WIDTH -
          ((croppedWidth / 2 + safe.right) / displaySize.width) * WORLD_WIDTH
        : WORLD_WIDTH;

    const buttonLeft =
      visibleRight - PHASE_CLOCK.right - this.settingsButton.plateWidth;
    this.settingsButton.setPosition(
      buttonLeft + this.settingsButton.plateWidth / 2,
      visibleTop + PHASE_CLOCK.top + this.settingsButton.plateHeight / 2,
    );
    const clockLeft =
      buttonLeft - SETTINGS_BUTTON.gap - this.phaseClock.plateWidth;
    this.phaseClock.setPosition(
      clockLeft + this.phaseClock.plateWidth / 2,
      visibleTop + PHASE_CLOCK.top + this.phaseClock.plateHeight / 2,
    );
    const listX = visibleLeft + ROLE_LIST.left + ROLE_LIST.size / 2;
    const teamTop = visibleTop + PHASE_CLOCK.top;
    this.teamList.setPosition(listX, teamTop);
    this.roleList.setPosition(
      listX,
      Math.max(
        (WORLD_HEIGHT - this.roleList.listHeight) / 2,
        teamTop + this.teamList.listHeight + ROLE_LIST.listGap,
      ),
    );
  }

  /**
   * 설정 버튼의 아래 끝·오른쪽 끝을 게임 컨테이너 기준 CSS px로 바꾼다.
   * 캔버스는 컨테이너를 꽉 채우도록 확대된 뒤 가운데 맞춤으로 잘리므로 잘린 만큼 빼 준다.
   */
  private settingsAnchor(): SettingsAnchor {
    const { displaySize, parentSize } = this.scale;
    const croppedHeight = Math.max(0, displaySize.height - parentSize.height);
    const croppedWidth = Math.max(0, displaySize.width - parentSize.width);
    const { x, y, plateWidth, plateHeight } = this.settingsButton;
    // 원점은 그림자를 뺀 판의 가운데이므로, 아래 끝은 그림자만큼 더 내려간다.
    const bottom =
      y + (plateHeight - PHASE_CLOCK.shadow) / 2 + PHASE_CLOCK.shadow;
    const right = x + plateWidth / 2;

    return {
      top: (bottom / WORLD_HEIGHT) * displaySize.height - croppedHeight / 2,
      right:
        parentSize.width -
        ((right / WORLD_WIDTH) * displaySize.width - croppedWidth / 2),
    };
  }

  /**
   * 진영 목록은 접지 않고 늘 펼쳐 둔다.
   * 아래로 띄우는 팝오버가 직업 목록에 가려지지 않도록 그 위에 그린다.
   */
  private createTeamList() {
    return new RoleList(this, {
      entries: teamEntries(readVillageState(this.registry)),
      rows: 1,
      popover: 'below',
    }).setDepth(1);
  }

  private createRoleList() {
    return new RoleList(this, {
      label: '역할 열람',
      entries: roleEntries(readVillageState(this.registry)),
      rows: ROLE_LIST.rows,
      popover: 'right',
    });
  }

  /**
   * 직업 구성·인원·생존 인원·내 직업이 바뀌면 진영·직업 목록을 새로 만든다. 월드 카메라가 무시하도록 만든 직후에 지정한다.
   * (HUD 카메라는 월드 오브젝트만 무시하므로 새 목록은 그대로 보인다.)
   * 직업 목록을 접어 둔 상태는 새 목록에도 이어 간다.
   */
  private rebuildRoleLists() {
    const roleExpanded = this.roleList.isExpanded;
    this.teamList.destroy();
    this.roleList.destroy();
    this.teamList = this.createTeamList();
    this.roleList = this.createRoleList();
    this.roleList.setExpanded(roleExpanded);
    this.cameras.main.ignore([this.teamList, this.roleList]);
    this.layoutHud();
  }

  /**
   * 배경음을 반복 재생한다. 용량이 커서 한 번에 디코딩해 메모리에 올리지 않고 audio 요소로 스트리밍한다.
   * Web Audio를 쓸 수 있으면 사운드 매니저의 출력에 연결해, iOS에서도 음량이 조절되고 전체 음량이 함께 곱해지게 한다.
   * 게임이 끝나 씬이 사라지면 함께 멈춘다.
   */
  private playBgm() {
    if (this.sound instanceof Phaser.Sound.NoAudioSoundManager) return;
    const audio = new Audio(BGM.url);
    audio.loop = true;
    this.bgm = audio;
    if (this.sound instanceof Phaser.Sound.WebAudioSoundManager) {
      const { context, destination } = this.sound;
      this.bgmGain = context.createGain();
      context
        .createMediaElementSource(audio)
        .connect(this.bgmGain)
        .connect(destination);
    }
    this.applyVolume();
    // 자동재생 정책에 막히면 사용자가 화면을 조작해 사운드가 풀릴 때 다시 시도한다.
    audio.play().catch(() => {
      this.sound.once(Phaser.Sound.Events.UNLOCKED, () => {
        this.bgm?.play().catch(() => {});
      });
    });
  }

  private stopBgm() {
    if (!this.bgm) return;
    this.bgm.pause();
    // src를 비워야 브라우저가 남은 스트리밍 연결을 끊는다.
    this.bgm.removeAttribute('src');
    this.bgm.load();
    this.bgmGain?.disconnect();
    this.bgm = null;
    this.bgmGain = null;
  }

  /**
   * 사용자가 설정한 음량을 적용한다. 전체 음량은 사운드 매니저에 걸어 배경음·효과음 모두에 곱해지게 한다.
   * 효과음 음량은 재생할 때마다 playSfx가 읽는다.
   */
  private applyVolume() {
    const { volume } = readVillageState(this.registry);
    this.sound.volume = volume.master;
    const bgmVolume = BGM_VOLUME * volume.bgm;
    if (this.bgmGain) {
      this.bgmGain.gain.value = bgmVolume;
    } else if (this.bgm) {
      // 사운드 매니저를 거치지 않으므로 전체 음량을 직접 곱한다.
      this.bgm.volume = volume.master * bgmVolume;
    }
  }

  /** 화면 가운데에 알림창을 띄운다. 닫히면 resolve된다. */
  announce(content: AnnouncementContent) {
    return this.announcement.show(content);
  }

  update(time: number) {
    this.phaseClock.tick(Date.now());
    if (this.reducedMotion) return;
    this.seats.forEach((seat) => seat.bob(time));
  }

  /** 좌석 구성이 바뀔 때만 다시 만들고, 투표·선택 상태는 기존 오브젝트를 갱신한다. */
  private handleRegistryChange(_parent: unknown, key: string) {
    if (
      key === REGISTRY_KEYS.players ||
      key === REGISTRY_KEYS.shooterId ||
      key === REGISTRY_KEYS.targetIds
    ) {
      this.buildSeats();
      if (key === REGISTRY_KEYS.players) {
        this.updateDevices(false);
        void this.playMayorResult();
        void this.playMayorSuccessionResult();
        this.playRoleReveal();
      }
    } else if (key === REGISTRY_KEYS.phase) {
      const hadUnrevealedDeaths = this.unrevealedDeathIds.size > 0;
      const hadShotOverrides =
        this.shotFacing !== null || this.heldMayorId !== undefined;
      this.roleRevealPlayed = false;
      if (this.roleRevealOpen) this.announcement.close();
      this.cancelSequence();
      this.applyTimeOfDay(true);
      this.phaseClock.setPhase(readVillageState(this.registry).phase);
      this.shotDisarmed = false;
      const { phase, players } = readVillageState(this.registry);
      if (phase === 'DICTATOR') {
        this.preShotMayorId =
          players.find(({ isMayor }) => isMayor)?.id ?? null;
      }
      // 사격자 모습이 바뀌거나 연출하지 못한 사망자를 쓰러진 모습으로 바꿔야 할 때,
      // 사격 결과에서 겨눈 방향을 바라보던 사격자를 좌석 방향으로 되돌리거나 미뤄 둔 시장 별을 띄워야 할 때만 좌석을 다시 만든다.
      // 진행 중인 쓰러짐 애니메이션이 끊기지 않도록 그 밖에는 기존 좌석을 갱신한다.
      const shooter = this.activeShooter();
      if (
        hadUnrevealedDeaths ||
        hadShotOverrides ||
        shooter?.id !== this.armedShooter?.id ||
        shooter?.weapon !== this.armedShooter?.weapon
      ) {
        this.buildSeats();
      } else {
        this.updateSeats();
      }
      this.updateDevices(true);
      this.playRoleReveal();
      this.playPhaseStart();
      void this.playLasso();
      void this.playMayorResult();
      void this.playMayorSuccessionResult();
      void this.playNightResult();
      void this.playVoteResult();
      void this.playShotResult();
      void this.playDayAnnounce();
    } else if (
      key === REGISTRY_KEYS.myId ||
      key === REGISTRY_KEYS.myTeam ||
      key === REGISTRY_KEYS.myRole
    ) {
      if (key !== REGISTRY_KEYS.myId) this.rebuildRoleLists();
      this.playRoleReveal();
    } else if (key === REGISTRY_KEYS.lastNightResult) {
      void this.playNightResult();
    } else if (key === REGISTRY_KEYS.lastVoteResult) {
      void this.playVoteResult();
    } else if (key === REGISTRY_KEYS.lastShotResult) {
      void this.playShotResult();
    } else if (key === REGISTRY_KEYS.mayorSuccessorId) {
      void this.playMayorSuccessionResult();
    } else if (key === REGISTRY_KEYS.engineerDetections) {
      void this.playDayAnnounce();
      this.updateDevices(true);
    } else if (key === REGISTRY_KEYS.lassoedIds) {
      void this.playLasso();
      this.updateSeats();
    } else if (key === REGISTRY_KEYS.wizardShieldNotice) {
      void this.playDayAnnounce();
    } else if (
      key === REGISTRY_KEYS.infectionNotice ||
      key === REGISTRY_KEYS.informantReveals ||
      key === REGISTRY_KEYS.detectiveReveals
    ) {
      void this.playDayAnnounce();
      this.updateSeats();
    } else if (
      key === REGISTRY_KEYS.gameRoles ||
      key === REGISTRY_KEYS.teamCounts ||
      key === REGISTRY_KEYS.aliveTeamCounts
    ) {
      this.rebuildRoleLists();
    } else if (key === REGISTRY_KEYS.phaseEndsAt) {
      this.phaseClock.setEndsAt(readVillageState(this.registry).phaseEndsAt);
    } else if (key === REGISTRY_KEYS.volume) {
      this.applyVolume();
    } else {
      this.updateSeats();
    }
  }

  /** 페이즈가 WOLF_VOTE / NIGHT_ABILITY면 밤 연출을 서서히 켜고, 아니면 끈다. */
  private applyTimeOfDay(animate: boolean) {
    const { phase } = readVillageState(this.registry);
    this.nightOverlay.setNight(
      phase === 'WOLF_VOTE' || phase === 'NIGHT_ABILITY',
      animate && !this.reducedMotion,
    );
  }

  /**
   * ROLE_REVEAL 페이즈에 내 진영과 직업을 알린다. 누를 때까지 열어 두고, 페이즈가 끝나면 닫는다.
   * 페이즈와 내 정보 중 어느 쪽이 먼저 들어와도 둘 다 갖춰지면 한 번만 띄운다.
   * 타이머는 숨기지 않아 남은 시간을 볼 수 있게 한다.
   */
  private playRoleReveal() {
    const { phase, players, myId, myTeam, myRole, knownWolfIds } =
      readVillageState(this.registry);
    if (phase !== 'ROLE_REVEAL' || !myTeam || this.roleRevealPlayed) return;

    this.roleRevealPlayed = true;
    this.roleRevealOpen = true;
    void this.announce(
      roleRevealContent({
        player: players.find(({ id }) => id === myId),
        team: myTeam,
        role: myRole,
        hasWolfAllies: knownWolfIds.some((id) => id !== myId),
      }),
    ).then(() => {
      this.roleRevealOpen = false;
    });
  }

  /** 시장 선거·낮 투표·밤·사냥꾼·독재자 사격 페이즈에 들어서면 페이즈가 시작되었음을 알린다. */
  private playPhaseStart() {
    const { phase } = readVillageState(this.registry);
    const title = phase ? PHASE_START_TITLES[phase] : undefined;
    if (!title) {
      this.phaseStartClosed = Promise.resolve();
      return;
    }

    this.phaseStartClosed = this.announce({
      title,
      autoCloseMs: PHASE_START_AUTO_CLOSE_MS,
    });
  }

  /**
   * DAY 페이즈에 낮 투표 시작 알림창이 닫히면 올가미에 묶인 플레이어에게 올가미가 날아와 몸통에 감긴다.
   * 연출 중에도 투표할 수 있도록 결과 연출처럼 타이머를 숨기거나 카메라를 당기지 않는다.
   * 페이즈와 올가미 대상 중 어느 쪽이 먼저 들어와도 둘 다 갖춰지면 한 번만 시작한다.
   */
  private async playLasso() {
    const { phase, lassoedIds } = readVillageState(this.registry);
    if (phase !== 'DAY' || lassoedIds.length === 0 || this.lassoPlayed) return;

    this.lassoPlayed = true;
    if (this.reducedMotion) return;

    const id = this.sequenceId;
    lassoedIds.forEach((playerId) => this.unrevealedLassoIds.add(playerId));
    this.updateSeats();
    await this.phaseStartClosed;
    await this.wait(LASSO.delayMs);
    // 그동안 페이즈가 바뀌었으면 cancelSequence가 이미 목록을 비웠다.
    if (id !== this.sequenceId) return;

    this.unrevealedLassoIds.clear();
    this.updateSeats();
    // 밧줄을 두르는 동안 좌석이 다시 만들어졌을 수 있으므로 좌석은 지금 찾는다.
    await Promise.all(
      lassoedIds.map((playerId) => this.seats.get(playerId)?.throwLasso()),
    );
  }

  /**
   * MAYOR_RESULT 페이즈에 선출된 시장을 알린다.
   * 페이즈와 시장이 정해진 플레이어 목록 중 어느 쪽이 먼저 들어와도 둘 다 갖춰지면 한 번만 시작한다.
   */
  private async playMayorResult() {
    const { phase, players } = readVillageState(this.registry);
    const mayor = players.find(({ isMayor }) => isMayor);
    if (phase !== 'MAYOR_RESULT' || !mayor || this.resultPlayed) return;

    await this.runSequence(async () => {
      await this.step(
        this.announce({ title: `${mayor.nickname}님이 시장이 되었습니다.` }),
      );
    });
  }

  /**
   * MAYOR_SUCCESSION_RESULT 페이즈에 이전 시장이 지명한 새 시장을 알린다.
   * 직접 지명했는지 랜덤 지명인지는 구분하지 않는다.
   * 페이즈와 지명 결과 중 어느 쪽이 먼저 들어와도 둘 다 갖춰지면 한 번만 시작한다.
   */
  private async playMayorSuccessionResult() {
    const { phase, players, mayorSuccessorId } = readVillageState(
      this.registry,
    );
    const successor = players.find(({ id }) => id === mayorSuccessorId);
    if (phase !== 'MAYOR_SUCCESSION_RESULT' || !successor || this.resultPlayed)
      return;

    await this.runSequence(async () => {
      await this.step(
        this.announce({
          title: `${successor.nickname}님이 새 시장이 되었습니다.`,
        }),
      );
    });
  }

  /**
   * NIGHT_RESULT 페이즈에 지난밤 치료된 플레이어, 사망자를 차례로 한 명씩 보여 준다.
   * 사망자가 없어도 따로 알리지 않는다. 마법사 보호·감염은 DAY_ANNOUNCE에서 알린다.
   * 페이즈와 밤 결과 중 어느 쪽이 먼저 들어와도 둘 다 갖춰지면 한 번만 시작한다.
   */
  private async playNightResult() {
    const { phase, lastNightResult } = readVillageState(this.registry);
    if (phase !== 'NIGHT_RESULT' || !lastNightResult || this.resultPlayed)
      return;

    const { lastNightDeaths, protectedId, healedIds } = lastNightResult;
    lastNightDeaths.forEach(({ playerId }) =>
      this.unrevealedDeathIds.add(playerId),
    );
    this.buildSeats();

    // 의사 치료와 회복의 물약이 같은 사람을 살렸으면 한 번만 보여 준다.
    const savedIds = new Set(
      protectedId ? [protectedId, ...healedIds] : healedIds,
    );
    // 사냥꾼은 쓰러지지 않고 총을 든 채 사냥꾼 페이즈로 이어지므로 맨 마지막에 보여 준다.
    const deaths = [
      ...lastNightDeaths.filter(({ isHunter }) => !isHunter),
      ...lastNightDeaths.filter(({ isHunter }) => isHunter),
    ];

    await this.runSequence(async () => {
      for (const playerId of savedIds) {
        await this.playHeal(playerId);
      }
      for (const death of deaths) {
        await this.playDeath(death);
      }
    });
  }

  /**
   * VOTE_RESULT 페이즈에 처형자의 사망 연출 후 진영을 알리고, 처형자가 없으면 그 사실을 알린다.
   * 페이즈와 투표 결과 중 어느 쪽이 먼저 들어와도 둘 다 갖춰지면 한 번만 시작한다.
   */
  private async playVoteResult() {
    const { phase, lastVoteResult } = readVillageState(this.registry);
    if (phase !== 'VOTE_RESULT' || !lastVoteResult || this.resultPlayed) return;

    const { killed } = lastVoteResult;
    if (killed) {
      this.unrevealedDeathIds.add(killed.playerId);
      this.buildSeats();
    }

    await this.runSequence(async () => {
      if (killed) {
        await this.playDeath(killed);
      } else {
        await this.step(
          this.announce({ title: '아무도 처형되지 않았습니다.' }),
        );
      }
    });
  }

  /**
   * HUNTER_RESULT 페이즈에 사격 → 피격 → 사격자 사망을 보여 준 뒤 사격당한 대상의 진영을 알린다.
   * DICTATOR_RESULT 페이즈에는 사격 → 피격 → 사격당한 대상의 진영 공개 뒤에 역효과 또는 시장 취임을 보여 준다.
   * 페이즈와 사격 결과 중 어느 쪽이 먼저 들어와도 둘 다 갖춰지면 한 번만 시작한다.
   */
  private async playShotResult() {
    const { phase, lastShotResult, players } = readVillageState(this.registry);
    const weapon = phase ? SHOT_RESULT_WEAPONS[phase] : undefined;
    if (!weapon || !lastShotResult || this.resultPlayed) return;

    const { shooterId, targetId, deaths } = lastShotResult;
    const backfire = deaths.find(({ playerId }) => playerId === shooterId);
    const hits = deaths.filter(({ playerId }) => playerId !== shooterId);
    const revealFirst = phase === 'DICTATOR_RESULT';
    // 이미 죽은 사냥꾼, 역효과로 죽는 독재자도 쓰러질 차례까지 서 있는 모습으로 그린다.
    const revealIds = [shooterId, ...deaths.map(({ playerId }) => playerId)];
    revealIds.forEach((id) => this.unrevealedDeathIds.add(id));
    // 사격에 성공해 시장이 된 독재자는 취임 연출 전까지 별을 띄우지 않고 이전 시장의 별을 그대로 둔다.
    const crowned =
      phase === 'DICTATOR_RESULT' &&
      !backfire &&
      !!players.find(({ id }) => id === shooterId)?.isMayor;
    if (crowned) this.heldMayorId = this.preShotMayorId;
    this.buildSeats();

    await this.runSequence(async () => {
      if (!this.reducedMotion)
        await this.playShotHits(shooterId, targetId, hits);

      // 독재자에게 맞은 사냥꾼은 쓰러지지 않고 총을 든 채 사냥꾼 페이즈를 기다린다.
      const hunterHit = hits.find(({ isHunter }) => isHunter);
      if (hunterHit) this.standingHunterId = hunterHit.playerId;
      // 진영 공개 도중 좌석을 다시 만들어도 쓰러진 피격자는 쓰러진 모습으로 그린다.
      hits.forEach(({ playerId }) => this.unrevealedDeathIds.delete(playerId));

      if (revealFirst) await this.announceShotDeaths(hits);
      if (!this.reducedMotion) {
        await this.playShooterAftermath(shooterId, backfire);
      }
      // 총을 내려놓은 사격자가 새 좌석에서도 마지막으로 겨눈 방향을 바라보게 한다.
      const shooterSeat = this.seats.get(shooterId);
      if (shooterSeat) {
        this.shotFacing = {
          id: shooterId,
          facingLeft: shooterSeat.isFacingLeft,
        };
      }
      this.shotDisarmed = true;
      revealIds.forEach((id) => this.unrevealedDeathIds.delete(id));
      this.buildSeats();

      if (crowned) await this.playMayorInauguration(shooterId);
      if (!revealFirst) await this.announceShotDeaths(hits);
    });
  }

  /**
   * 사격에 맞아 죽은 대상의 진영을 차례로 알린다.
   * 블라인드 모드면 진영을 알 수 없으므로 알리지 않는다.
   * 역효과로 죽은 독재자는 사격 페이즈에서 이미 정체가 드러났으므로 hits에 넣지 않는다.
   * 사냥꾼은 밤 사망과 같이 사냥꾼 페이즈를 기다리므로 알리지 않는다.
   */
  private async announceShotDeaths(hits: PublicDeath[]) {
    const { players } = readVillageState(this.registry);
    for (const { playerId, team, independentRole, isHunter } of hits) {
      const player = players.find(({ id }) => id === playerId);
      if (player && team && !isHunter) {
        await this.step(
          this.announce(teamRevealContent(player, team, independentRole)),
        );
      }
    }
  }

  /**
   * DAY_ANNOUNCE 페이즈에 마법사 보호 → 감염 공지 → 밀고자 공개(차례로) → 엔지니어 감지 결과 → 탐정 공개(차례로)를 보여 준다.
   * 페이즈와 공개 내용 중 어느 쪽이 먼저 들어와도 둘 다 갖춰지면 한 번만 시작한다.
   */
  private async playDayAnnounce() {
    const {
      phase,
      wizardShieldNotice,
      infectionNotice,
      informantReveals,
      engineerDetections,
      detectiveReveals,
    } = readVillageState(this.registry);
    const hasNews =
      wizardShieldNotice ||
      infectionNotice ||
      informantReveals.length > 0 ||
      engineerDetections.length > 0 ||
      detectiveReveals.length > 0;
    if (phase !== 'DAY_ANNOUNCE' || !hasNews || this.resultPlayed) return;

    informantReveals.forEach(({ targetId }) =>
      this.unrevealedInformantIds.add(targetId),
    );
    detectiveReveals.forEach(({ detectiveId, suspectIds }) => {
      this.unrevealedDetectiveIds.add(detectiveId);
      suspectIds.forEach((id) => this.unrevealedSuspectIds.add(id));
    });
    this.updateSeats();
    // 엔지니어 장비는 게임당 하나뿐이다.
    const [detection] = engineerDetections;

    await this.runSequence(async () => {
      if (wizardShieldNotice) await this.playWizardShield();
      if (infectionNotice) await this.playInfection();
      for (const reveal of informantReveals) {
        await this.playInformantReveal(reveal);
      }
      if (detection) await this.playEngineerDetection(detection);
      for (const reveal of detectiveReveals) {
        await this.playDetectiveReveal(reveal);
      }
    });
  }

  /** 마을 전체에서 붉은 섬광이 파란 결계에 막혀 부서진 뒤, 마법사가 공격을 막아냈음을 알린다. */
  private async playWizardShield() {
    if (!this.reducedMotion) {
      await this.step(playWizardShieldEffect(this.effectLayer));
    }
    await this.step(this.announce(wizardShieldNoticeContent()));
  }

  /** 마을 전체에 붉은 안개를 깔았다 걷은 뒤, 누군가 감염되었음을 알린다. */
  private async playInfection() {
    if (!this.reducedMotion) {
      await this.step(playInfectionEffect(this.effectLayer));
    }
    await this.step(this.announce(infectionNoticeContent()));
  }

  /**
   * 밀고자가 공개한 플레이어에게 카메라를 당겨 빛기둥을 비추고, 빛이 다 밝아지면 머리 위에 직업 표시를 띄운다.
   * 카메라를 되돌린 뒤 진영과 직업을 알린다.
   */
  private async playInformantReveal({ targetId, team, role }: InformantReveal) {
    const seat = this.seats.get(targetId);
    const player = readVillageState(this.registry).players.find(
      ({ id }) => id === targetId,
    );

    if (seat && !this.reducedMotion) {
      const bounds = seat.characterBounds;
      await this.step(this.focusOn(bounds));
      await this.step(
        playRevealEffect(this.effectLayer, bounds, () =>
          this.showInformantReveal(targetId),
        ),
      );
      await this.step(this.wait(DEATH_SCENE.holdMs));
      // 알림창은 월드 가운데에 그려지므로 카메라를 되돌린 뒤에 띄운다.
      await this.step(this.resetCamera());
    }
    this.showInformantReveal(targetId);

    if (player) {
      await this.step(
        this.announce(informantRevealContent(player, { team, role })),
      );
    }
  }

  private showInformantReveal(playerId: PlayerId) {
    if (!this.unrevealedInformantIds.delete(playerId)) return;
    this.updateSeats();
  }

  /**
   * 엔지니어 장비를 단 플레이어에게 카메라를 당겨 장비가 떨어지는 모습과 불빛을 보여 주고 카메라를 되돌린다.
   * 알림창은 띄우지 않는다. 능력 사용 여부는 장비 불빛으로만 보여 준다.
   */
  private async playEngineerDetection({ targetId }: EngineerDetection) {
    const seat = this.seats.get(targetId);

    if (seat && !this.reducedMotion) {
      await this.step(this.focusOn(seat.seatBounds));
      this.devicesRevealed = true;
      this.updateDevices(true);
      await this.step(
        this.wait(ENGINEER_DEVICE.dropMs + ENGINEER_SCENE.holdMs),
      );
      await this.step(this.resetCamera());
    }
    this.devicesRevealed = true;
    this.updateDevices(true);
  }

  /**
   * 탐정에게 카메라를 당겨 머리 위에 돋보기를 띄운 뒤, 확대한 채로 용의자에게 한 명씩 카메라를 옮기며
   * 몸통에 "용의자" 팻말을 붙이고 카메라를 되돌린다. 알림창은 띄우지 않는다.
   * 용의자는 서버가 보낸 순서 그대로 보여 준다.
   */
  private async playDetectiveReveal({
    detectiveId,
    suspectIds,
  }: DetectiveReveal) {
    const animate = !this.reducedMotion;
    const detective = this.seats.get(detectiveId);

    if (detective && animate) {
      await this.step(this.focusOn(detective.characterBounds));
    }
    this.unrevealedDetectiveIds.delete(detectiveId);
    this.updateSeats();
    if (detective && animate) {
      // 돋보기를 띄우는 동안 좌석이 다시 만들어졌을 수 있으므로 좌석은 지금 찾는다.
      await this.step(
        this.seats.get(detectiveId)?.popDetectiveMark() ?? Promise.resolve(),
      );
      await this.step(this.wait(DETECTIVE_SCENE.markHoldMs));
    }

    for (const suspectId of suspectIds) {
      const seat = this.seats.get(suspectId);
      if (seat && animate) {
        await this.step(
          this.focusOn(seat.characterBounds, DETECTIVE_SCENE.panMs),
        );
        await this.step(this.wait(DETECTIVE_SCENE.signDelayMs));
      }
      this.unrevealedSuspectIds.delete(suspectId);
      this.updateSeats();
      if (seat && animate) {
        await this.step(
          this.seats.get(suspectId)?.slapSuspectSign() ?? Promise.resolve(),
        );
        await this.step(this.wait(DETECTIVE_SCENE.signHoldMs));
      }
    }

    if (animate) await this.step(this.resetCamera());
  }

  /**
   * 결과 연출을 이번 페이즈에 한 번만 시작하고, 끝날 때까지(진영 알림 포함) 타이머를 숨긴다.
   * (결과 페이즈에는 연출이 끝나도 PhaseClock이 페이즈 내내 타이머를 숨긴다.)
   * 도중에 페이즈가 바뀌면 남은 단계를 건너뛴다. 연출이 남긴 상태는 cancelSequence가 되돌린다.
   */
  private async runSequence(sequence: () => Promise<void>) {
    const id = this.sequenceId;
    this.resultPlayed = true;
    this.phaseClock.setSuppressed(true);
    try {
      await sequence();
    } catch (error) {
      if (!(error instanceof StaleSequenceError)) throw error;
    } finally {
      if (id === this.sequenceId) this.phaseClock.setSuppressed(false);
    }
  }

  /** 연출 단계 하나를 기다린다. 그동안 페이즈가 바뀌었으면 연출을 멈춘다. */
  private async step<T>(promise: Promise<T>) {
    const id = this.sequenceId;
    const result = await promise;
    if (id !== this.sequenceId) throw new StaleSequenceError();
    return result;
  }

  /**
   * 진행 중인 결과 연출을 멈추고 연출이 바꿔 둔 카메라·타이머를 되돌린다.
   * 아직 연출하지 못한 사망자는 바로 쓰러진 모습으로, 밀고자 공개 대상은 바로 직업 표시를 띄운 모습으로,
   * 탐정·용의자는 바로 돋보기·팻말을 단 모습으로, 올가미 대상은 바로 밧줄을 두른 모습으로 그리도록 목록을 비운다.
   * 이미 띄운 알림창은 스스로 줄을 세우므로 그대로 둔다.
   */
  private cancelSequence() {
    this.sequenceId += 1;
    this.resultPlayed = false;
    this.unrevealedDeathIds.clear();
    this.unrevealedInformantIds.clear();
    this.unrevealedDetectiveIds.clear();
    this.unrevealedSuspectIds.clear();
    this.unrevealedLassoIds.clear();
    this.lassoPlayed = false;
    this.devicesRevealed = false;
    this.standingHunterId = null;
    this.shotFacing = null;
    this.heldMayorId = undefined;
    this.phaseClock.setSuppressed(false);

    const camera = this.cameras.main;
    camera.resetFX();
    camera.zoomEffect.reset();
    camera.setZoom(RENDER_SCALE).centerOn(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);
  }

  /**
   * 카메라를 당기지 않고 제자리에서 사격 반동과 대상의 피격 효과(화면 흔들림 포함)를 함께 보여 준다.
   * 독재자에게 맞은 사냥꾼은 쓰러지는 대신 장총을 든다.
   */
  private async playShotHits(
    shooterId: PlayerId,
    targetId: PlayerId | null,
    hits: PublicDeath[],
  ) {
    // 누구를 겨눴는지 보이도록 잠시 겨눈 채 머문다.
    // 그동안 좌석이 다시 만들어질 수 있으므로 좌석은 그 뒤에 찾는다.
    await this.step(this.wait(SHOT_SCENE.aimHoldMs));
    const shooter = this.seats.get(shooterId);

    if (targetId) {
      playSfx(this, SOUNDS.gunshot);
      await Promise.all([
        shooter?.fire(),
        ...hits.map(async ({ playerId, cause, isHunter }) => {
          const seat = this.seats.get(playerId);
          if (!seat) return;
          await this.step(
            playDeathEffect(this.effectLayer, cause, seat.characterBounds),
          );
          if (isHunter) {
            // 사격자 좌석이 바뀌지 않도록 좌석을 다시 만들지 않고 그 자리에서 총을 든다.
            this.standingHunterId = playerId;
            seat.setArmed('hunterGun');
            playSfx(this, SOUNDS.loadAGun);
            await seat.arm();
          } else {
            await seat.collapse();
          }
        }),
      ]);
    }

    if (shooter) await this.step(this.wait(SHOT_SCENE.holdMs));
  }

  /**
   * 피격 연출을 마친 사격자가 총을 내려놓고, 이미 죽은 사격자(사냥꾼)면 이어서 쓰러진다.
   * 독재자가 시민을 쐈거나 시간 내 쏘지 않았으면(역효과) 총을 내려놓는 대신 손에서 총이 터지고 쓰러진다.
   */
  private async playShooterAftermath(
    shooterId: PlayerId,
    backfire: PublicDeath | undefined,
  ) {
    // 진영 공개 도중 좌석이 다시 만들어졌을 수 있으므로 좌석은 지금 찾는다.
    const shooter = this.seats.get(shooterId);
    if (!shooter) return;
    const shooterAlive = readVillageState(this.registry).players.find(
      ({ id }) => id === shooterId,
    )?.alive;

    if (backfire) {
      const hand = shooter.handPoint;
      const area = hand
        ? { left: hand.x, right: hand.x, top: hand.y, bottom: hand.y }
        : shooter.characterBounds;
      // 터지는 순간 총이 사라져 불꽃에 가려지게 한다.
      shooter.setArmed(null);
      this.shotDisarmed = true;
      await this.step(playDeathEffect(this.effectLayer, backfire.cause, area));
      await this.step(shooter.collapse());
    } else {
      await this.step(shooter.disarm());
      this.shotDisarmed = true;
      if (!shooterAlive) {
        await this.step(shooter.collapse());
      }
    }
    await this.step(this.wait(SHOT_SCENE.holdMs));
  }

  /**
   * 사격을 마친 독재자에게 잠시 뒤 금빛 효과를 보여 주고, 빛이 다 차오르면 이름표에 시장 별을 띄운다.
   * 이전 시장의 별은 이때 함께 사라진다. 카메라는 사격 연출처럼 당기지 않는다.
   */
  private async playMayorInauguration(dictatorId: PlayerId) {
    const crown = () => {
      // 효과 도중 페이즈가 바뀌었으면 좌석은 이미 서버 상태대로 다시 만들어졌다.
      if (this.heldMayorId === undefined) return;
      this.heldMayorId = undefined;
      this.buildSeats();
      if (!this.reducedMotion) this.seats.get(dictatorId)?.popMayorStar();
    };

    const seat = this.seats.get(dictatorId);
    if (seat && !this.reducedMotion) {
      await this.step(this.wait(MAYOR_INAUGURATION.delayMs));
      await this.step(
        playMayorEffect(this.effectLayer, seat.characterBounds, crown),
      );
      await this.step(this.wait(SHOT_SCENE.holdMs));
    }
    crown();
  }

  /** 치료된 플레이어에게 카메라를 당겨 초록빛 치료 효과를 보여 주고 카메라를 되돌린다. 알림창은 띄우지 않는다. */
  private async playHeal(playerId: PlayerId) {
    const seat = this.seats.get(playerId);
    if (!seat || this.reducedMotion) return;

    const bounds = seat.characterBounds;
    await this.step(this.focusOn(bounds));
    await this.step(playHealEffect(this.effectLayer, bounds));
    await this.step(this.wait(DEATH_SCENE.holdMs));
    await this.step(this.resetCamera());
  }

  /**
   * 사망자에게 카메라를 당겨 원인별 효과 → 쓰러짐을 보여 주고, 카메라를 되돌린 뒤 진영을 알린다.
   * 사냥꾼은 쓰러지는 대신 장총을 들고, 진영을 알리지 않고 사냥꾼 페이즈를 기다린다.
   */
  private async playDeath({
    playerId,
    cause,
    team,
    independentRole,
    isHunter,
  }: PublicDeath) {
    const seat = this.seats.get(playerId);
    const player = readVillageState(this.registry).players.find(
      ({ id }) => id === playerId,
    );

    if (seat && !this.reducedMotion) {
      const bounds = seat.characterBounds;
      await this.step(this.focusOn(bounds));
      await this.step(playDeathEffect(this.effectLayer, cause, bounds));
      if (isHunter) {
        // 확대된 채로 총을 드는 모습을 보여 준 뒤 카메라를 되돌린다.
        const hunterSeat = this.standHunter(playerId);
        if (hunterSeat) {
          playSfx(this, SOUNDS.loadAGun);
          await this.step(hunterSeat.arm());
        }
      } else {
        await this.step(seat.collapse());
      }
      await this.step(this.wait(DEATH_SCENE.holdMs));
      // 알림창은 월드 가운데에 그려지므로 카메라를 되돌린 뒤에 띄운다.
      await this.step(this.resetCamera());
    }

    if (isHunter) {
      this.standHunter(playerId);
      return;
    }
    this.unrevealedDeathIds.delete(playerId);
    this.buildSeats();

    // 블라인드 모드면 진영을 알 수 없으므로 알리지 않는다.
    if (player && team) {
      await this.step(
        this.announce(teamRevealContent(player, team, independentRole)),
      );
    }
  }

  /** 피격된 사냥꾼을 장총을 든 채 서 있는 모습으로 다시 그리고, 새 좌석을 돌려준다. */
  private standHunter(playerId: PlayerId) {
    this.unrevealedDeathIds.delete(playerId);
    this.standingHunterId = playerId;
    this.buildSeats();
    return this.seats.get(playerId);
  }

  /** 대상 영역 가운데로 카메라를 당겨 확대한다. 이미 확대했으면 확대한 채로 옮겨 간다. */
  private focusOn(bounds: Rect, duration: number = DEATH_SCENE.focusMs) {
    const { x, y } = center(bounds);
    return this.moveCamera(x, y, RENDER_SCALE * DEATH_SCENE.zoom, duration);
  }

  /** 카메라를 월드 전체가 보이는 처음 상태로 되돌린다. */
  private resetCamera() {
    return this.moveCamera(
      WORLD_WIDTH / 2,
      WORLD_HEIGHT / 2,
      RENDER_SCALE,
      DEATH_SCENE.returnMs,
    );
  }

  private wait(ms: number) {
    return new Promise<void>((resolve) => this.time.delayedCall(ms, resolve));
  }

  /** 카메라 중심과 확대 배율을 함께 바꾼다. */
  private moveCamera(x: number, y: number, zoom: number, duration: number) {
    const camera = this.cameras.main;
    const ease = 'Sine.easeInOut';

    return new Promise<void>((resolve) => {
      camera.zoomTo(zoom, duration, ease, true);
      camera.pan(x, y, duration, ease, true, (_camera, progress) => {
        if (progress === 1) resolve();
      });
    });
  }

  /**
   * 사격 페이즈(사냥꾼·독재자)의 사격자, 사격 결과 연출 중 아직 총을 든 사격자,
   * 또는 밤·투표 결과에서 피격 뒤 총을 든 사냥꾼과 그가 드는 무기. 그 밖에는 null.
   */
  private activeShooter(): Shooter | null {
    const { phase, shooterId, lastShotResult } = readVillageState(
      this.registry,
    );
    if (!phase) return null;

    // 사격 페이즈에서 결과 페이즈로 넘어가는 순간에도 총을 든 모습이 끊기지 않도록
    // 결과 페이즈의 사격자는 연출 시작을 기다리지 않고 상태에서 바로 정한다.
    const weapon = SHOOTING_WEAPONS[phase];
    if (weapon && shooterId) return { id: shooterId, weapon };

    const resultWeapon = SHOT_RESULT_WEAPONS[phase];
    if (resultWeapon && lastShotResult && !this.shotDisarmed) {
      return { id: lastShotResult.shooterId, weapon: resultWeapon };
    }
    if (this.standingHunterId) {
      return { id: this.standingHunterId, weapon: 'hunterGun' };
    }
    return null;
  }

  private buildSeats() {
    const { players, targetIds } = readVillageState(this.registry);
    const shooter = this.activeShooter();
    // 같은 사격자가 같은 무기를 계속 들면, 새 좌석이 총구를 처음(수평)부터 다시 돌리지 않고
    // 겨누던 방향에서 이어 가도록 지금 총의 방향을 기억해 둔다.
    const keepAim =
      shooter &&
      shooter.id === this.armedShooter?.id &&
      shooter.weapon === this.armedShooter.weapon
        ? this.seats.get(shooter.id)?.aim
        : null;
    this.armedShooter = shooter;

    // 장비는 새 좌석으로 옮겨 달아 떨어지거나 사라지는 연출이 끊기지 않게 한다.
    const devices = new Map(
      [...this.seats].map(([id, seat]) => [id, seat.detachDevice()]),
    );
    this.seatLayer.removeAll(true);
    this.seats.clear();

    players.forEach((player) => {
      const shooting = player.id === shooter?.id;
      // 독재자 사격 결과 연출 중에는 독재자와 함께 독재자에게 맞은 사냥꾼도 총을 든다.
      const weapon = shooting
        ? shooter.weapon
        : player.id === this.standingHunterId
          ? 'hunterGun'
          : null;
      // 연출 차례가 오지 않은 사망자와 총을 든 사냥꾼(이미 사망)은 살아 있는 것처럼 그린다.
      // 시장 취임 연출 전이면 미뤄 둔 시장에게만 별을 띄운다.
      const shown = {
        ...player,
        alive:
          this.unrevealedDeathIds.has(player.id) || !!weapon || player.alive,
        isMayor:
          this.heldMayorId === undefined
            ? player.isMayor
            : player.id === this.heldMayorId,
      };
      // 고를 수 있는 대상이 정해져 있으면(능력 사용) 그 대상만, 아니면 살아 있는 플레이어를 누를 수 있다.
      // 사격자는 자기 자신을 쏠 수 없다.
      const targetable = targetIds
        ? targetIds.includes(player.id)
        : shown.alive && !weapon;
      const onStumpClick = !targetable
        ? null
        : (playerId: PlayerId) => {
            this.game.events.emit(GAME_EVENTS.stumpClick, playerId);
          };
      const seat = new SeatView(this, shown, players.length, onStumpClick);
      seat.setArmed(weapon);
      if (shooting && keepAim) seat.setAim(keepAim);
      if (this.shotFacing?.id === player.id) {
        seat.setFacing(this.shotFacing.facingLeft);
      }
      const device = devices.get(player.id);
      if (device) seat.attachDevice(device);
      this.seatLayer.add([seat.character, seat.stump]);
      this.seats.set(player.id, seat);
    });

    // 아래쪽(화면 앞쪽)에 있는 오브젝트가 위에 그려지도록 발 위치 기준 정렬
    this.seatLayer.sort('y');

    this.updateSeats();
  }

  /**
   * 직업 공개·시장 발표·시장 승계·밤 능력·밤 결과·사격·사격 결과·낮 공개 페이즈에는 득표 수를 숨기고, 늑대 투표는 늑대 진영에게만 보여 준다.
   * 고를 대상이 있을 때만 고를 수 없는 좌석을 흐리게 한다. 아무도 고를 수 없으면(능력 없음·제출 완료 등) 흐리게 하지 않는다.
   */
  private updateSeats() {
    const {
      phase,
      voteTally,
      selectedTargetId,
      targetIds,
      myVote,
      sedatedIds,
      knownWolfIds,
      investigations,
      independentKills,
      informantReveals,
      detectiveReveals,
      lassoedIds,
      wolfProposals,
      players,
      myId,
    } = readVillageState(this.registry);
    const choosing = !!targetIds && targetIds.length > 0;
    // 제안 대상 → 제안자. 같은 대상의 깃발 순서가 매번 같도록 좌석 순으로 꽂는다.
    const proposersByTarget = new Map<PlayerId, Proposer[]>();
    if (phase === 'WOLF_VOTE') {
      for (const { id, color } of [...players].sort(
        (a, b) => a.seatIndex - b.seatIndex,
      )) {
        const targetId = wolfProposals[id];
        if (!targetId) continue;
        const proposers = proposersByTarget.get(targetId) ?? [];
        proposers.push({ color, mine: id === myId });
        proposersByTarget.set(targetId, proposers);
      }
    }
    // 같은 대상을 여러 번 조사했으면 뒤에 쌓인(마지막) 결과가 남는다.
    // 처치 결과는 사망 당시 정보라 그 전의 조사 결과보다 최신이다.
    // 조사·처치 결과는 늑대 투표·밤 능력 페이즈에만 띄운다.
    // 밀고자 공개는 모두가 아는 최신 정보이므로 조사 결과보다 우선하되,
    // DAY_ANNOUNCE 동안 공개 연출 차례가 온 뒤에만 띄운다.
    const showPrivateRoles = phase === 'WOLF_VOTE' || phase === 'NIGHT_ABILITY';
    const investigated = new Map<
      PlayerId,
      Pick<InvestigationResult, 'team' | 'role'>
    >([
      ...(showPrivateRoles ? [...investigations, ...independentKills] : []).map(
        (result) => [result.targetId, result] as const,
      ),
      ...(phase === 'DAY_ANNOUNCE' ? informantReveals : [])
        .filter(({ targetId }) => !this.unrevealedInformantIds.has(targetId))
        .map((reveal) => [reveal.targetId, reveal] as const),
    ]);
    // 용의자 팻말은 서버가 비울 때까지 유지하되, 공개 연출 차례가 온 뒤에만 띄운다.
    // 탐정 돋보기는 DAY_ANNOUNCE 동안만 띄우고 이후 페이즈에서는 숨긴다.
    // 복수 탐정이 같은 용의자를 지목했으면 팻말은 하나만 단다.
    const detectiveIds = new Set(
      phase === 'DAY_ANNOUNCE'
        ? detectiveReveals
            .map(({ detectiveId }) => detectiveId)
            .filter((id) => !this.unrevealedDetectiveIds.has(id))
        : [],
    );
    const suspectIds = new Set(
      detectiveReveals
        .flatMap((reveal) => reveal.suspectIds)
        .filter((id) => !this.unrevealedSuspectIds.has(id)),
    );

    this.seats.forEach((seat, playerId) => {
      seat.render({
        votes: voteTally ? (voteTally.byTarget[playerId] ?? 0) : null,
        showCount:
          (phase !== 'WOLF_VOTE' || knownWolfIds.length > 0) &&
          phase !== 'NIGHT_ABILITY' &&
          phase !== 'NIGHT_RESULT' &&
          phase !== 'ROLE_REVEAL' &&
          phase !== 'MAYOR_RESULT' &&
          phase !== 'MAYOR_SUCCESSION' &&
          phase !== 'MAYOR_SUCCESSION_RESULT' &&
          phase !== 'DAY_ANNOUNCE' &&
          !(phase && (SHOOTING_WEAPONS[phase] || SHOT_RESULT_WEAPONS[phase])),
        selected: playerId === selectedTargetId,
        dimmed: choosing && !targetIds.includes(playerId),
        voted: playerId === myVote,
        sedated: sedatedIds.includes(playerId),
        wolf: knownWolfIds.includes(playerId),
        investigation: investigated.get(playerId) ?? null,
        detective: detectiveIds.has(playerId),
        suspect: suspectIds.has(playerId),
        lassoed:
          lassoedIds.includes(playerId) &&
          !this.unrevealedLassoIds.has(playerId),
        proposers: proposersByTarget.get(playerId) ?? NO_PROPOSERS,
      });
    });

    this.updateAim();
  }

  /**
   * 엔지니어 감지 대상(사망자 포함) 좌석에 장비를 달고, DAY가 끝나면 뗀다.
   * DAY_ANNOUNCE에는 연출에서 장비를 보여 줄 차례가 온 뒤부터 단다.
   * animate면 위에서 떨어지며 달리고 서서히 사라지며, 아니면(재접속 등으로 다시 그릴 때) 바로 최종 상태로 보여 준다.
   * 떨어지는 연출은 DAY_ANNOUNCE에서만 보여 주고, DAY에 처음 다는 장비(공개 연출이 끊겼거나 늦게 들어온 경우)는 바로 놓는다.
   */
  private updateDevices(animate: boolean) {
    const { phase, engineerDetections } = readVillageState(this.registry);
    const shown =
      phase === 'DAY' || (phase === 'DAY_ANNOUNCE' && this.devicesRevealed);
    const detections = shown ? engineerDetections : [];
    const motion = {
      animate: animate && !this.reducedMotion && phase !== 'DAY',
      blink: !this.reducedMotion,
    };

    this.seats.forEach((seat, playerId) => {
      const detection = detections.find(
        ({ targetId }) => targetId === playerId,
      );
      seat.setDevice(detection ? detection.usedAbility : null, motion);
    });
  }

  /**
   * 사격 페이즈에 사격자가 고른 대상을 무기로 겨누고, 대상 위에 조준선을 띄운다. 모든 플레이어가 같은 대상을 본다.
   * 사격 결과 연출 중에는 실제로 쏜 대상을 겨누고 조준선은 띄우지 않는다.
   * 사냥꾼 페이즈를 기다리는 사냥꾼은 아무도 겨누지 않는다.
   */
  private updateAim() {
    const { phase, aimTargetId, lastShotResult } = readVillageState(
      this.registry,
    );
    const inResult = !!(phase && SHOT_RESULT_WEAPONS[phase]);
    const inShooting = !!(phase && SHOOTING_WEAPONS[phase]);
    const shooterId = this.activeShooter()?.id;
    const targetId =
      shooterId === this.standingHunterId
        ? null
        : inResult
          ? (lastShotResult?.targetId ?? null)
          : inShooting
            ? aimTargetId
            : null;
    const shooter = shooterId ? this.seats.get(shooterId) : undefined;
    const target = shooter && targetId ? this.seats.get(targetId) : undefined;
    const point = target ? center(target.characterBounds) : null;

    shooter?.aimAt(point);
    this.aimReticle.aimAt(inResult ? null : point);
  }
}
