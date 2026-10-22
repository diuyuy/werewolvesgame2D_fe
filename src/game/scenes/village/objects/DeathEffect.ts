import { cssColor } from '@/game/theme';
import type { DeathCause } from '@/types/types';
import Phaser from 'phaser';
import { SOUNDS } from '../assets';
import {
  BACKFIRE,
  BUBBLES,
  CLAW,
  DAGGER,
  GUNSHOT,
  LIGHTNING,
  VERDICT,
} from '../config';
import { center, type Rect } from '../layout';
import { playSfx } from '../sound';

const BUBBLE_TEXTURE = 'fx_bubble';
const BALLOT_TEXTURE = 'fx_ballot';

type Point = { x: number; y: number };

/**
 * 사망 원인별 효과를 재생하고, 효과가 끝나면 resolve된다.
 * target은 캐릭터가 차지하는 월드 영역(역효과는 총을 든 손 위치)이며, 효과 오브젝트는 layer에 넣었다가 끝나면 지운다.
 * 효과가 없는 원인은 바로 끝난다.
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
    case 'ASSASSIN_ATTACK':
      return playDagger(layer, target);
    case 'DEATH_POTION':
      return playBubbles(layer, target);
    case 'WIZARD_GUESS':
    case 'WIZARD_BACKFIRE':
      return playLightning(layer, target);
    case 'DAY_VOTE':
      return playVerdict(layer, target);
    case 'HUNTER_SHOT':
    case 'DICTATOR_SHOT':
      return playGunshot(layer, target);
    case 'DICTATOR_BACKFIRE':
      return playBackfire(layer, target);
    default:
      return Promise.resolve();
  }
}

function wait(scene: Phaser.Scene, ms: number) {
  return new Promise<void>((resolve) => scene.time.delayedCall(ms, resolve));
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

  playSfx(scene, SOUNDS.punch);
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
              drawSlash(graphics, start, tween.getValue() ?? 0, color, CLAW),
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

/** 오른쪽 위에서 왼쪽 아래로 회색 칼날 자국 하나가 빠르게 그어지고, 잿빛 파편이 튄다. */
async function playDagger(layer: Phaser.GameObjects.Container, target: Rect) {
  const { scene } = layer;
  const origin = center(target);
  // 파편은 독 거품과 같은 잉크 외곽선 원에 색을 입혀 쓴다.
  ensureBubbleTexture(scene);

  const graphics = new Phaser.GameObjects.Graphics(scene);
  const start = {
    x: origin.x + (DAGGER.length / 2) * Math.SQRT1_2,
    y: origin.y - (DAGGER.length / 2) * Math.SQRT1_2,
  };

  const { particles } = DAGGER;
  const emitter = new Phaser.GameObjects.Particles.ParticleEmitter(
    scene,
    origin.x,
    origin.y,
    BUBBLE_TEXTURE,
    {
      emitting: false,
      speed: particles.speed,
      angle: { min: 0, max: 360 },
      gravityY: particles.gravityY,
      lifespan: particles.lifespan,
      scale: particles.scale,
      alpha: particles.alpha,
      tint: [cssColor('--cloak-gray'), cssColor('--cloak-black')],
    },
  );
  // 파편이 자국 뒤로 튀어 나가도록 먼저 넣는다.
  layer.add([emitter, graphics]);

  playSfx(scene, SOUNDS.swordSlash);
  await new Promise<void>((resolve) => {
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: DAGGER.slashMs,
      ease: 'Quad.easeOut',
      onUpdate: (tween) =>
        drawSlash(
          graphics,
          start,
          tween.getValue() ?? 0,
          cssColor('--cloak-gray'),
          DAGGER,
        ),
      onComplete: () => resolve(),
    });
  });
  emitter.explode(particles.count);
  scene.cameras.main.shake(DAGGER.holdMs, DAGGER.shakeIntensity);

  await wait(scene, DAGGER.holdMs);
  await fadeOut([graphics], DAGGER.fadeMs);
  emitter.destroy();
}

/** 가운데가 가장 굵고 양 끝이 뾰족한 자국을 progress(0~1)만큼만 그린다. */
function drawSlash(
  graphics: Phaser.GameObjects.Graphics,
  start: Point,
  progress: number,
  color: number,
  shape: { length: number; width: number; outline: number },
) {
  const steps = 16;
  const left: Phaser.Math.Vector2[] = [];
  const right: Phaser.Math.Vector2[] = [];

  for (let step = 0; step <= steps; step++) {
    const t = (progress * step) / steps;
    const along = shape.length * t * Math.SQRT1_2;
    const half = (shape.width / 2) * Math.sin(Math.PI * t);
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
  graphics.lineStyle(shape.outline, cssColor('--ink'));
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
      tint: [cssColor('--poison'), cssColor('--cloak-purple')],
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
  playSfx(scene, SOUNDS.potionBubbling);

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
      playSfx(scene, SOUNDS.lightningStrike);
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

/**
 * 몸통에 별 모양 피격 자국이 번쩍 터지고, 핏방울이 사방으로 튀며 화면이 흔들린다.
 * 총소리는 대상이 죽지 않아도 나야 하므로 사격자가 쏘는 쪽(VillageScene)에서 낸다.
 */
function playGunshot(layer: Phaser.GameObjects.Container, target: Rect) {
  return playImpact(layer, center(target), GUNSHOT, {
    outer: cssColor('--blood'),
    inner: cssColor('--lantern'),
    particles: [cssColor('--blood')],
  });
}

/** 손에 든 권총이 불꽃을 튀기며 터지고, 화약 연기가 피어오르며 화면이 크게 흔들린다. */
function playBackfire(layer: Phaser.GameObjects.Container, target: Rect) {
  playSfx(layer.scene, SOUNDS.backfire);
  return playImpact(layer, center(target), BACKFIRE, {
    outer: cssColor('--lantern'),
    inner: cssColor('--starlight'),
    particles: [cssColor('--ink-soft'), cssColor('--parchment-deep')],
  });
}

/** 별 모양 자국과 함께 튀어 나가는 파티클. 총상·역효과가 모양과 색만 바꿔 쓴다. */
interface Impact {
  /** 별 모양 자국의 꼭짓점 수와 바깥·안쪽 반지름. */
  burst: { points: number; outer: number; inner: number; outline: number };
  burstMs: number;
  burstHoldMs: number;
  burstFadeMs: number;
  particles: {
    count: number;
    speed: { min: number; max: number };
    scale: { start: number; end: number };
    alpha: { start: number; end: number };
    lifespan: { min: number; max: number };
    gravityY: number;
  };
  shakeMs: number;
  shakeIntensity: number;
}

/** 별 모양 자국이 커지며 번쩍이고, 파티클이 사방으로 튀며 화면이 흔들린다. */
async function playImpact(
  layer: Phaser.GameObjects.Container,
  origin: Point,
  impact: Impact,
  colors: { outer: number; inner: number; particles: number[] },
) {
  const { scene } = layer;
  // 파티클은 독 거품과 같은 잉크 외곽선 원에 색을 입혀 쓴다.
  ensureBubbleTexture(scene);

  const burst = new Phaser.GameObjects.Graphics(scene)
    .setPosition(origin.x, origin.y)
    .setAngle(Phaser.Math.Between(0, 360))
    .setScale(0.3);
  drawBurst(burst, impact.burst, colors);

  const { particles } = impact;
  const emitter = new Phaser.GameObjects.Particles.ParticleEmitter(
    scene,
    origin.x,
    origin.y,
    BUBBLE_TEXTURE,
    {
      emitting: false,
      speed: particles.speed,
      angle: { min: 0, max: 360 },
      gravityY: particles.gravityY,
      lifespan: particles.lifespan,
      scale: particles.scale,
      alpha: particles.alpha,
      tint: colors.particles,
    },
  );
  // 파티클이 자국 뒤로 튀어 나가도록 먼저 넣는다.
  layer.add([emitter, burst]);

  emitter.explode(particles.count);
  scene.cameras.main.shake(impact.shakeMs, impact.shakeIntensity);
  await new Promise<void>((resolve) => {
    scene.tweens.add({
      targets: burst,
      scale: 1,
      duration: impact.burstMs,
      ease: 'Back.easeOut',
      onComplete: () => resolve(),
    });
  });

  await wait(scene, impact.burstHoldMs);
  await fadeOut([burst], impact.burstFadeMs);
  // 이미 튄 파티클이 모두 사라진 뒤에 지운다.
  await wait(scene, particles.lifespan.max);
  emitter.destroy();
}

/** 잉크 외곽선을 두른 별 모양. 가운데에 절반 크기의 별을 한 번 더 그린다. 원점은 별의 가운데. */
function drawBurst(
  graphics: Phaser.GameObjects.Graphics,
  { points, outer, inner, outline }: Impact['burst'],
  colors: { outer: number; inner: number },
) {
  const star = (scale: number) =>
    Array.from({ length: points * 2 }, (_, i) => {
      const radius = (i % 2 === 0 ? outer : inner) * scale;
      const angle = (i / (points * 2)) * Math.PI * 2;
      return new Phaser.Math.Vector2(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
      );
    });

  graphics.fillStyle(colors.outer);
  graphics.lineStyle(outline, cssColor('--ink'));
  graphics.fillPoints(star(1), true);
  graphics.strokePoints(star(1), true, true);
  graphics.fillStyle(colors.inner);
  graphics.fillPoints(star(0.5), true);
}

/** 사방에서 투표용지가 날아와 몸에 모인 뒤, 붉은 X 낙인이 위에서 내리찍힌다. */
async function playVerdict(layer: Phaser.GameObjects.Container, target: Rect) {
  const { scene } = layer;
  const origin = center(target);
  ensureBallotTexture(scene);

  const { ballotCount, ballotDistance, pile } = VERDICT;
  const ballots = Array.from({ length: ballotCount }, (_, i) => {
    // 위쪽부터 시계 방향으로 고르게 퍼뜨려 놓는다.
    const angle = (i / ballotCount) * Math.PI * 2 - Math.PI / 2;
    const ballot = new Phaser.GameObjects.Image(
      scene,
      origin.x + Math.cos(angle) * ballotDistance,
      origin.y + Math.sin(angle) * ballotDistance,
      BALLOT_TEXTURE,
    )
      .setScale(1 / VERDICT.textureScale)
      .setAngle(Phaser.Math.Between(-40, 40))
      .setAlpha(0);
    layer.add(ballot);
    return ballot;
  });

  await Promise.all(
    ballots.map(
      (ballot, i) =>
        new Promise<void>((resolve) => {
          scene.tweens.add({
            targets: ballot,
            x: origin.x + Phaser.Math.FloatBetween(-0.5, 0.5) * pile.width,
            y: origin.y + Phaser.Math.FloatBetween(-0.5, 0.5) * pile.height,
            angle: Phaser.Math.Between(-20, 20),
            alpha: 1,
            duration: VERDICT.flyMs,
            delay: i * VERDICT.staggerMs,
            ease: 'Quad.easeIn',
            onComplete: () => resolve(),
          });
        }),
    ),
  );

  const stamp = new Phaser.GameObjects.Graphics(scene)
    .setPosition(origin.x, origin.y)
    .setScale(VERDICT.stampFromScale)
    .setAlpha(0);
  drawStamp(stamp);
  layer.add(stamp);

  await new Promise<void>((resolve) => {
    scene.tweens.add({
      targets: stamp,
      scale: 1,
      alpha: 1,
      duration: VERDICT.stampMs,
      ease: 'Quad.easeIn',
      onComplete: () => resolve(),
    });
  });
  playSfx(scene, SOUNDS.punch);
  scene.cameras.main.shake(VERDICT.shakeMs, VERDICT.shakeIntensity);

  await wait(scene, VERDICT.holdMs);
  await fadeOut([...ballots, stamp], VERDICT.fadeMs);
}

/** 잉크 외곽선을 두른 굵은 붉은 X. 원점은 X의 가운데. */
function drawStamp(graphics: Phaser.GameObjects.Graphics) {
  const { size, width, outline } = VERDICT.stamp;
  const half = size / 2;
  const strokeX = () => {
    graphics.lineBetween(-half, -half, half, half);
    graphics.lineBetween(half, -half, -half, half);
  };

  graphics.lineStyle(width + outline * 2, cssColor('--ink'));
  strokeX();
  graphics.lineStyle(width, cssColor('--blood'));
  strokeX();
}

/** 잉크 외곽선을 두른 양피지 쪽지에 붉은 X 표시. */
function ensureBallotTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(BALLOT_TEXTURE)) return;

  const scale = VERDICT.textureScale;
  const { width, height, radius, outline, markWidth } = VERDICT.ballot;
  const pad = outline * scale;
  const w = width * scale;
  const h = height * scale;
  const mark = (Math.min(width, height) / 4) * scale;
  const graphics = new Phaser.GameObjects.Graphics(scene);

  graphics.fillStyle(cssColor('--parchment'));
  graphics.lineStyle(outline * scale, cssColor('--ink'));
  graphics.fillRoundedRect(pad, pad, w, h, radius * scale);
  graphics.strokeRoundedRect(pad, pad, w, h, radius * scale);

  const cx = pad + w / 2;
  const cy = pad + h / 2;
  graphics.lineStyle(markWidth * scale, cssColor('--blood'));
  graphics.lineBetween(cx - mark, cy - mark, cx + mark, cy + mark);
  graphics.lineBetween(cx + mark, cy - mark, cx - mark, cy + mark);

  graphics.generateTexture(BALLOT_TEXTURE, w + pad * 2, h + pad * 2);
  graphics.destroy();
}

function fadeOut(
  targets: (Phaser.GameObjects.Graphics | Phaser.GameObjects.Image)[],
  duration: number,
) {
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
