import { RENDER_SCALE, type VillageRegistry } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  TEAM_DESCRIPTIONS,
  TEAM_LABELS,
} from '@/lib/roles';
import type { Team } from '@/types/types';
import Phaser from 'phaser';
import { ROLE_ICONS, TEAM_ICONS } from '../assets';
import { INDEPENDENT_ROLE_COLORS, ROLE_LIST, TEAM_COLORS } from '../config';

/** 독립 진영은 진영 아이콘 없이 독립 직업을 진영 아이콘처럼 하나씩 보여 준다. */
const TEAMS: Team[] = ['CITIZEN', 'WEREWOLF'];

interface Entry {
  /** 아이콘 텍스처 키. */
  icon: string;
  title: string;
  description: string;
  /** 진영 항목은 진영색, 직업 항목은 null(잉크색). */
  color: string | null;
  /** 진영 항목의 인원 수. 직업 항목이거나 알 수 없으면 null. */
  count: number | null;
}

/**
 * 이번 게임에 포함된 진영과 직업을 아이콘만으로 2열 격자(열마다 위에서 아래로 채움)로 나열하고, 누르면 오른쪽에 설명 팝오버를 띄운다.
 * 독립 진영은 독립 직업이 포함된 경우에만 보여 준다.
 * 맨 위 "역할 열람" 버튼으로 격자를 접었다 펼 수 있다. 원점은 버튼 위쪽, 첫 열 아이콘의 가운데 x.
 * 팝오버는 한 번만 만들어 두고 내용을 바꿔 쓴다. (HUD 카메라는 만든 뒤 추가한 오브젝트를 구분하지 못한다.)
 */
export class RoleList extends Phaser.GameObjects.Container {
  /** 목록 전체 높이. 세로 가운데 정렬에 쓴다. */
  readonly listHeight: number;
  /** 목록 전체 너비. 왼쪽 가장자리 정렬에 쓴다. */
  readonly listWidth: number;
  private entries: Entry[];
  private buttons: Phaser.GameObjects.Graphics[] = [];
  private hitZones: Phaser.GameObjects.Zone[] = [];
  private tops: number[] = [];
  /** 각 아이콘 중심의 x. */
  private centersX: number[] = [];
  /** 팝오버를 놓는 x. 격자 오른쪽 끝 바깥. */
  private popoverX: number;
  private popover: Phaser.GameObjects.Container;
  private panel: Phaser.GameObjects.Graphics;
  private title: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private selected: number | null = null;
  /** 아이콘 격자와 팝오버. 접으면 통째로 숨긴다. */
  private grid: Phaser.GameObjects.Container;
  private toggleChevron: Phaser.GameObjects.Graphics;
  private expanded = true;

  constructor(
    scene: Phaser.Scene,
    {
      gameRoles: roles,
      teamCounts,
    }: Pick<VillageRegistry, 'gameRoles' | 'teamCounts'>,
  ) {
    super(scene, 0, 0);

    const { size, gap, iconSize, rows } = ROLE_LIST;
    const independents = roles.filter(
      (role) => role in INDEPENDENT_ROLE_COLORS,
    );
    this.entries = [
      ...TEAMS.map((team): Entry => ({
        icon: TEAM_ICONS[team],
        title: TEAM_LABELS[team],
        description: TEAM_DESCRIPTIONS[team],
        color: TEAM_COLORS[team],
        count: teamCounts?.[team] ?? null,
      })),
      ...independents.map((role): Entry => ({
        icon: ROLE_ICONS[role],
        title: ROLE_LABELS[role],
        description: ROLE_DESCRIPTIONS[role],
        color:
          INDEPENDENT_ROLE_COLORS[role as keyof typeof INDEPENDENT_ROLE_COLORS],
        count: null,
      })),
      ...roles
        .filter((role) => !independents.includes(role))
        .map((role): Entry => ({
          icon: ROLE_ICONS[role],
          title: ROLE_LABELS[role],
          description: ROLE_DESCRIPTIONS[role],
          color: null,
          count: null,
        })),
    ];
    const columns = Math.ceil(this.entries.length / rows);
    this.grid = new Phaser.GameObjects.Container(scene, 0, 0);
    this.entries.forEach((entry, index) => {
      const y = (index % rows) * (size + gap);
      const centerX = Math.floor(index / rows) * (size + gap);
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
      this.grid.add(zone);
    });
    const rowCount = Math.min(rows, this.entries.length);
    const { toggle } = ROLE_LIST;
    const gridTop = toggle.height + toggle.gap;
    const gridWidth = columns * (size + gap) - gap;
    this.grid.setPosition(0, gridTop);
    this.listHeight =
      gridTop + rowCount * (size + gap) - gap + ROLE_LIST.shadow;
    this.popoverX = (columns - 1) * (size + gap) + size / 2;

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

    const toggleLabel = createText(scene, toggle.fontSize).setText('역할 열람');
    toggleLabel.setOrigin(0, 0.5);
    const toggleWidth = Math.max(
      gridWidth,
      toggle.paddingX * 2 +
        toggleLabel.width +
        toggle.chevronGap +
        toggle.chevronSize,
    );
    this.listWidth = toggleWidth + ROLE_LIST.shadow;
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
    this.add([plate, toggleLabel, this.toggleChevron, toggleZone, this.grid]);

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

  private handlePointerDown(
    _pointer: Phaser.Input.Pointer,
    currentlyOver: Phaser.GameObjects.GameObject[],
  ) {
    if (this.selected === null) return;
    if (currentlyOver.some((object) => this.hitZones.includes(object as never)))
      return;
    this.select(null);
  }

  /** 격자를 펴거나 접는다. 접으면 열려 있던 팝오버도 닫는다. */
  private setExpanded(expanded: boolean) {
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
      .clear()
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
    if (index !== null) this.showPopover(this.entries[index], this.tops[index]);
  }

  /** 아이콘 오른쪽에, 아이콘 높이의 가운데에 맞춰 팝오버를 놓는다. */
  private showPopover({ title, description, color }: Entry, top: number) {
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

    this.popover.setPosition(
      this.popoverX + offset,
      top + size / 2 - height / 2,
    );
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
