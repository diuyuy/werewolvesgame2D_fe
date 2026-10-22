import { cssColor } from '@/game/theme';
import Phaser from 'phaser';
import { SOUNDS } from '../assets';
import { MAYOR_INAUGURATION } from '../config';
import type { Rect } from '../layout';
import { playSfx } from '../sound';

const STAR_TEXTURE = 'fx_mayor_star';

function wait(scene: Phaser.Scene, ms: number) {
  return new Promise<void>((resolve) => scene.time.delayedCall(ms, resolve));
}

/**
 * 시장 취임 효과를 재생하고, 효과가 끝나면 resolve된다.
 * 대상 주위에 금빛이 차오르고 별가루가 솟는다. 빛이 다 차오르면 onCrowned를 부른다.
 * target은 캐릭터가 차지하는 월드 영역이며, 효과 오브젝트는 layer에 넣었다가 끝나면 지운다.
 */
export async function playMayorEffect(
  layer: Phaser.GameObjects.Container,
  target: Rect,
  onCrowned?: () => void,
) {
  const { scene } = layer;
  const origin = {
    x: (target.left + target.right) / 2,
    y: (target.top + target.bottom) / 2,
  };
  ensureStarTexture(scene);

  const glow = new Phaser.GameObjects.Graphics(scene)
    .setPosition(origin.x, origin.y)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0);
  drawGlow(glow);

  const { zone } = MAYOR_INAUGURATION;
  const emitter = new Phaser.GameObjects.Particles.ParticleEmitter(
    scene,
    origin.x,
    origin.y,
    STAR_TEXTURE,
    {
      frequency: MAYOR_INAUGURATION.frequency,
      lifespan: MAYOR_INAUGURATION.lifespan,
      scale: MAYOR_INAUGURATION.scale,
      alpha: { start: 1, end: 0, ease: 'Quad.easeIn' },
      speedX: MAYOR_INAUGURATION.speedX,
      speedY: MAYOR_INAUGURATION.speedY,
      rotate: { min: -30, max: 30 },
      tint: [cssColor('--lantern'), cssColor('--parchment')],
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
  // 빛은 가산 합성이라 캐릭터 위에 겹쳐도 캐릭터가 금빛으로 물들어 보인다.
  layer.add([glow, emitter]);
  playSfx(scene, SOUNDS.upgrade);

  scene.tweens.chain({
    targets: glow,
    tweens: [
      {
        alpha: 1,
        duration: MAYOR_INAUGURATION.glowInMs,
        ease: 'Sine.easeOut',
      },
      {
        alpha: MAYOR_INAUGURATION.pulseAlpha,
        duration: MAYOR_INAUGURATION.pulseMs / 2,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      },
    ],
  });

  await wait(scene, MAYOR_INAUGURATION.starAtMs);
  onCrowned?.();
  await wait(
    scene,
    MAYOR_INAUGURATION.durationMs - MAYOR_INAUGURATION.starAtMs,
  );
  emitter.stop();
  scene.tweens.killTweensOf(glow);
  scene.tweens.add({
    targets: glow,
    alpha: 0,
    duration: MAYOR_INAUGURATION.glowOutMs,
  });
  // 이미 나온 별가루가 모두 사라진 뒤에 지운다.
  await wait(
    scene,
    Math.max(MAYOR_INAUGURATION.lifespan.max, MAYOR_INAUGURATION.glowOutMs),
  );
  emitter.destroy();
  glow.destroy();
}

/** 가운데로 갈수록 밝아지도록 반투명 타원을 겹쳐 그린다. */
function drawGlow(graphics: Phaser.GameObjects.Graphics) {
  const { width, height, alpha, steps } = MAYOR_INAUGURATION.glow;
  graphics.fillStyle(cssColor('--lantern'), alpha);
  for (let step = 0; step < steps; step++) {
    const t = 1 - step / steps;
    graphics.fillEllipse(0, 0, width * t, height * t);
  }
}

/** 잉크 외곽선 오각 별. 흰색으로 그려 두고 파티클 tint로 색을 입힌다. */
function ensureStarTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(STAR_TEXTURE)) return;

  const size = MAYOR_INAUGURATION.textureSize;
  const outline = size / 12;
  const radius = (size - outline) / 2;
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    // 첫 꼭짓점이 위를 향하도록 -90도에서 시작한다.
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    return new Phaser.Math.Vector2(
      size / 2 + r * Math.cos(angle),
      size / 2 + r * Math.sin(angle),
    );
  });

  const graphics = new Phaser.GameObjects.Graphics(scene);
  graphics.fillStyle(0xffffff);
  graphics.lineStyle(outline, cssColor('--ink'));
  graphics.fillPoints(points, true);
  graphics.strokePoints(points, true, true);
  graphics.generateTexture(STAR_TEXTURE, size, size);
  graphics.destroy();
}
