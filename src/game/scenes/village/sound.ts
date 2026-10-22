import type Phaser from 'phaser';
import { readVillageState } from './state';

/** 효과음을 사용자가 설정한 효과음 음량으로 한 번 재생한다. 전체 음량은 사운드 매니저가 곱한다. */
export function playSfx(scene: Phaser.Scene, key: string) {
  scene.sound.play(key, {
    volume: readVillageState(scene.registry).volume.sfx,
  });
}
