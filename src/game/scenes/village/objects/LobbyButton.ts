import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import Phaser from 'phaser';
import { LOBBY_BUTTON, PHASE_CLOCK } from '../config';
import { createPlate } from './PhaseClock';

/**
 * 되돌아가기 화살표 + "로비로"가 적힌 양피지 버튼. 타이머와 같은 판 모양이다.
 * 생성 시 씬에 추가되며 처음에는 숨겨 둔다. 원점은 판(그림자 제외)의 가운데.
 * 누르는 동안 살짝 작아지고, 버튼 위에서 떼야 onClick을 부른다.
 */
export class LobbyButton extends Phaser.GameObjects.Container {
  readonly plateWidth: number;
  /** 그림자를 포함한 판 높이. */
  readonly plateHeight: number;
  /** 누르면 작아지는 판·아이콘·글자. */
  private face: Phaser.GameObjects.Container;
  private pressed = false;

  constructor(scene: Phaser.Scene, onClick: () => void) {
    super(scene, 0, 0);

    const { paddingX, paddingY, iconGap, shadow, fontSize } = PHASE_CLOCK;
    const { iconSize, label: text } = LOBBY_BUTTON;
    const label = new Phaser.GameObjects.Text(scene, 0, 0, text, {
      fontFamily: cssVar('--typeface-display'),
      fontSize: `${fontSize}px`,
      color: cssVar('--ink'),
      // 카메라 zoom만큼 텍스트 캔버스도 크게 그려야 선명하다.
      resolution: RENDER_SCALE,
    }).setOrigin(0.5);

    const width = paddingX * 2 + iconSize + iconGap + label.width;
    const height = Math.max(label.height, iconSize) + paddingY * 2;
    this.plateWidth = width;
    this.plateHeight = height + shadow;

    const left = -width / 2 + paddingX;
    const icon = createUndoIcon(scene).setX(left + iconSize / 2);
    label.setX(left + iconSize + iconGap + label.width / 2);

    this.face = new Phaser.GameObjects.Container(scene, 0, 0, [
      createPlate(scene, width, height),
      icon,
      label,
    ]);

    const zone = new Phaser.GameObjects.Zone(
      scene,
      0,
      shadow / 2,
      width,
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
    this.setVisible(false);
    scene.add.existing(this);
  }

  private setPressed(pressed: boolean) {
    this.pressed = pressed;
    this.face.setScale(pressed ? LOBBY_BUTTON.pressedScale : 1);
  }
}

/**
 * 왼쪽을 가리키는 화살촉과, 오른쪽으로 갔다가 아래에서 되돌아오는 꼬리 (lucide Undo2 모양).
 * 24×24 격자 좌표로 그리고 가운데를 원점에 맞춘다.
 */
function createUndoIcon(scene: Phaser.Scene) {
  const { iconSize } = LOBBY_BUTTON;
  const scale = iconSize / 24;
  const icon = new Phaser.GameObjects.Graphics(scene).setScale(scale);
  const offset = -12;

  // 선 굵기는 확대 전 값이므로 타이머 테두리와 같아 보이도록 나눠 준다.
  icon.lineStyle(PHASE_CLOCK.outline / scale, cssColor('--ink'));
  icon.beginPath();
  icon.moveTo(9 + offset, 14 + offset);
  icon.lineTo(4 + offset, 9 + offset);
  icon.lineTo(9 + offset, 4 + offset);
  icon.strokePath();
  icon.beginPath();
  icon.moveTo(4 + offset, 9 + offset);
  icon.lineTo(14.5 + offset, 9 + offset);
  icon.arc(14.5 + offset, 14.5 + offset, 5.5, -Math.PI / 2, Math.PI / 2, false);
  icon.lineTo(11 + offset, 20 + offset);
  icon.strokePath();
  return icon;
}
