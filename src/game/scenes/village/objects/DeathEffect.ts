import { cssColor } from '@/game/theme';
import type { DeathCause } from '@/types/types';
import Phaser from 'phaser';
import { BUBBLES, CLAW, LIGHTNING } from '../config';
import type { Rect } from '../layout';

const BUBBLE_TEXTURE = 'fx_bubble';

type Point = { x: number; y: number };

/**
 * 사망 원인별 효과를 재생하고, 효과가 끝나면 resolve된다.
 * target은 캐릭터가 차지하는 월드 영역이며, 효과 오브젝트는 layer에 넣었다가 끝나면 지운다.
 * 밤에 일어나지 않는 원인(투표·사격)은 효과 없이 바로 끝난다.
 */
export function playDeathEffect(
  layer: Phaser.GameObjects.Container,
  cause: DeathCause,
  target: Rect,
): Promise<void> {
  switch (cause) {
    case 'WOLF_ATTACK':
      return playClaw(layer, target, cssColor('--blood'));
    case 'WHITE_WOLF_ATTACK':
      return playClaw(layer, target, cssColor('--cloak-white'));
    case 'DEATH_POTION':
      return playBubbles(layer, target);
    case 'WIZARD_GUESS':
    case 'WIZARD_BACKFIRE':
      return playLightning(layer, target);
    default:
      return Promise.resolve();
  }
}

function wait(scene: Phaser.Scene, ms: number) {
  return new Promise<void>((resolve) => scene.time.delayedCall(ms, resolve));
}

function center(target: Rect): Point {
  return {
    x: (target.left + target.right) / 2,
    y: (target.top + target.bottom) / 2,
  };
}

/** 오른쪽 위에서 왼쪽 아래로 그어지는 발톱 자국이 차례로 나타났다가 사라진다. */
async function playClaw(
  layer: Phaser.GameObjects.Container,
  target: Rect,
  color: number,
) {
  const { scene } = layer;
  const origin = center(target);
  const slashes = Array.from({ length: CLAW.count }, (_, i) => {
    const graphics = new Phaser.GameObjects.Graphics(scene);
    layer.add(graphics);

    // 자국 진행 방향(d)과 수직 방향(n)으로 나란히 놓는다.
    const offset = (i - (CLAW.count - 1) / 2) * CLAW.spacing;
    const start = {
      x: origin.x + (CLAW.length / 2 + offset) * Math.SQRT1_2,
      y: origin.y + (offset - CLAW.length / 2) * Math.SQRT1_2,
    };
    return { graphics, start };
  });

  scene.cameras.main.shake(CLAW.slashMs * CLAW.count, 0.004);
  await Promise.all(
    slashes.map(
      ({ graphics, start }, i) =>
        new Promise<void>((resolve) => {
          scene.tweens.addCounter({
            from: 0,
            to: 1,
            duration: CLAW.slashMs,
            delay: i * CLAW.staggerMs,
            ease: 'Quad.easeOut',
            onUpdate: (tween) =>
              drawSlash(graphics, start, tween.getValue() ?? 0, color),
            onComplete: () => resolve(),
          });
        }),
    ),
  );

  await wait(scene, CLAW.holdMs);
  await fadeOut(
    slashes.map(({ graphics }) => graphics),
    CLAW.fadeMs,
  );
}

/** 가운데가 가장 굵고 양 끝이 뾰족한 자국을 progress(0~1)만큼만 그린다. */
function drawSlash(
  graphics: Phaser.GameObjects.Graphics,
  start: Point,
  progress: number,
  color: number,
) {
  const steps = 16;
  const left: Phaser.Math.Vector2[] = [];
  const right: Phaser.Math.Vector2[] = [];

  for (let step = 0; step <= steps; step++) {
    const t = (progress * step) / steps;
    const along = CLAW.length * t * Math.SQRT1_2;
    const half = (CLAW.width / 2) * Math.sin(Math.PI * t);
    const x = start.x - along;
    const y = start.y + along;
    // 진행 방향 (-1, 1)에 수직인 (1, 1) 방향으로 폭을 준다.
    left.push(
      new Phaser.Math.Vector2(x + half * Math.SQRT1_2, y + half * Math.SQRT1_2),
    );
    right.push(
      new Phaser.Math.Vector2(x - half * Math.SQRT1_2, y - half * Math.SQRT1_2),
    );
  }

  const outline = [...left, ...right.reverse()];
  graphics.clear();
  graphics.fillStyle(color);
  graphics.lineStyle(CLAW.outline, cssColor('--ink'));
  graphics.fillPoints(outline, true);
  graphics.strokePoints(outline, true, true);
}

/** 몸통에서 독 거품이 피어오르다 터지듯 사라진다. */
async function playBubbles(layer: Phaser.GameObjects.Container, target: Rect) {
  const { scene } = layer;
  const origin = center(target);
  ensureBubbleTexture(scene);

  const { zone } = BUBBLES;
  const emitter = new Phaser.GameObjects.Particles.ParticleEmitter(
    scene,
    origin.x,
    origin.y,
    BUBBLE_TEXTURE,
    {
      frequency: BUBBLES.frequency,
      lifespan: BUBBLES.lifespan,
      scale: BUBBLES.scale,
      alpha: { start: 1, end: 0, ease: 'Quad.easeIn' },
      speedX: BUBBLES.speedX,
      speedY: BUBBLES.speedY,
      tint: [cssColor('--arcane'), cssColor('--cloak-purple')],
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
  layer.add(emitter);

  await wait(scene, BUBBLES.durationMs);
  emitter.stop();
  // 이미 나온 거품이 모두 사라진 뒤에 지운다.
  await wait(scene, BUBBLES.lifespan.max);
  emitter.destroy();
}

/** 잉크 외곽선 원. 흰색으로 그려 두고 파티클 tint로 색을 입힌다. */
function ensureBubbleTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(BUBBLE_TEXTURE)) return;

  const radius = BUBBLES.textureRadius;
  const graphics = new Phaser.GameObjects.Graphics(scene);
  graphics.fillStyle(0xffffff);
  graphics.lineStyle(radius / 6, cssColor('--ink'));
  graphics.fillCircle(radius, radius, radius * 0.88);
  graphics.strokeCircle(radius, radius, radius * 0.88);
  graphics.generateTexture(BUBBLE_TEXTURE, radius * 2, radius * 2);
  graphics.destroy();
}

/** 머리 위로 지그재그 번개가 매번 다른 모양으로 몇 번 깜빡이며 내리친다. */
async function playLightning(
  layer: Phaser.GameObjects.Container,
  target: Rect,
) {
  const { scene } = layer;
  const camera = scene.cameras.main;
  const graphics = new Phaser.GameObjects.Graphics(scene);
  layer.add(graphics);

  const end = { x: (target.left + target.right) / 2, y: target.top };
  for (let flicker = 0; flicker < LIGHTNING.flickers; flicker++) {
    drawBolt(graphics, end);
    if (flicker === 0) {
      camera.flash(LIGHTNING.flashMs, 255, 255, 255);
      camera.shake(LIGHTNING.shakeMs, LIGHTNING.shakeIntensity);
    }
    await wait(scene, LIGHTNING.flickerMs);
    graphics.clear();
    await wait(scene, LIGHTNING.gapMs);
  }

  graphics.destroy();
}

/** 넓은 빛 → 잉크 외곽선 → 흰 심지 순으로 겹쳐 그린다. */
function drawBolt(graphics: Phaser.GameObjects.Graphics, end: Point) {
  const start = {
    x: end.x + Phaser.Math.Between(-LIGHTNING.jitter, LIGHTNING.jitter) * 2,
    y: end.y - LIGHTNING.height,
  };
  const points = [new Phaser.Math.Vector2(start.x, start.y)];
  for (let i = 1; i < LIGHTNING.segments; i++) {
    const t = i / LIGHTNING.segments;
    points.push(
      new Phaser.Math.Vector2(
        Phaser.Math.Linear(start.x, end.x, t) +
          Phaser.Math.Between(-LIGHTNING.jitter, LIGHTNING.jitter),
        Phaser.Math.Linear(start.y, end.y, t),
      ),
    );
  }
  points.push(new Phaser.Math.Vector2(end.x, end.y));

  graphics.clear();
  graphics.lineStyle(LIGHTNING.glowWidth, cssColor('--lantern'), 0.35);
  graphics.strokePoints(points);
  graphics.lineStyle(LIGHTNING.outlineWidth, cssColor('--ink'));
  graphics.strokePoints(points);
  graphics.lineStyle(LIGHTNING.coreWidth, cssColor('--starlight'));
  graphics.strokePoints(points);
}

function fadeOut(targets: Phaser.GameObjects.Graphics[], duration: number) {
  const { scene } = targets[0];
  return new Promise<void>((resolve) => {
    scene.tweens.add({
      targets,
      alpha: 0,
      duration,
      onComplete: () => {
        targets.forEach((target) => target.destroy());
        resolve();
      },
    });
  });
}
