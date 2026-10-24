import Phaser from 'phaser';
import { TEXTURES } from '../assets';
import { DETECTIVE_MARK } from '../config';
import { playTween } from '../tween';

/**
 * 공개된 탐정의 머리 위에 띄우는 돋보기. 원점은 표시 아래 끝 가운데.
 * 좌석이 위치를 옮겨도 튀어나오는 연출이 끊기지 않도록 돋보기 그림은 안쪽에 두고 그것만 움직인다.
 */
export class DetectiveMark extends Phaser.GameObjects.Container {
  private image: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    super(scene);
    this.image = new Phaser.GameObjects.Image(
      scene,
      0,
      0,
      TEXTURES.detectiveMark,
    )
      .setOrigin(0.5, 1)
      .setDisplaySize(DETECTIVE_MARK.size, DETECTIVE_MARK.size);
    this.add(this.image);
  }

  /** 캐릭터가 바라보는 방향으로 돋보기를 든 것처럼 좌우를 뒤집는다. 원본은 손잡이가 오른쪽 아래를 향한다. */
  face(left: boolean) {
    this.image.setFlipX(left);
    return this;
  }

  /**
   * 머리에서 기울어진 채 작게 솟아올라 제자리에 똑바로 선다. 끝나면 resolve된다.
   * 탐정 공개 연출에서 쓴다.
   */
  pop(): Promise<void> {
    const { size, popFromAngle, popRise, popMs } = DETECTIVE_MARK;
    const { image } = this;
    const direction = image.flipX ? -1 : 1;

    this.scene.tweens.killTweensOf(image);
    image
      .setDisplaySize(0, 0)
      .setAlpha(0)
      .setY(popRise)
      .setAngle(popFromAngle * direction);

    return playTween(this.scene, {
      targets: image,
      y: 0,
      displayWidth: size,
      displayHeight: size,
      angle: 0,
      alpha: { value: 1, duration: popMs / 3 },
      duration: popMs,
      ease: 'Back.easeOut',
    });
  }
}
