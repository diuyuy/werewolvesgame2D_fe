import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import Phaser from 'phaser';
import { SUSPECT_SIGN } from '../config';
import { playTweenChain } from '../tween';

/**
 * 탐정 결과의 용의자 팻말. 몸통 앞에 붙인 양피지 판에 핏빛 글자로 "용의자"를 쓴다.
 * 원점은 캐릭터 발이며, 캐릭터 그림에 달아 함께 들썩이고 쓰러진다.
 */
export class SuspectSign extends Phaser.GameObjects.Container {
  private facingLeft = false;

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
    this.facingLeft = left;
    const { center, angle } = SUSPECT_SIGN;
    const direction = left ? -1 : 1;
    return this.setPosition(center.x * direction, center.y).setAngle(
      angle * direction,
    );
  }

  /**
   * 크게 기울어진 채 앞에서 날아와 몸통에 탁 붙고, 붙는 순간 납작하게 눌렸다 돌아온다. 끝나면 resolve된다.
   * 탐정 공개 연출에서 쓴다.
   */
  slap(): Promise<void> {
    const { angle, slapFromScale, slapFromAngle, slapInMs, squash, squashMs } =
      SUSPECT_SIGN;
    const direction = this.facingLeft ? -1 : 1;

    this.scene.tweens.killTweensOf(this);
    this.setScale(slapFromScale)
      .setAlpha(0)
      .setAngle(slapFromAngle * direction);

    return playTweenChain(this.scene, {
      targets: this,
      tweens: [
        {
          scale: 1,
          alpha: 1,
          angle: angle * direction,
          duration: slapInMs,
          ease: 'Quad.easeIn',
        },
        {
          scaleX: squash.scaleX,
          scaleY: squash.scaleY,
          duration: squashMs,
          ease: 'Quad.easeOut',
          yoyo: true,
        },
      ],
    });
  }
}
