import { cssColor } from '@/game/theme';
import Phaser from 'phaser';
import { AIM_RETICLE } from '../config';

/** 사격자가 고른 대상 위에 뜨는 조준선. 생성 시 씬에 추가되며 처음에는 숨겨져 있다. */
export class AimReticle extends Phaser.GameObjects.Container {
  private target: { x: number; y: number } | null = null;
  private reducedMotion: boolean;

  constructor(scene: Phaser.Scene, reducedMotion: boolean) {
    super(scene, 0, 0);
    this.reducedMotion = reducedMotion;

    const graphics = new Phaser.GameObjects.Graphics(scene);
    // 잉크 외곽선을 굵게 먼저 그리고 그 위에 핏빛 선을 겹친다.
    drawReticle(graphics, AIM_RETICLE.width + AIM_RETICLE.outline * 2, '--ink');
    drawReticle(graphics, AIM_RETICLE.width, '--blood');

    this.add(graphics).setVisible(false);
    scene.add.existing(this);

    // 회전은 그림에, 나타나는 효과는 컨테이너에 걸어 서로의 트윈을 끊지 않게 한다.
    if (!reducedMotion) {
      scene.tweens.add({
        targets: graphics,
        angle: 360,
        duration: AIM_RETICLE.spinMs,
        repeat: -1,
      });
    }
  }

  /** 대상(월드 좌표) 위로 옮긴다. 새 대상이면 크게 나타났다가 줄어든다. null이면 숨긴다. */
  aimAt(target: { x: number; y: number } | null) {
    const changed =
      target?.x !== this.target?.x || target?.y !== this.target?.y;
    this.target = target;
    if (!target) {
      this.setVisible(false);
      return;
    }

    this.setPosition(target.x, target.y).setVisible(true);
    if (!changed || this.reducedMotion) return;

    this.scene.tweens.killTweensOf(this);
    this.setScale(AIM_RETICLE.popScale);
    this.scene.tweens.add({
      targets: this,
      scale: 1,
      duration: AIM_RETICLE.popMs,
      ease: 'Back.easeOut',
    });
  }
}

/** 원과 원을 가로지르는 상하좌우 눈금. */
function drawReticle(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  color: string,
) {
  const { radius, tickOuter, tickInner } = AIM_RETICLE;

  graphics.lineStyle(width, cssColor(color));
  graphics.strokeCircle(0, 0, radius);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    graphics.lineBetween(
      cos * (radius - tickInner),
      sin * (radius - tickInner),
      cos * (radius + tickOuter),
      sin * (radius + tickOuter),
    );
  }
}
