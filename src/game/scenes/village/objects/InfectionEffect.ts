import { WORLD_HEIGHT, WORLD_WIDTH } from '@/game/bridge';
import { cssColor } from '@/game/theme';
import Phaser from 'phaser';
import { INFECTION } from '../config';

function wait(scene: Phaser.Scene, ms: number) {
  return new Promise<void>((resolve) => scene.time.delayedCall(ms, resolve));
}

/**
 * 마을 전체에 붉은 안개가 깔렸다가 걷히는 감염 효과를 재생하고, 효과가 끝나면 resolve된다.
 * 누가 감염되었는지 드러나지 않도록 특정 좌석이 아닌 월드 전체를 덮는다.
 * 효과 오브젝트는 layer에 넣었다가 끝나면 지운다.
 */
export async function playInfectionEffect(layer: Phaser.GameObjects.Container) {
  const { scene } = layer;
  const color = cssColor('--blood');
  const { fadeInMs, holdMs, fadeOutMs, band, drift } = INFECTION;
  const totalMs = fadeInMs + holdMs + fadeOutMs;

  const shade = new Phaser.GameObjects.Rectangle(
    scene,
    0,
    0,
    WORLD_WIDTH,
    WORLD_HEIGHT,
    color,
  )
    .setOrigin(0)
    .setAlpha(0);
  const puffs = Array.from({ length: INFECTION.puffCount }, () => {
    const puff = new Phaser.GameObjects.Graphics(scene)
      .setPosition(
        Phaser.Math.Between(0, WORLD_WIDTH),
        Phaser.Math.Between(band.top, band.bottom),
      )
      .setAlpha(0);
    drawPuff(puff, color);
    return puff;
  });
  layer.add([shade, ...puffs]);

  // 안개 덩어리는 연출 내내 한쪽으로 천천히 흐른다.
  puffs.forEach((puff) => {
    scene.tweens.add({
      targets: puff,
      x: puff.x + Phaser.Math.Between(-drift, drift),
      duration: totalMs,
      ease: 'Sine.easeInOut',
    });
  });
  scene.tweens.add({
    targets: shade,
    alpha: INFECTION.shadeAlpha,
    duration: fadeInMs,
    ease: 'Sine.easeOut',
  });
  scene.tweens.add({
    targets: puffs,
    alpha: 1,
    duration: fadeInMs,
    ease: 'Sine.easeOut',
  });

  await wait(scene, fadeInMs + holdMs);
  scene.tweens.add({
    targets: [shade, ...puffs],
    alpha: 0,
    duration: fadeOutMs,
    ease: 'Sine.easeIn',
  });
  await wait(scene, fadeOutMs);
  scene.tweens.killTweensOf([shade, ...puffs]);
  shade.destroy();
  puffs.forEach((puff) => puff.destroy());
}

/** 가운데로 갈수록 짙어지도록 반투명 타원을 겹쳐 그린다. */
function drawPuff(graphics: Phaser.GameObjects.Graphics, color: number) {
  const { width, height, alpha, steps } = INFECTION.puff;
  graphics.fillStyle(color, alpha);
  for (let step = 0; step < steps; step++) {
    const t = 1 - step / steps;
    graphics.fillEllipse(0, 0, width * t, height * t);
  }
}
