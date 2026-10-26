import { RENDER_SCALE, type VillageRegistry } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import {
  CITIZEN_ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  TEAM_DESCRIPTIONS,
  TEAM_LABELS,
  WEREWOLF_ROLES,
} from '@/lib/roles';
import type { IndependentRole, RoleId, Team } from '@/types/types';
import Phaser from 'phaser';
import { ROLE_ICONS, TEAM_ICONS } from '../assets';
import {
  INDEPENDENT_ROLE_COLORS,
  isIndependentRole,
  ROLE_LIST,
  TEAM_COLORS,
} from '../config';

/** 독립 진영은 진영 아이콘 없이 독립 직업을 진영 아이콘처럼 하나씩 보여 준다. */
const TEAMS: Team[] = ['CITIZEN', 'WEREWOLF'];

export interface Entry {
  /** 아이콘 텍스처 키. */
  icon: string;
  title: string;
  description: string;
  /** 진영 항목·내 직업은 진영색, 직업 항목은 null(잉크색). */
  color: string | null;
  /** 진영 목록 항목의 인원 수. 직업 항목이거나 알 수 없으면 null. */
  count: number | null;
  /** 시민·늑대인간 전용 직업이면 그 진영. 아이콘 오른쪽 위에 진영색 점으로 표시한다. */
  exclusiveTeam: Team | null;
}

/** 시민 전용 직업이면 CITIZEN, 늑대인간 전용 직업이면 WEREWOLF, 공용·독립 직업이면 null. */
function exclusiveTeamOf(role: RoleId): Team | null {
  if ((CITIZEN_ROLES as readonly RoleId[]).includes(role)) return 'CITIZEN';
  if ((WEREWOLF_ROLES as readonly RoleId[]).includes(role)) return 'WEREWOLF';
  return null;
}

export interface RoleListOptions {
  /** 접기 버튼의 글자. 없으면 버튼 없이 늘 펼쳐 둔다. */
  label?: string;
  entries: Entry[];
  /** 한 열에 놓는 아이콘 수. 1이면 가로 한 줄로 늘어선다. */
  rows: number;
  /** 설명 팝오버를 격자 오른쪽(right)에 띄울지, 누른 아이콘 아래(below)에 띄울지. */
  popover: 'right' | 'below';
}

/** 생존 인원(aliveTeamCounts)에서 각 진영·독립 직업의 키. */
const ALIVE_COUNT_KEYS: Record<
  Team | IndependentRole,
  keyof NonNullable<VillageRegistry['aliveTeamCounts']> | null
> = {
  CITIZEN: 'citizen',
  WEREWOLF: 'werewolf',
  INDEPENDENT: null,
  WHITE_WOLF: 'whiteWolf',
  ASSASSIN: 'assassin',
  WIZARD: 'wizard',
};

/**
 * 진영 목록 항목. 시민·늑대인간 진영과, 이번 게임에 포함된 독립 직업(하얀 늑대·마법사·암살자)을 진영처럼 보여 준다.
 * 인원 수는 생존 인원을 보여 주고, 블라인드 모드라 생존 인원을 모르면 전체 인원을 보여 준다.
 */
export function teamEntries({
  gameRoles,
  teamCounts,
  aliveTeamCounts,
}: Pick<
  VillageRegistry,
  'gameRoles' | 'teamCounts' | 'aliveTeamCounts'
>): Entry[] {
  const aliveCount = (key: Team | IndependentRole) => {
    const aliveKey = ALIVE_COUNT_KEYS[key];
    return aliveTeamCounts && aliveKey ? aliveTeamCounts[aliveKey] : null;
  };

  return [
    ...TEAMS.map((team): Entry => ({
      icon: TEAM_ICONS[team],
      title: TEAM_LABELS[team],
      description: TEAM_DESCRIPTIONS[team],
      color: TEAM_COLORS[team],
      count: aliveCount(team) ?? teamCounts?.[team] ?? null,
      exclusiveTeam: null,
    })),
    ...gameRoles.filter(isIndependentRole).map((role): Entry => ({
      icon: ROLE_ICONS[role],
      title: ROLE_LABELS[role],
      description: ROLE_DESCRIPTIONS[role],
      color: INDEPENDENT_ROLE_COLORS[role],
      // 독립 직업은 게임당 1명만 배정된다.
      count: aliveCount(role) ?? 1,
      exclusiveTeam: null,
    })),
  ];
}

/**
 * 직업 목록 항목. 맨 앞에 내 직업(직업이 없으면 일반 시민·늑대인간)을 진영색으로 두고,
 * 이어서 이번 게임에 포함된 나머지 직업을 보여 준다. 독립 직업은 진영 목록에 있으므로 내 직업일 때만 넣는다.
 */
export function roleEntries({
  gameRoles,
  myTeam,
  myRole,
}: Pick<VillageRegistry, 'gameRoles' | 'myTeam' | 'myRole'>): Entry[] {
  const mine: Entry[] = [];
  if (myRole) {
    mine.push({
      icon: ROLE_ICONS[myRole],
      title: `내 직업 · ${ROLE_LABELS[myRole]}`,
      description: ROLE_DESCRIPTIONS[myRole],
      color: isIndependentRole(myRole)
        ? INDEPENDENT_ROLE_COLORS[myRole]
        : myTeam && TEAM_COLORS[myTeam],
      count: null,
      // 내 직업은 이미 진영색 원으로 진영을 보여 주므로 점을 찍지 않는다.
      exclusiveTeam: null,
    });
  } else if (myTeam) {
    mine.push({
      icon: TEAM_ICONS[myTeam],
      title: `내 직업 · ${myTeam === 'CITIZEN' ? '일반 시민' : TEAM_LABELS[myTeam]}`,
      description: TEAM_DESCRIPTIONS[myTeam],
      color: TEAM_COLORS[myTeam],
      count: null,
      exclusiveTeam: null,
    });
  }

  return [
    ...mine,
    ...gameRoles
      .filter((role) => role !== myRole && !isIndependentRole(role))
      .map((role): Entry => ({
        icon: ROLE_ICONS[role],
        title: ROLE_LABELS[role],
        description: ROLE_DESCRIPTIONS[role],
        color: null,
        count: null,
        exclusiveTeam: exclusiveTeamOf(role),
      })),
  ];
}

/**
 * 항목을 아이콘만으로 격자(열마다 위에서 아래로 채움)로 나열하고, 누르면 설명 팝오버를 띄운다.
 * 버튼 글자(label)를 주면 맨 위 버튼으로 격자를 접었다 펼 수 있다.
 * 원점은 버튼(없으면 격자) 위쪽, 첫 열 아이콘의 가운데 x.
 * 팝오버는 한 번만 만들어 두고 내용을 바꿔 쓴다. (HUD 카메라는 만든 뒤 추가한 오브젝트를 구분하지 못한다.)
 */
export class RoleList extends Phaser.GameObjects.Container {
  /** 목록 전체 높이. 세로 정렬에 쓴다. */
  readonly listHeight: number;
  /** 목록 전체 너비. 왼쪽 가장자리 정렬에 쓴다. */
  readonly listWidth: number;
  private entries: Entry[];
  private popoverPlacement: RoleListOptions['popover'];
  private buttons: Phaser.GameObjects.Graphics[] = [];
  private hitZones: Phaser.GameObjects.Zone[] = [];
  private tops: number[] = [];
  /** 각 아이콘 중심의 x. */
  private centersX: number[] = [];
  /** 오른쪽 팝오버를 놓는 x. 격자 오른쪽 끝 바깥. */
  private popoverX: number;
  private popover: Phaser.GameObjects.Container;
  private panel: Phaser.GameObjects.Graphics;
  private title: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private selected: number | null = null;
  /** 아이콘 격자와 팝오버. 접으면 통째로 숨긴다. */
  private grid: Phaser.GameObjects.Container;
  /** 접기 버튼의 꺾쇠. 버튼이 없으면 null. */
  private toggleChevron: Phaser.GameObjects.Graphics | null = null;
  private expanded = true;

  constructor(
    scene: Phaser.Scene,
    { label, entries, rows, popover }: RoleListOptions,
  ) {
    super(scene, 0, 0);

    const { size, rowGap, columnGap, iconSize } = ROLE_LIST;
    this.entries = entries;
    this.popoverPlacement = popover;
    const columns = Math.ceil(this.entries.length / rows);
    this.grid = new Phaser.GameObjects.Container(scene, 0, 0);
    this.entries.forEach((entry, index) => {
      const y = (index % rows) * (size + rowGap);
      const centerX = Math.floor(index / rows) * (size + columnGap);
      this.tops.push(y);
      this.centersX.push(centerX);
      const centerY = y + size / 2;

      const button = new Phaser.GameObjects.Graphics(scene);
      this.buttons.push(button);

      // 진영 아이콘은 진영색 원 위에 양피지색으로, 직업 아이콘은 양피지 원 위에 검은색 그대로 그린다.
      const image = new Phaser.GameObjects.Image(
        scene,
        centerX,
        centerY,
        entry.icon,
      ).setDisplaySize(iconSize, iconSize);
      if (entry.color) {
        image
          .setTint(cssColor('--parchment'))
          .setTintMode(Phaser.TintModes.FILL);
      }

      const zone = new Phaser.GameObjects.Zone(
        scene,
        centerX,
        centerY,
        size,
        size,
      )
        .setInteractive(
          new Phaser.Geom.Circle(size / 2, size / 2, size / 2),
          Phaser.Geom.Circle.Contains,
        )
        .on(Phaser.Input.Events.POINTER_DOWN, () => this.toggle(index));
      if (zone.input) zone.input.cursor = 'pointer';
      this.hitZones.push(zone);

      this.grid.add([button, image]);
      if (entry.count !== null) {
        this.grid.add(createCountBadge(scene, entry.count, centerX, centerY));
      }
      if (entry.exclusiveTeam) {
        this.grid.add(
          createExclusiveMarker(scene, entry.exclusiveTeam, centerX, centerY),
        );
      }
      this.grid.add(zone);
    });
    const rowCount = Math.min(rows, this.entries.length);
    const { toggle } = ROLE_LIST;
    const gridTop = label === undefined ? 0 : toggle.height + toggle.gap;
    const gridWidth = columns * (size + columnGap) - columnGap;
    this.grid.setPosition(0, gridTop);
    this.listHeight =
      gridTop + rowCount * (size + rowGap) - rowGap + ROLE_LIST.shadow;
    this.popoverX = (columns - 1) * (size + columnGap) + size / 2;

    this.panel = new Phaser.GameObjects.Graphics(scene);
    this.title = createText(scene, ROLE_LIST.popover.titleFontSize);
    this.bodyText = createText(
      scene,
      ROLE_LIST.popover.bodyFontSize,
      ROLE_LIST.popover.width - ROLE_LIST.popover.padding * 2,
    );
    this.popover = new Phaser.GameObjects.Container(scene, 0, 0, [
      this.panel,
      this.title,
      this.bodyText,
    ]).setVisible(false);
    this.grid.add(this.popover);

    const width =
      label === undefined ? gridWidth : this.createToggle(label, gridWidth);
    this.listWidth = width + ROLE_LIST.shadow;
    this.add(this.grid);

    this.drawButtons();
    scene.add.existing(this);

    // 아이콘이나 팝오버 말고 다른 곳을 누르면 닫는다. 막을 깔지 않아 그루터기 클릭은 그대로 전달된다.
    scene.input.on(
      Phaser.Input.Events.POINTER_DOWN,
      this.handlePointerDown,
      this,
    );
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      scene.input.off(
        Phaser.Input.Events.POINTER_DOWN,
        this.handlePointerDown,
        this,
      );
    });
  }

  /** 격자 위에 접기 버튼을 만들고 그 너비를 돌려준다. 버튼은 격자보다 좁아지지 않는다. */
  private createToggle(label: string, gridWidth: number) {
    const scene = this.scene;
    const { size } = ROLE_LIST;
    const { toggle } = ROLE_LIST;
    const toggleLabel = createText(scene, toggle.fontSize).setText(label);
    toggleLabel.setOrigin(0, 0.5);
    const toggleWidth = Math.max(
      gridWidth,
      toggle.paddingX * 2 +
        toggleLabel.width +
        toggle.chevronGap +
        toggle.chevronSize,
    );
    const toggleLeft = -size / 2;
    const toggleRadius = toggle.height / 2;
    const plate = new Phaser.GameObjects.Graphics(scene);
    plate.fillStyle(cssColor('--ink'));
    plate.fillRoundedRect(
      toggleLeft,
      ROLE_LIST.shadow,
      toggleWidth,
      toggle.height,
      toggleRadius,
    );
    plate.fillStyle(cssColor('--parchment'));
    plate.lineStyle(ROLE_LIST.outline, cssColor('--ink'));
    plate.fillRoundedRect(
      toggleLeft,
      0,
      toggleWidth,
      toggle.height,
      toggleRadius,
    );
    plate.strokeRoundedRect(
      toggleLeft,
      0,
      toggleWidth,
      toggle.height,
      toggleRadius,
    );
    toggleLabel.setPosition(toggleLeft + toggle.paddingX, toggle.height / 2);
    this.toggleChevron = new Phaser.GameObjects.Graphics(scene).setPosition(
      toggleLeft + toggleWidth - toggle.paddingX - toggle.chevronSize / 2,
      toggle.height / 2,
    );
    const toggleZone = new Phaser.GameObjects.Zone(
      scene,
      toggleLeft + toggleWidth / 2,
      toggle.height / 2,
      toggleWidth,
      toggle.height,
    )
      .setInteractive()
      .on(Phaser.Input.Events.POINTER_DOWN, () =>
        this.setExpanded(!this.expanded),
      );
    if (toggleZone.input) toggleZone.input.cursor = 'pointer';
    this.drawChevron();
    this.add([plate, toggleLabel, this.toggleChevron, toggleZone]);
    return toggleWidth;
  }

  private handlePointerDown(
    _pointer: Phaser.Input.Pointer,
    currentlyOver: Phaser.GameObjects.GameObject[],
  ) {
    if (this.selected === null) return;
    if (currentlyOver.some((object) => this.hitZones.includes(object as never)))
      return;
    this.select(null);
  }

  get isExpanded() {
    return this.expanded;
  }

  /** 격자를 펴거나 접는다. 접으면 열려 있던 팝오버도 닫는다. */
  setExpanded(expanded: boolean) {
    this.expanded = expanded;
    this.select(null);
    this.grid.setVisible(expanded);
    this.drawChevron();
  }

  /** 펼쳐져 있으면 위쪽(접기), 접혀 있으면 아래쪽(펴기)을 가리키는 꺾쇠. */
  private drawChevron() {
    const { chevronSize: s } = ROLE_LIST.toggle;
    const dir = this.expanded ? -1 : 1;
    this.toggleChevron
      ?.clear()
      .lineStyle(ROLE_LIST.outline, cssColor('--ink'))
      .beginPath()
      .moveTo(-s / 2, (-dir * s) / 4)
      .lineTo(0, (dir * s) / 4)
      .lineTo(s / 2, (-dir * s) / 4)
      .strokePath();
  }

  private toggle(index: number) {
    this.select(this.selected === index ? null : index);
  }

  private select(index: number | null) {
    this.selected = index;
    this.drawButtons();
    this.popover.setVisible(index !== null);
    if (index !== null) this.showPopover(index);
  }

  /**
   * right면 격자 오른쪽에 아이콘 높이의 가운데에 맞춰, below면 아이콘 아래에 아이콘 왼쪽 끝에 맞춰 팝오버를 놓는다.
   */
  private showPopover(index: number) {
    const { title, description, color } = this.entries[index];
    const top = this.tops[index];
    const { width, padding, radius, offset, gap } = ROLE_LIST.popover;
    const { size, outline, shadow } = ROLE_LIST;

    this.title
      .setText(title)
      .setColor(color ? cssVar(color) : cssVar('--ink'))
      .setPosition(padding, padding);
    this.bodyText
      .setText(description)
      .setPosition(padding, padding + this.title.height + gap);
    const height = padding * 2 + this.title.height + gap + this.bodyText.height;

    const panel = this.panel.clear();
    panel.fillStyle(cssColor('--ink'));
    panel.fillRoundedRect(0, shadow, width, height, radius);
    panel.fillStyle(cssColor('--parchment'));
    panel.lineStyle(outline, cssColor('--ink'));
    panel.fillRoundedRect(0, 0, width, height, radius);
    panel.strokeRoundedRect(0, 0, width, height, radius);

    if (this.popoverPlacement === 'below') {
      this.popover.setPosition(
        this.centersX[index] - size / 2,
        top + size + shadow + offset,
      );
    } else {
      this.popover.setPosition(
        this.popoverX + offset,
        top + size / 2 - height / 2,
      );
    }
  }

  private drawButtons() {
    const { size, outline, shadow } = ROLE_LIST;
    const r = size / 2;

    this.buttons.forEach((button, index) => {
      const { color } = this.entries[index];
      const cx = this.centersX[index];
      const cy = this.tops[index] + r;
      button.clear();
      button.fillStyle(cssColor('--ink'));
      button.fillCircle(cx, cy + shadow, r);
      button.fillStyle(
        color
          ? cssColor(color)
          : cssColor(
              index === this.selected ? '--parchment-deep' : '--parchment',
            ),
      );
      button.lineStyle(outline, cssColor('--ink'));
      button.fillCircle(cx, cy, r);
      button.strokeCircle(cx, cy, r);
      // 고른 진영 아이콘은 윤곽을 한 겹 더 둘러 표시한다.
      if (color && index === this.selected) {
        button.lineStyle(outline, cssColor('--parchment'));
        button.strokeCircle(cx, cy, r + outline);
      }
    });
  }
}

function createText(scene: Phaser.Scene, fontSize: number, wrapWidth?: number) {
  return new Phaser.GameObjects.Text(scene, 0, 0, '', {
    fontFamily: cssVar('--typeface-display'),
    fontSize: `${fontSize}px`,
    color: cssVar('--ink'),
    wordWrap: wrapWidth
      ? { width: wrapWidth, useAdvancedWrap: true }
      : undefined,
    // 카메라 zoom만큼 텍스트 캔버스도 크게 그려야 선명하다.
    resolution: RENDER_SCALE,
  });
}

/** 아이콘 원의 오른쪽 위 모서리에 걸치는 인원 수 뱃지. 아이콘 원과 겹치는 부분을 양피지색 테두리로 파내 홈처럼 보이게 한다. */
function createCountBadge(
  scene: Phaser.Scene,
  count: number,
  centerX: number,
  centerY: number,
) {
  const { size, countBadge } = ROLE_LIST;
  const { radius, notch, fontSize } = countBadge;
  const offset = (size / 2) * Math.SQRT1_2;
  const x = centerX + offset;
  const y = centerY - offset;

  const disc = new Phaser.GameObjects.Graphics(scene);
  disc.fillStyle(cssColor('--parchment'));
  disc.fillCircle(x, y, radius + notch);
  disc.fillStyle(cssColor('--ink'));
  disc.fillCircle(x, y, radius);

  const label = createText(scene, fontSize)
    .setText(String(count))
    .setColor(cssVar('--parchment'))
    .setOrigin(0.5)
    .setPosition(x, y);
  return [disc, label];
}

/** 아이콘 원의 오른쪽 위 모서리에 걸치는 전용 직업 표시 점. 인원 수 뱃지처럼 양피지색 테두리로 아이콘 원과 떼어 놓는다. */
function createExclusiveMarker(
  scene: Phaser.Scene,
  team: Team,
  centerX: number,
  centerY: number,
) {
  const { size, exclusiveMarker } = ROLE_LIST;
  const { radius, notch } = exclusiveMarker;
  const offset = (size / 2) * Math.SQRT1_2;
  const x = centerX + offset;
  const y = centerY - offset;

  const dot = new Phaser.GameObjects.Graphics(scene);
  dot.fillStyle(cssColor('--parchment'));
  dot.fillCircle(x, y, radius + notch);
  dot.fillStyle(cssColor(TEAM_COLORS[team]));
  dot.fillCircle(x, y, radius);
  return dot;
}
