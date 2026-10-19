import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import { ROLE_LABELS, TEAM_LABELS } from '@/lib/roles';
import type { RoleId, Team } from '@/types/types';
import Phaser from 'phaser';
import { ROLE_ICONS, TEAM_ICONS } from '../assets';
import { ROLE_BADGE, TEAM_COLORS } from '../config';

/**
 * 조사로 알게 된 직업 표시. 진영색 원 안에 직업 아이콘을, 양피지 판 위에 진영색 글자로 직업 이름을 쓴다.
 * 직업이 없는 일반 시민·늑대인간은 진영 아이콘과 진영 이름을 쓴다. 원점은 표시 아래 끝 가운데.
 */
export class RoleBadge extends Phaser.GameObjects.Container {
  readonly team: Team;
  readonly role: RoleId | null;
  /** 그림자를 포함한 높이. */
  readonly badgeHeight = ROLE_BADGE.height + ROLE_BADGE.shadow;

  constructor(scene: Phaser.Scene, team: Team, role: RoleId | null) {
    super(scene);
    this.team = team;
    this.role = role;

    const { height, iconSize, gap, paddingRight, fontSize, outline, shadow } =
      ROLE_BADGE;
    const radius = height / 2;

    const label = new Phaser.GameObjects.Text(
      scene,
      0,
      0,
      role ? ROLE_LABELS[role] : TEAM_LABELS[team],
      {
        fontFamily: cssVar('--typeface-display'),
        fontSize: `${fontSize}px`,
        color: cssVar(TEAM_COLORS[team]),
        // 카메라 zoom만큼 텍스트 캔버스도 크게 그려야 선명하다.
        resolution: RENDER_SCALE,
      },
    ).setOrigin(0, 0.5);

    const width = height + gap + label.width + paddingRight;
    const left = -width / 2;
    const top = -this.badgeHeight;
    const centerY = top + radius;
    const iconX = left + radius;

    const plate = new Phaser.GameObjects.Graphics(scene);
    plate.fillStyle(cssColor('--ink'));
    plate.fillRoundedRect(left, top + shadow, width, height, radius);
    plate.fillStyle(cssColor('--parchment'));
    plate.lineStyle(outline, cssColor('--ink'));
    plate.fillRoundedRect(left, top, width, height, radius);
    plate.strokeRoundedRect(left, top, width, height, radius);
    // 아이콘 원은 판 왼쪽 끝을 덮는다.
    plate.fillStyle(cssColor(TEAM_COLORS[team]));
    plate.fillCircle(iconX, centerY, radius);
    plate.strokeCircle(iconX, centerY, radius);

    // 검은 아이콘을 양피지색으로 채워 진영색 위에서 보이게 한다.
    const icon = new Phaser.GameObjects.Image(
      scene,
      iconX,
      centerY,
      role ? ROLE_ICONS[role] : TEAM_ICONS[team],
    )
      .setDisplaySize(iconSize, iconSize)
      .setTint(cssColor('--parchment'))
      .setTintMode(Phaser.TintModes.FILL);

    label.setPosition(left + height + gap, centerY);
    this.add([plate, icon, label]);
  }
}
