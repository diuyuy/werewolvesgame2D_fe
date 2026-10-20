import type { CloakColor } from '@/components/PlayerAvatar';
import { RENDER_SCALE, WORLD_HEIGHT, WORLD_WIDTH } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, TEAM_DESCRIPTIONS } from '@/lib/roles';
import type {
  IndependentRole,
  InformantReveal,
  PublicPlayer,
  RoleId,
  Team,
} from '@/types/types';
import Phaser from 'phaser';
import { ICON_TEXTURES, ROLE_ICONS, TEXTURES } from '../assets';
import {
  ANNOUNCEMENT,
  CHARACTER_BOUNDS,
  CHARACTER_SCALE,
  INDEPENDENT_ROLE_COLORS,
  isIndependentRole,
  SEAT_CLOAKS,
  TEAM_COLORS,
} from '../config';

/** 알림창에 표시할 내용. title 외에는 필요한 것만 채운다. */
export interface AnnouncementContent {
  title: string;
  /** 제목 아래 보조 문구. */
  message?: string;
  /** 가운데에 보여 줄 캐릭터. dead면 쓰러진 모습으로 그린다. */
  character?: { cloak: CloakColor; dead?: boolean };
  /** 맨 아래 강조 문구와 그 왼쪽 아이콘. */
  label?: { text: string; color: string; icon?: string };
  /** 자동으로 닫히기까지 시간. null이면 누를 때까지 열어 둔다. */
  autoCloseMs?: number | null;
}

const TEAM_LABELS: Record<Team, { text: string; color: string; icon: string }> =
  {
    CITIZEN: {
      text: '시민',
      color: '--moss-deep',
      icon: ICON_TEXTURES.citizen,
    },
    WEREWOLF: {
      text: '늑대인간',
      color: '--blood',
      icon: ICON_TEXTURES.werewolf,
    },
    INDEPENDENT: {
      text: '독립',
      color: '--arcane',
      icon: ICON_TEXTURES.wizard,
    },
  };

/** 독립 진영은 직업이 곧 진영이므로 "독립" 대신 직업 이름과 아이콘으로 알린다. */
function independentRoleLabel(
  role: IndependentRole,
): NonNullable<AnnouncementContent['label']> {
  return {
    text: ROLE_LABELS[role],
    color: INDEPENDENT_ROLE_COLORS[role],
    icon: ROLE_ICONS[role],
  };
}

/**
 * 직업 이름을 진영색으로 알리는 강조 문구. 독립 진영은 독립 직업으로,
 * 직업이 없는 일반 시민·늑대인간은 진영으로 알린다.
 */
function roleLabel(
  team: Team,
  role: RoleId | null,
): NonNullable<AnnouncementContent['label']> {
  if (!role) return TEAM_LABELS[team];
  if (isIndependentRole(role)) return independentRoleLabel(role);
  return {
    text: ROLE_LABELS[role],
    color: TEAM_COLORS[team],
    icon: ROLE_ICONS[role],
  };
}

/** 플레이어 망토색 캐릭터. 사망자는 쓰러진 모습으로 그린다. */
function playerCharacter(
  player: PublicPlayer,
): NonNullable<AnnouncementContent['character']> {
  return {
    cloak: SEAT_CLOAKS[player.seatIndex % SEAT_CLOAKS.length],
    dead: !player.alive,
  };
}

/** 마법사가 자기 보호로 공격을 막아냈음을 알리는 내용. 누구인지, 어떤 공격이었는지는 밝히지 않는다. */
export function wizardShieldNoticeContent(): AnnouncementContent {
  return {
    title: '누군가의 결계가 지난밤의 공격을 막아냈습니다.',
    message: '마법사가 자기 보호 마법으로 살아남았습니다.',
    label: {
      text: '보호',
      color: '--arcane',
      icon: ROLE_ICONS.WIZARD,
    },
  };
}

/** 검은 늑대에게 감염된 플레이어가 있음을 알리는 내용. 누구인지는 밝히지 않는다. */
export function infectionNoticeContent(): AnnouncementContent {
  return {
    title: '누군가 검은 늑대에게 감염되었습니다.',
    message: '감염된 플레이어는 이제 늑대인간 진영입니다.',
    label: {
      text: '감염',
      color: '--blood',
      icon: ROLE_ICONS.BLACK_WOLF,
    },
  };
}

/**
 * 밀고자가 공개한 플레이어의 진영과 직업을 알리는 내용.
 * 직업이 있으면 직업 위에 진영을 함께 적고, 없으면 진영만 알린다.
 */
export function informantRevealContent(
  player: PublicPlayer,
  { team, role }: Pick<InformantReveal, 'team' | 'role'>,
): AnnouncementContent {
  return {
    title: `밀고자가 ${player.nickname}의 정체를 밝혔습니다.`,
    message:
      role && !isIndependentRole(role)
        ? `${TEAM_LABELS[team].text} 진영의`
        : undefined,
    character: playerCharacter(player),
    label: roleLabel(team, role),
  };
}

/** 엔지니어 장비가 감지한 플레이어의 지난밤 능력 사용 여부를 알리는 내용. */
export function engineerDetectionContent(
  player: PublicPlayer,
  usedAbility: boolean,
): AnnouncementContent {
  return {
    title: `${player.nickname}의 지난밤 능력은`,
    character: playerCharacter(player),
    label: {
      text: usedAbility ? '사용함' : '사용하지 않음',
      color: usedAbility ? '--arcane' : '--text-muted',
      icon: ROLE_ICONS.ENGINEER,
    },
  };
}

/** 사망한 플레이어의 진영을 알리는 내용. */
export function teamRevealContent(
  player: PublicPlayer,
  team: Team,
  independentRole: IndependentRole | null,
): AnnouncementContent {
  return {
    title: `${player.nickname}의 진영은`,
    character: {
      cloak: SEAT_CLOAKS[player.seatIndex % SEAT_CLOAKS.length],
      dead: true,
    },
    label: independentRole
      ? independentRoleLabel(independentRole)
      : TEAM_LABELS[team],
  };
}

/**
 * ROLE_REVEAL 페이즈에 내 진영과 직업을 알리는 내용. 누를 때까지 열어 둔다.
 * 직업이 없는 일반 시민·늑대인간은 진영만 알린다. 늑대 진영이면 동료를 알아보는 방법도 덧붙인다.
 */
export function roleRevealContent({
  player,
  team,
  role,
  hasWolfAllies,
}: {
  player: PublicPlayer | undefined;
  team: Team;
  role: RoleId | null;
  hasWolfAllies: boolean;
}): AnnouncementContent {
  const description = role ? ROLE_DESCRIPTIONS[role] : TEAM_DESCRIPTIONS[team];
  const independent = role && isIndependentRole(role) ? role : null;
  return {
    title:
      role && !independent
        ? `당신은 ${TEAM_LABELS[team].text} 진영의`
        : '당신의 진영은',
    message: hasWolfAllies
      ? `${description}\n이름이 붉은 플레이어가 늑대인간 진영입니다.`
      : description,
    character: player && {
      cloak: SEAT_CLOAKS[player.seatIndex % SEAT_CLOAKS.length],
    },
    label: roleLabel(team, role),
    autoCloseMs: null,
  };
}

/**
 * 화면 가운데에 뜨는 알림창. 생성 시 씬에 추가되며 처음에는 숨겨져 있다.
 * 열려 있는 동안 반투명 막이 아래 오브젝트의 입력을 막고, 막을 누르면 닫힌다.
 * 연달아 show하면 순서대로 하나씩 보여 준다.
 */
export class AnnouncementDialog extends Phaser.GameObjects.Container {
  private backdrop: Phaser.GameObjects.Rectangle;
  /** 패널과 내용. 등장 연출로 크기를 바꾸기 위해 패널 중심을 원점으로 둔다. */
  private card: Phaser.GameObjects.Container;
  private queue: { content: AnnouncementContent; resolve: () => void }[] = [];
  private current: { resolve: () => void } | null = null;
  private autoCloseTimer: Phaser.Time.TimerEvent | null = null;
  private reducedMotion: boolean;

  constructor(scene: Phaser.Scene, reducedMotion: boolean) {
    super(scene, 0, 0);
    this.reducedMotion = reducedMotion;

    this.backdrop = new Phaser.GameObjects.Rectangle(
      scene,
      0,
      0,
      WORLD_WIDTH,
      WORLD_HEIGHT,
      cssColor('--ink'),
      ANNOUNCEMENT.backdropAlpha,
    )
      .setOrigin(0)
      .setInteractive()
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.close());

    this.card = new Phaser.GameObjects.Container(
      scene,
      WORLD_WIDTH / 2,
      WORLD_HEIGHT / 2,
    );

    this.add([this.backdrop, this.card]).setVisible(false);
    scene.add.existing(this);

    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.autoCloseTimer?.remove();
      // 대기 중인 호출이 영원히 끝나지 않는 일이 없도록 모두 끝낸다.
      this.current?.resolve();
      this.queue.forEach(({ resolve }) => resolve());
    });
  }

  /** 알림창을 띄운다. 이미 열려 있으면 앞의 알림이 닫힌 뒤에 띄운다. 닫히면 resolve된다. */
  show(content: AnnouncementContent): Promise<void> {
    return new Promise((resolve) => {
      this.queue.push({ content, resolve });
      if (!this.current) this.showNext();
    });
  }

  /** 열려 있는 알림을 닫는다. 대기 중인 알림이 있으면 이어서 띄운다. */
  close() {
    if (!this.current || !this.backdrop.input?.enabled) return;

    this.autoCloseTimer?.remove();
    this.autoCloseTimer = null;
    this.backdrop.disableInteractive();

    this.animate(0, ANNOUNCEMENT.hideMs, 'Sine.easeIn', () => {
      this.setVisible(false);
      this.current?.resolve();
      this.current = null;
      this.showNext();
    });
  }

  private showNext() {
    const next = this.queue.shift();
    if (!next) return;

    this.current = next;
    this.buildCard(next.content);
    this.backdrop.setInteractive();
    this.setVisible(true);
    this.animate(1, ANNOUNCEMENT.showMs, 'Back.easeOut');

    const { autoCloseMs = ANNOUNCEMENT.autoCloseMs } = next.content;
    if (autoCloseMs !== null) {
      this.autoCloseTimer = this.scene.time.delayedCall(autoCloseMs, () =>
        this.close(),
      );
    }
  }

  /** 막은 투명도만, 패널은 투명도와 크기를 함께 바꾼다. */
  private animate(
    to: 0 | 1,
    duration: number,
    ease: string,
    onComplete?: () => void,
  ) {
    const { tweens } = this.scene;
    const scale = to === 1 ? 1 : 0.9;

    tweens.killTweensOf([this.backdrop, this.card]);
    if (this.reducedMotion) {
      this.backdrop.setAlpha(to);
      this.card.setAlpha(to).setScale(1);
      onComplete?.();
      return;
    }

    if (to === 1) {
      this.backdrop.setAlpha(0);
      this.card.setAlpha(0).setScale(0.85);
    }
    tweens.add({ targets: this.backdrop, alpha: to, duration, ease: 'Linear' });
    tweens.add({
      targets: this.card,
      alpha: to,
      scale,
      duration,
      ease,
      onComplete,
    });
  }

  /** 내용을 위에서부터 쌓고, 전체 높이에 맞춰 패널을 그린 뒤 세로 가운데로 맞춘다. */
  private buildCard({ title, message, character, label }: AnnouncementContent) {
    const { scene } = this;
    const contentWidth = ANNOUNCEMENT.width - ANNOUNCEMENT.padding * 2;
    const items: (Phaser.GameObjects.Text | Phaser.GameObjects.Container)[] =
      [];
    let y = 0;

    const titleText = createText(scene, title, {
      fontSize: ANNOUNCEMENT.titleFontSize,
      color: cssVar('--ink'),
      wrapWidth: contentWidth,
    }).setOrigin(0.5, 0);
    items.push(titleText);
    y += titleText.height;

    if (message) {
      const messageText = createText(scene, message, {
        fontSize: ANNOUNCEMENT.messageFontSize,
        color: cssVar('--text-muted'),
        wrapWidth: contentWidth,
      }).setOrigin(0.5, 0);
      messageText.setY(y + ANNOUNCEMENT.gap / 2);
      items.push(messageText);
      y = messageText.y + messageText.height;
    }

    if (character) {
      const figure = createCharacter(scene, character);
      // 발(원점)이 그림 아래쪽에 있으므로 그림 윗부분이 앞 내용과 gap만큼 떨어지도록 놓는다.
      const top =
        (CHARACTER_BOUNDS.top / CHARACTER_SCALE) * ANNOUNCEMENT.characterScale;
      figure.setY(y + ANNOUNCEMENT.gap - top);
      items.push(figure);
      y = figure.y + ANNOUNCEMENT.characterShadow.height / 2;
    }

    if (label) {
      const row = createLabelRow(scene, label);
      row.setY(y + ANNOUNCEMENT.gap + ANNOUNCEMENT.iconSize / 2);
      items.push(row);
      y = row.y + ANNOUNCEMENT.iconSize / 2;
    }

    const height = Math.max(
      ANNOUNCEMENT.minHeight,
      y + ANNOUNCEMENT.padding * 2,
    );
    const contentTop = -y / 2;
    items.forEach((item) => {
      item.y += contentTop;
    });

    this.card.removeAll(true);
    this.card.add([createPanel(scene, ANNOUNCEMENT.width, height), ...items]);
  }
}

function createText(
  scene: Phaser.Scene,
  text: string,
  {
    fontSize,
    color,
    wrapWidth,
  }: { fontSize: number; color: string; wrapWidth?: number },
) {
  return new Phaser.GameObjects.Text(scene, 0, 0, text, {
    fontFamily: cssVar('--typeface-display'),
    fontSize: `${fontSize}px`,
    color,
    align: 'center',
    wordWrap: wrapWidth
      ? { width: wrapWidth, useAdvancedWrap: true }
      : undefined,
    // 카메라 zoom만큼 텍스트 캔버스도 크게 그려야 선명하다.
    resolution: RENDER_SCALE,
  });
}

/** 양피지 패널 + 잉크 외곽선 + 아래로 깔린 그림자. 원점은 패널 중심. */
function createPanel(scene: Phaser.Scene, width: number, height: number) {
  const { radius, shadow, outline } = ANNOUNCEMENT;
  const panel = new Phaser.GameObjects.Graphics(scene);

  panel.fillStyle(cssColor('--ink'));
  panel.fillRoundedRect(
    -width / 2,
    -height / 2 + shadow,
    width,
    height,
    radius,
  );
  panel.fillStyle(cssColor('--parchment'));
  panel.lineStyle(outline, cssColor('--ink'));
  panel.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
  panel.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
  return panel;
}

/** 망토색을 입힌 캐릭터와 발밑 그림자. 원점은 캐릭터의 발 위치. */
function createCharacter(
  scene: Phaser.Scene,
  { cloak, dead }: NonNullable<AnnouncementContent['character']>,
) {
  const { characterScale, characterShadow } = ANNOUNCEMENT;

  const shadow = new Phaser.GameObjects.Ellipse(
    scene,
    0,
    0,
    characterShadow.width,
    characterShadow.height,
    cssColor('--ink'),
    characterShadow.alpha,
  );
  const body = new Phaser.GameObjects.Image(
    scene,
    0,
    0,
    dead ? TEXTURES.villagerDeadBody : TEXTURES.villagerIdleBody,
  )
    .setOrigin(0.5, 0.95)
    .setScale(characterScale)
    .setTint(cssColor(`--cloak-${cloak}`));
  const detail = new Phaser.GameObjects.Image(
    scene,
    0,
    0,
    dead ? TEXTURES.villagerDeadDetail : TEXTURES.villagerIdleDetail,
  )
    .setOrigin(0.5, 0.95)
    .setScale(characterScale);

  return new Phaser.GameObjects.Container(scene, 0, 0, [shadow, body, detail]);
}

/** 아이콘 + 강조 문구를 한 줄로 가운데 정렬한다. 원점은 줄의 세로 중심. */
function createLabelRow(
  scene: Phaser.Scene,
  { text, color, icon }: NonNullable<AnnouncementContent['label']>,
) {
  const { iconSize, iconGap } = ANNOUNCEMENT;
  const labelText = createText(scene, text, {
    fontSize: ANNOUNCEMENT.labelFontSize,
    color: cssVar(color),
  }).setOrigin(0, 0.5);
  const row = new Phaser.GameObjects.Container(scene, 0, 0);

  if (!icon) {
    row.add(labelText.setX(-labelText.width / 2));
    return row;
  }

  const iconImage = new Phaser.GameObjects.Image(scene, 0, 0, icon)
    .setOrigin(0, 0.5)
    .setDisplaySize(iconSize, iconSize);
  const left = -(iconSize + iconGap + labelText.width) / 2;
  iconImage.setX(left);
  labelText.setX(left + iconSize + iconGap);
  row.add([iconImage, labelText]);
  return row;
}
