import { cssColor } from '@/game/theme';
import Phaser from 'phaser';
import { PHASE_CLOCK, SETTINGS_BUTTON } from '../config';
import { createPlate } from './PhaseClock';

/**
 * 톱니바퀴가 그려진 정사각형 양피지 버튼. 타이머와 같은 판 모양이다.
 * 생성 시 씬에 추가된다. 원점은 판(그림자 제외)의 가운데.
 * 누르는 동안 살짝 작아지고, 버튼 위에서 떼야 onClick을 부른다.
 */
export class SettingsButton extends Phaser.GameObjects.Container {
  readonly plateWidth: number;
  /** 그림자를 포함한 판 높이. */
  readonly plateHeight: number;
  /** 누르면 작아지는 판·아이콘. */
  private face: Phaser.GameObjects.Container;
  private pressed = false;

  /** size는 그림자를 뺀 판 한 변. 타이머 판과 높이를 맞춘다. */
  constructor(scene: Phaser.Scene, size: number, onClick: () => void) {
    super(scene, 0, 0);

    const { shadow } = PHASE_CLOCK;
    this.plateWidth = size;
    this.plateHeight = size + shadow;

    this.face = new Phaser.GameObjects.Container(scene, 0, 0, [
      createPlate(scene, size, size),
      createGearIcon(scene),
    ]);

    const zone = new Phaser.GameObjects.Zone(
      scene,
      0,
      shadow / 2,
      size,
      this.plateHeight,
    )
      .setInteractive()
      .on(Phaser.Input.Events.POINTER_DOWN, () => this.setPressed(true))
      .on(Phaser.Input.Events.POINTER_OUT, () => this.setPressed(false))
      .on(Phaser.Input.Events.POINTER_UP, () => {
        if (!this.pressed) return;
        this.setPressed(false);
        onClick();
      });
    if (zone.input) zone.input.cursor = 'pointer';

    this.add([this.face, zone]);
    scene.add.existing(this);
  }

  private setPressed(pressed: boolean) {
    this.pressed = pressed;
    this.face.setScale(pressed ? SETTINGS_BUTTON.pressedScale : 1);
  }
}

/**
 * 사다리꼴 톱니가 고르게 돋은 톱니바퀴와 가운데 구멍. 잉크 선으로만 그리며 가운데가 원점이다.
 * 톱니 하나가 차지하는 각도에서 뿌리는 넓게, 끝은 좁게 잡아 톱니가 끝으로 갈수록 가늘어진다.
 */
function createGearIcon(scene: Phaser.Scene) {
  const { iconSize, teeth, rootRatio, holeRatio } = SETTINGS_BUTTON;
  const outer = iconSize / 2;
  const root = outer * rootRatio;
  const step = (Math.PI * 2) / teeth;
  const point = (radius: number, angle: number) =>
    new Phaser.Math.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);

  const outline = Array.from({ length: teeth }, (_, i) => {
    const start = i * step - Math.PI / 2;
    return [
      point(root, start),
      point(outer, start + step * 0.15),
      point(outer, start + step * 0.4),
      point(root, start + step * 0.55),
    ];
  }).flat();

  const icon = new Phaser.GameObjects.Graphics(scene);
  icon.lineStyle(PHASE_CLOCK.outline, cssColor('--ink'));
  icon.strokePoints(outline, true, true);
  icon.strokeCircle(0, 0, outer * holeRatio);
  return icon;
}
