import type Phaser from 'phaser';

/** 마을 씬에서 쓰는 텍스처 키. */
export const TEXTURES = {
  background: 'background',
  stump: 'stump',
  villagerIdleBody: 'villager_idle_body',
  villagerIdleDetail: 'villager_idle_detail',
} as const;

const TEXTURE_URLS: Record<keyof typeof TEXTURES, string> = {
  background: '/images/background.png',
  stump: '/images/stump.png',
  villagerIdleBody: '/images/villager_idle_body.png',
  villagerIdleDetail: '/images/villager_idle_detail.png',
};

export function preloadVillageAssets(load: Phaser.Loader.LoaderPlugin) {
  (Object.keys(TEXTURES) as (keyof typeof TEXTURES)[]).forEach((name) => {
    load.image(TEXTURES[name], TEXTURE_URLS[name]);
  });
}
