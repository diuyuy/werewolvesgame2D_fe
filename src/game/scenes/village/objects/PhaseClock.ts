import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import { formatSeconds } from '@/lib/time';
import type { Phase, Timestamp } from '@/types/types';
import Phaser from 'phaser';
import { CLOCK_HIDDEN_PHASES, PHASE_CLOCK, PHASE_NAMES } from '../config';

/**
 * 페이즈 이름 + 시계 아이콘 + 남은 시간이 적힌 양피지 판. 생성 시 씬에 추가되며 끝나는 시각이 없으면 숨긴다.
 * 원점은 판(그림자 제외)의 가운데.
 */
export class PhaseClock extends Phaser.GameObjects.Container {
  readonly plateWidth: number;
  /** 그림자를 포함한 판 높이. */
  readonly plateHeight: number;
  private icon: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private phaseLabel: Phaser.GameObjects.Text;
  private endsAt: Timestamp | null = null;
  /** 지금 그려진 남은 초. 같은 초 동안은 다시 그리지 않는다. */
  private shownSeconds: number | null = null;
  private urgent = false;
  /** 연출 중이라 끝나는 시각이 있어도 잠시 숨겨 둔 상태인지. */
  private suppressed = false;
  /** 결과 페이즈라 페이즈 내내 숨겨 두는 상태인지. */
  private hiddenPhase = false;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);

    this.label = new Phaser.GameObjects.Text(
      scene,
      0,
      0,
      PHASE_CLOCK.sampleText,
      {
        fontFamily: cssVar('--typeface-display'),
        fontSize: `${PHASE_CLOCK.fontSize}px`,
        color: cssVar('--ink'),
        // 카메라 zoom만큼 텍스트 캔버스도 크게 그려야 선명하다.
        resolution: RENDER_SCALE,
      },
    ).setOrigin(0.5);

    this.phaseLabel = new Phaser.GameObjects.Text(scene, 0, 0, '', {
      fontFamily: cssVar('--typeface-display'),
      fontSize: `${PHASE_CLOCK.phaseFontSize}px`,
      color: cssVar('--ink-soft'),
      resolution: RENDER_SCALE,
    }).setOrigin(0.5);
    // 페이즈마다 이름 길이가 달라도 판 크기가 흔들리지 않도록 가장 긴 이름만큼 자리를 잡는다.
    const phaseWidth = Math.max(
      ...Object.values(PHASE_NAMES).map(
        (name) => this.phaseLabel.setText(name).width,
      ),
    );
    this.phaseLabel.setText('');

    const { paddingX, paddingY, iconRadius, iconGap, phaseGap, shadow } =
      PHASE_CLOCK;
    const textWidth = this.label.width;
    const width =
      paddingX * 2 +
      phaseWidth +
      phaseGap +
      iconRadius * 2 +
      iconGap +
      textWidth;
    const height = Math.max(this.label.height, iconRadius * 2) + paddingY * 2;
    this.plateWidth = width;
    this.plateHeight = height + shadow;

    const left = -width / 2 + paddingX;
    this.phaseLabel.setX(left + phaseWidth / 2);
    const iconLeft = left + phaseWidth + phaseGap;
    this.icon = new Phaser.GameObjects.Graphics(scene).setX(
      iconLeft + iconRadius,
    );
    this.label.setX(iconLeft + iconRadius * 2 + iconGap + textWidth / 2);

    this.add([
      createPlate(scene, width, height),
      this.phaseLabel,
      this.icon,
      this.label,
    ]);
    this.drawIcon();
    this.setVisible(false);
    scene.add.existing(this);
  }

  /** 시계 왼쪽에 현재 페이즈 이름을 적는다. 결과 페이즈에는 시계를 숨긴다. */
  setPhase(phase: Phase | null) {
    this.phaseLabel.setText(phase ? PHASE_NAMES[phase] : '');
    this.hiddenPhase = !!phase && CLOCK_HIDDEN_PHASES.has(phase);
    this.refreshVisibility();
  }

  /** 페이즈가 끝나는 시각. null이면 숨긴다. */
  setEndsAt(endsAt: Timestamp | null) {
    this.endsAt = endsAt;
    this.shownSeconds = null;
    this.refreshVisibility();
    this.tick(Date.now());
  }

  /** 연출을 가리지 않도록 잠시 숨기거나 다시 보인다. 시간은 숨긴 동안에도 계속 흐른다. */
  setSuppressed(suppressed: boolean) {
    this.suppressed = suppressed;
    this.refreshVisibility();
  }

  private refreshVisibility() {
    this.setVisible(
      this.endsAt !== null && !this.suppressed && !this.hiddenPhase,
    );
  }

  /** 남은 초가 바뀌었으면 숫자와 색을 다시 그린다. 매 프레임 불러도 된다. */
  tick(now: Timestamp) {
    if (this.endsAt === null) return;

    const seconds = Math.max(0, Math.ceil((this.endsAt - now) / 1000));
    if (seconds === this.shownSeconds) return;
    this.shownSeconds = seconds;

    const urgent = seconds <= PHASE_CLOCK.urgentAt;
    this.label.setText(formatSeconds(seconds));
    if (urgent !== this.urgent) {
      this.urgent = urgent;
      this.label.setColor(cssVar(urgent ? '--blood' : '--ink'));
      this.drawIcon();
    }
  }

  /** 테두리 원과 12시·3시를 가리키는 두 바늘. 위험할 때는 위험 색으로 칠한다. */
  private drawIcon() {
    const { iconRadius: r, outline } = PHASE_CLOCK;
    const color = cssColor(this.urgent ? '--blood' : '--ink');

    this.icon.clear();
    this.icon.lineStyle(outline, color);
    this.icon.strokeCircle(0, 0, r);
    this.icon.lineBetween(0, 0, 0, -r * 0.55);
    this.icon.lineBetween(0, 0, r * 0.45, 0);
    this.icon.fillStyle(color);
    this.icon.fillCircle(0, 0, outline * 0.6);
  }
}

/** 이름표와 같은 양피지 판. 아래로 잉크 그림자를 깐다. */
export function createPlate(
  scene: Phaser.Scene,
  width: number,
  height: number,
) {
  const { radius, shadow, outline } = PHASE_CLOCK;
  const plate = new Phaser.GameObjects.Graphics(scene);

  plate.fillStyle(cssColor('--ink'));
  plate.fillRoundedRect(
    -width / 2,
    -height / 2 + shadow,
    width,
    height,
    radius,
  );
  plate.fillStyle(cssColor('--parchment'));
  plate.lineStyle(outline, cssColor('--ink'));
  plate.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
  plate.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
  return plate;
}
