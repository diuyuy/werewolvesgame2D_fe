import { WORLD_HEIGHT, WORLD_WIDTH } from '@/game/bridge';
import { cssColor } from '@/game/theme';
import Phaser from 'phaser';
import { WIZARD_SHIELD } from '../config';

const SPARKLE_TEXTURE = 'fx_wizard_sparkle';

/** 결계가 물결 앞쪽에서 서서히 밝아지는 폭. */
const RIPPLE_FEATHER = 160;

function wait(scene: Phaser.Scene, ms: number) {
  return new Promise<void>((resolve) => scene.time.delayedCall(ms, resolve));
}

/**
 * 공격이 결계에 막히는 마법사 보호 효과를 재생하고, 효과가 끝나면 resolve된다.
 * 마을 전체가 붉게 번쩍인 뒤(공격 종류를 숨기려 섬광만 쓴다), 부딪힌 자리에서 파란 육각형 결계가 물결처럼 퍼지고,
 * 잠시 맥동하다 별가루로 부서진다. 누가 보호받았는지 드러나지 않도록 특정 좌석이 아닌 월드 전체에서 연출한다.
 * 효과 오브젝트는 layer에 넣었다가 끝나면 지운다.
 */
export async function playWizardShieldEffect(
  layer: Phaser.GameObjects.Container,
) {
  const { scene } = layer;
  const { flash, impactJitter, spreadMs, holdMs, shatterMs, particles } =
    WIZARD_SHIELD;
  const shieldColor = cssColor('--cloak-sky');
  const impact = {
    x: WORLD_WIDTH / 2 + Phaser.Math.Between(-impactJitter.x, impactJitter.x),
    y: WORLD_HEIGHT / 2 + Phaser.Math.Between(-impactJitter.y, impactJitter.y),
  };
  // 물결이 월드의 가장 먼 모서리까지 닿아야 결계가 화면을 다 덮는다.
  const maxRadius = Math.max(
    ...[
      [0, 0],
      [WORLD_WIDTH, 0],
      [0, WORLD_HEIGHT],
      [WORLD_WIDTH, WORLD_HEIGHT],
    ].map(([x, y]) => Phaser.Math.Distance.Between(impact.x, impact.y, x, y)),
  );
  const hexes = hexCenters();
  ensureSparkleTexture(scene);

  const redFlash = new Phaser.GameObjects.Rectangle(
    scene,
    0,
    0,
    WORLD_WIDTH,
    WORLD_HEIGHT,
    cssColor('--blood'),
  )
    .setOrigin(0)
    .setAlpha(0);
  const shade = new Phaser.GameObjects.Rectangle(
    scene,
    0,
    0,
    WORLD_WIDTH,
    WORLD_HEIGHT,
    cssColor('--arcane'),
  )
    .setOrigin(0)
    .setAlpha(0);
  // 결계 빛은 가산 합성이라 마을 위에 겹쳐도 배경이 파랗게 비쳐 보인다.
  const grid = new Phaser.GameObjects.Graphics(scene).setBlendMode(
    Phaser.BlendModes.ADD,
  );
  const ripple = new Phaser.GameObjects.Graphics(scene).setBlendMode(
    Phaser.BlendModes.ADD,
  );
  const emitter = new Phaser.GameObjects.Particles.ParticleEmitter(
    scene,
    0,
    0,
    SPARKLE_TEXTURE,
    {
      emitting: false,
      speed: particles.speed,
      angle: { min: 0, max: 360 },
      gravityY: particles.gravityY,
      lifespan: particles.lifespan,
      scale: particles.scale,
      alpha: { start: 1, end: 0, ease: 'Quad.easeIn' },
      rotate: { min: 0, max: 360 },
      tint: [shieldColor, cssColor('--pond'), cssColor('--starlight')],
      emitZone: {
        type: 'random',
        source: new Phaser.Geom.Rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT),
        quantity: 1,
      },
    },
  );
  layer.add([shade, grid, ripple, redFlash, emitter]);

  // 1. 공격: 마을 전체가 붉게 번쩍인다.
  scene.tweens.add({
    targets: redFlash,
    alpha: flash.alpha,
    duration: flash.inMs,
    ease: 'Quad.easeOut',
  });
  await wait(scene, flash.inMs);

  // 2. 충돌: 섬광이 걷히는 동안 부딪힌 자리에서 결계가 물결처럼 퍼진다.
  scene.cameras.main.shake(flash.outMs, WIZARD_SHIELD.shakeIntensity);
  scene.tweens.add({
    targets: redFlash,
    alpha: 0,
    duration: flash.outMs,
    ease: 'Sine.easeIn',
  });
  scene.tweens.add({
    targets: shade,
    alpha: WIZARD_SHIELD.shadeAlpha,
    duration: spreadMs,
    ease: 'Sine.easeOut',
  });
  scene.tweens.addCounter({
    from: 0,
    to: maxRadius + RIPPLE_FEATHER,
    duration: spreadMs,
    ease: 'Sine.easeOut',
    onUpdate: (tween) => {
      const radius = tween.getValue() ?? 0;
      drawGrid(grid, hexes, shieldColor, impact, radius);
      drawRipple(ripple, shieldColor, impact, radius, maxRadius);
    },
  });
  await wait(scene, spreadMs);
  ripple.clear();

  // 3. 결계가 잠시 맥동한다.
  scene.tweens.add({
    targets: grid,
    alpha: WIZARD_SHIELD.pulseAlpha,
    duration: WIZARD_SHIELD.pulseMs / 2,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: -1,
  });
  await wait(scene, holdMs);

  // 4. 소멸: 결계가 사라지며 별가루로 흩어진다.
  scene.tweens.killTweensOf(grid);
  emitter.explode(particles.count);
  scene.tweens.add({
    targets: [grid, shade],
    alpha: 0,
    duration: shatterMs,
    ease: 'Quad.easeIn',
  });
  // 이미 흩어진 별가루가 모두 사라진 뒤에 지운다.
  await wait(scene, Math.max(shatterMs, particles.lifespan.max));
  scene.tweens.killTweensOf([redFlash, shade, grid]);
  [redFlash, shade, grid, ripple, emitter].forEach((object) =>
    object.destroy(),
  );
}

type Point = { x: number; y: number };

/** 월드를 빈틈없이 덮는 뾰족한 면이 위아래인(pointy-top) 육각형 중심들. 가장자리는 한 칸씩 더 깐다. */
function hexCenters(): Point[] {
  const { radius } = WIZARD_SHIELD.hex;
  const width = Math.sqrt(3) * radius;
  const rowHeight = radius * 1.5;
  const centers: Point[] = [];
  for (let row = -1; row * rowHeight <= WORLD_HEIGHT + radius; row++) {
    const offset = row % 2 === 0 ? 0 : width / 2;
    for (let col = -1; col * width <= WORLD_WIDTH + width; col++) {
      centers.push({ x: col * width + offset, y: row * rowHeight });
    }
  }
  return centers;
}

function hexPoints({ x, y }: Point, radius: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = Phaser.Math.DegToRad(60 * i - 30);
    return new Phaser.Math.Vector2(
      x + radius * Math.cos(angle),
      y + radius * Math.sin(angle),
    );
  });
}

/** 물결이 지나간 육각형만 그린다. 물결 앞쪽은 RIPPLE_FEATHER만큼 서서히 밝아진다. */
function drawGrid(
  graphics: Phaser.GameObjects.Graphics,
  hexes: Point[],
  color: number,
  impact: Point,
  radius: number,
) {
  const { hex } = WIZARD_SHIELD;
  graphics.clear();
  for (const center of hexes) {
    const distance = Phaser.Math.Distance.Between(
      impact.x,
      impact.y,
      center.x,
      center.y,
    );
    const t = Phaser.Math.Clamp((radius - distance) / RIPPLE_FEATHER, 0, 1);
    if (t === 0) continue;
    const points = hexPoints(center, hex.radius);
    graphics.lineStyle(hex.glowWidth, color, hex.glowAlpha * t);
    graphics.strokePoints(points, true, true);
    graphics.lineStyle(hex.lineWidth, color, hex.lineAlpha * t);
    graphics.strokePoints(points, true, true);
  }
}

/** 충돌 지점에서 퍼지는 고리. 멀리 퍼질수록 옅어진다. */
function drawRipple(
  graphics: Phaser.GameObjects.Graphics,
  color: number,
  impact: Point,
  radius: number,
  maxRadius: number,
) {
  const { ripple } = WIZARD_SHIELD;
  const alpha =
    ripple.alpha * (1 - Phaser.Math.Clamp(radius / maxRadius, 0, 1));
  graphics.clear();
  graphics.lineStyle(ripple.lineWidth, color, alpha);
  graphics.strokeCircle(impact.x, impact.y, radius);
}

/** 잉크 외곽선 네 갈래 별. 흰색으로 그려 두고 파티클 tint로 색을 입힌다. */
function ensureSparkleTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(SPARKLE_TEXTURE)) return;

  const size = WIZARD_SHIELD.textureSize;
  const outline = size / 12;
  const half = size / 2;
  const outer = half - outline;
  const inner = outer * 0.32;
  const points = Array.from({ length: 8 }, (_, i) => {
    const angle = Phaser.Math.DegToRad(45 * i - 90);
    const reach = i % 2 === 0 ? outer : inner;
    return new Phaser.Math.Vector2(
      half + reach * Math.cos(angle),
      half + reach * Math.sin(angle),
    );
  });

  const graphics = new Phaser.GameObjects.Graphics(scene);
  graphics.fillStyle(0xffffff);
  graphics.lineStyle(outline, cssColor('--ink'));
  graphics.fillPoints(points, true);
  graphics.strokePoints(points, true, true);
  graphics.generateTexture(SPARKLE_TEXTURE, size, size);
  graphics.destroy();
}
