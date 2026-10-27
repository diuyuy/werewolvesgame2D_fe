import Phaser from 'phaser';
import { TEXTURES } from '../assets';
import { LASSO } from '../config';
import { playTweenChain } from '../tween';

/**
 * 카우보이 올가미에 묶인 대상의 몸통을 두르는 밧줄. 원점은 캐릭터 발이며,
 * 캐릭터 그림에 달아 함께 들썩이고 쓰러진다.
 */
export class LassoRope extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene) {
    super(scene);

    const { origin, scale } = LASSO;
    const rope = new Phaser.GameObjects.Image(scene, 0, 0, TEXTURES.lasso)
      .setOrigin(origin.x, origin.y)
      .setScale(scale.x, scale.y);

    this.add(rope);
  }

  /** 캐릭터가 바라보는 방향에 맞춰 위치를 뒤집는다. 밧줄 그림은 좌우 대칭이라 뒤집지 않는다. */
  face(left: boolean) {
    const { center } = LASSO;
    return this.setPosition(center.x * (left ? -1 : 1), center.y);
  }

  /**
   * 머리 위에서 크게 벌어진 채 떨어져 몸통에 감기고, 조이는 순간 가로로 눌렸다 돌아온다. 끝나면 resolve된다.
   * 낮 투표 시작 연출에서 쓴다.
   */
  throwIn(): Promise<void> {
    const { center, dropHeight, dropFromScale, dropMs, squash, squashMs } =
      LASSO;

    this.scene.tweens.killTweensOf(this);
    this.setScale(dropFromScale)
      .setAlpha(0)
      .setY(center.y - dropHeight);

    return playTweenChain(this.scene, {
      targets: this,
      tweens: [
        {
          scale: 1,
          alpha: 1,
          y: center.y,
          duration: dropMs,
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
