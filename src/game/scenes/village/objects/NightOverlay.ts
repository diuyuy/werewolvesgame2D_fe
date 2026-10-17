import { WORLD_HEIGHT, WORLD_WIDTH } from '@/game/bridge';
import { cssColor } from '@/game/theme';
import Phaser from 'phaser';
import { NIGHT } from '../config';

/** 낮 배경 위에 덮는 달빛 막과 가로등 빛. 생성 시 씬에 추가되며 처음에는 꺼져 있다. */
export class NightOverlay extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);

    const shade = new Phaser.GameObjects.Rectangle(
      scene,
      0,
      0,
      WORLD_WIDTH,
      WORLD_HEIGHT,
      cssColor('--moonlit'),
      NIGHT.shadeAlpha,
    ).setOrigin(0);

    const light = new Phaser.GameObjects.Graphics(scene).setBlendMode(
      Phaser.BlendModes.ADD,
    );
    drawGlow(light, NIGHT.lantern, cssColor('--lantern'));

    this.add([shade, light]).setAlpha(0);
    scene.add.existing(this);
  }

  /** 밤이면 연출을 켜고, 아니면 끈다. animate면 서서히 바뀐다. */
  setNight(night: boolean, animate: boolean) {
    const alpha = night ? 1 : 0;

    this.scene.tweens.killTweensOf(this);
    if (!animate) {
      this.setAlpha(alpha);
      return;
    }

    this.scene.tweens.add({
      targets: this,
      alpha,
      duration: NIGHT.fadeMs,
      ease: 'Sine.easeInOut',
    });
  }
}

/** 바깥쪽부터 점점 작아지는 반투명 타원을 겹쳐 가운데가 가장 밝은 빛을 그린다. */
function drawGlow(
  graphics: Phaser.GameObjects.Graphics,
  glow: { x: number; y: number; width: number; height: number; alpha: number },
  color: number,
) {
  for (let step = 0; step < NIGHT.glowSteps; step++) {
    const scale = 1 - step / NIGHT.glowSteps;
    graphics.fillStyle(color, glow.alpha);
    graphics.fillEllipse(
      glow.x,
      glow.y,
      glow.width * scale,
      glow.height * scale,
    );
  }
}
