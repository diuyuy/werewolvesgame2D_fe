import { cssColor } from '@/game/theme';
import Phaser from 'phaser';
import { REVEAL } from '../config';
import type { Rect } from '../layout';

function wait(scene: Phaser.Scene, ms: number) {
  return new Promise<void>((resolve) => scene.time.delayedCall(ms, resolve));
}

/**
 * 밀고자 공개 효과를 재생하고, 효과가 끝나면 resolve된다.
 * 하늘에서 대상에게 빛기둥이 내리쬐고 발밑에 빛 웅덩이가 생긴다. 빛이 다 밝아지면 onLit을 부른다.
 * target은 캐릭터가 차지하는 월드 영역이며, 효과 오브젝트는 layer에 넣었다가 끝나면 지운다.
 */
export async function playRevealEffect(
  layer: Phaser.GameObjects.Container,
  target: Rect,
  onLit?: () => void,
) {
  const { scene } = layer;
  const color = cssColor('--lantern');
  const x = (target.left + target.right) / 2;

  // 빛은 가산 합성이라 캐릭터 위에 겹쳐도 캐릭터가 빛에 물들어 보인다.
  const beam = new Phaser.GameObjects.Graphics(scene)
    .setPosition(x, target.bottom)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0);
  drawBeam(beam, color, target.bottom - target.top);
  const pool = new Phaser.GameObjects.Graphics(scene)
    .setPosition(x, target.bottom)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0);
  drawPool(pool, color);
  layer.add([beam, pool]);

  const lights = [beam, pool];
  scene.tweens.chain({
    targets: lights,
    tweens: [
      { alpha: 1, duration: REVEAL.inMs, ease: 'Sine.easeOut' },
      {
        alpha: REVEAL.pulseAlpha,
        duration: REVEAL.pulseMs / 2,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      },
    ],
  });

  await wait(scene, REVEAL.inMs);
  onLit?.();
  await wait(scene, REVEAL.holdMs);
  scene.tweens.killTweensOf(lights);
  scene.tweens.add({ targets: lights, alpha: 0, duration: REVEAL.outMs });
  await wait(scene, REVEAL.outMs);
  beam.destroy();
  pool.destroy();
}

/**
 * 원점(캐릭터 발)에서 위로 뻗는 사다리꼴 빛기둥. 가운데로 갈수록 밝아지도록 너비를 줄여 가며 겹쳐 그린다.
 * 위로 갈수록 좁아지며 캐릭터 머리 위로 beam.height만큼 더 뻗는다.
 */
function drawBeam(
  graphics: Phaser.GameObjects.Graphics,
  color: number,
  characterHeight: number,
) {
  const { topWidth, bottomWidth, height, alpha, steps } = REVEAL.beam;
  const top = -(characterHeight + height);
  graphics.fillStyle(color, alpha);
  for (let step = 0; step < steps; step++) {
    const t = 1 - step / steps;
    const topHalf = (topWidth * t) / 2;
    const bottomHalf = (bottomWidth * t) / 2;
    graphics.fillPoints(
      [
        new Phaser.Math.Vector2(-topHalf, top),
        new Phaser.Math.Vector2(topHalf, top),
        new Phaser.Math.Vector2(bottomHalf, 0),
        new Phaser.Math.Vector2(-bottomHalf, 0),
      ],
      true,
    );
  }
}

/** 발밑 빛 웅덩이. 가운데로 갈수록 밝아지도록 반투명 타원을 겹쳐 그린다. */
function drawPool(graphics: Phaser.GameObjects.Graphics, color: number) {
  const { width, height, alpha, steps } = REVEAL.pool;
  graphics.fillStyle(color, alpha);
  for (let step = 0; step < steps; step++) {
    const t = 1 - step / steps;
    graphics.fillEllipse(0, 0, width * t, height * t);
  }
}
