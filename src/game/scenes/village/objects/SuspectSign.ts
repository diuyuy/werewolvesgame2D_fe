import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import Phaser from 'phaser';
import { SUSPECT_SIGN } from '../config';

/**
 * 탐정 결과의 용의자 팻말. 몸통 앞에 붙인 양피지 판에 핏빛 글자로 "용의자"를 쓴다.
 * 원점은 캐릭터 발이며, 캐릭터 그림에 달아 함께 들썩이고 쓰러진다.
 */
export class SuspectSign extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene) {
    super(scene);

    const { fontSize, paddingX, paddingY, radius, outline, shadow } =
      SUSPECT_SIGN;

    const label = new Phaser.GameObjects.Text(scene, 0, 0, '용의자', {
      fontFamily: cssVar('--typeface-display'),
      fontSize: `${fontSize}px`,
      color: cssVar('--blood'),
      // 카메라 zoom만큼 텍스트 캔버스도 크게 그려야 선명하다.
      resolution: RENDER_SCALE,
    }).setOrigin(0.5);

    const width = label.width + paddingX * 2;
    const height = label.height + paddingY * 2;
    const left = -width / 2;
    const top = -height / 2;

    const graphics = new Phaser.GameObjects.Graphics(scene);
    graphics.fillStyle(cssColor('--ink'));
    graphics.fillRoundedRect(left, top + shadow, width, height, radius);
    graphics.fillStyle(cssColor('--parchment'));
    graphics.lineStyle(outline, cssColor('--ink'));
    graphics.fillRoundedRect(left, top, width, height, radius);
    graphics.strokeRoundedRect(left, top, width, height, radius);

    this.add([graphics, label]);
  }

  /** 캐릭터가 바라보는 방향에 맞춰 위치와 기울기를 뒤집는다. 글자는 뒤집지 않는다. */
  face(left: boolean) {
    const { center, angle } = SUSPECT_SIGN;
    const direction = left ? -1 : 1;
    return this.setPosition(center.x * direction, center.y).setAngle(
      angle * direction,
    );
  }
}
