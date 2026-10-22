import { cssColor } from '@/game/theme';
import Phaser from 'phaser';
import { SOUNDS } from '../assets';
import { HEAL } from '../config';
import type { Rect } from '../layout';
import { playSfx } from '../sound';

const CROSS_TEXTURE = 'fx_heal_cross';

function wait(scene: Phaser.Scene, ms: number) {
  return new Promise<void>((resolve) => scene.time.delayedCall(ms, resolve));
}

/**
 * 치료 효과를 재생하고, 효과가 끝나면 resolve된다.
 * target은 캐릭터가 차지하는 월드 영역이며, 효과 오브젝트는 layer에 넣었다가 끝나면 지운다.
 */
export async function playHealEffect(
  layer: Phaser.GameObjects.Container,
  target: Rect,
) {
  const { scene } = layer;
  const origin = {
    x: (target.left + target.right) / 2,
    y: (target.top + target.bottom) / 2,
  };
  ensureCrossTexture(scene);

  const glow = new Phaser.GameObjects.Graphics(scene)
    .setPosition(origin.x, origin.y)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0);
  drawGlow(glow);

  const { zone } = HEAL;
  const emitter = new Phaser.GameObjects.Particles.ParticleEmitter(
    scene,
    origin.x,
    origin.y,
    CROSS_TEXTURE,
    {
      frequency: HEAL.frequency,
      lifespan: HEAL.lifespan,
      scale: HEAL.scale,
      alpha: { start: 1, end: 0, ease: 'Quad.easeIn' },
      speedX: HEAL.speedX,
      speedY: HEAL.speedY,
      tint: [cssColor('--cloak-lime'), cssColor('--cloak-green')],
      emitZone: {
        type: 'random',
        source: new Phaser.Geom.Rectangle(
          -zone.width / 2,
          -zone.height / 2,
          zone.width,
          zone.height,
        ),
        quantity: 1,
      },
    },
  );
  // 빛은 가산 합성이라 캐릭터 위에 겹쳐도 캐릭터가 초록빛으로 물들어 보인다.
  layer.add([glow, emitter]);
  playSfx(scene, SOUNDS.heal);

  scene.tweens.chain({
    targets: glow,
    tweens: [
      { alpha: 1, duration: HEAL.glowInMs, ease: 'Sine.easeOut' },
      {
        alpha: HEAL.pulseAlpha,
        duration: HEAL.pulseMs / 2,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      },
    ],
  });

  await wait(scene, HEAL.durationMs);
  emitter.stop();
  scene.tweens.killTweensOf(glow);
  scene.tweens.add({
    targets: glow,
    alpha: 0,
    duration: HEAL.glowOutMs,
  });
  // 이미 나온 빛 조각이 모두 사라진 뒤에 지운다.
  await wait(scene, Math.max(HEAL.lifespan.max, HEAL.glowOutMs));
  emitter.destroy();
  glow.destroy();
}

/** 가운데로 갈수록 밝아지도록 반투명 타원을 겹쳐 그린다. */
function drawGlow(graphics: Phaser.GameObjects.Graphics) {
  const { width, height, alpha, steps } = HEAL.glow;
  graphics.fillStyle(cssColor('--cloak-lime'), alpha);
  for (let step = 0; step < steps; step++) {
    const t = 1 - step / steps;
    graphics.fillEllipse(0, 0, width * t, height * t);
  }
}

/** 잉크 외곽선 십자. 흰색으로 그려 두고 파티클 tint로 색을 입힌다. */
function ensureCrossTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(CROSS_TEXTURE)) return;

  const size = HEAL.textureSize;
  const outline = size / 10;
  const arm = size * 0.34;
  const inset = outline / 2;
  const reach = size - outline;
  const near = (size - arm) / 2;
  const far = near + arm;
  const points = [
    [near, inset],
    [far, inset],
    [far, near],
    [reach + inset, near],
    [reach + inset, far],
    [far, far],
    [far, reach + inset],
    [near, reach + inset],
    [near, far],
    [inset, far],
    [inset, near],
    [near, near],
  ].map(([x, y]) => new Phaser.Math.Vector2(x, y));

  const graphics = new Phaser.GameObjects.Graphics(scene);
  graphics.fillStyle(0xffffff);
  graphics.lineStyle(outline, cssColor('--ink'));
  graphics.fillPoints(points, true);
  graphics.strokePoints(points, true, true);
  graphics.generateTexture(CROSS_TEXTURE, size, size);
  graphics.destroy();
}
