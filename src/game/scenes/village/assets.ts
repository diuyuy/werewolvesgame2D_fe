import type Phaser from 'phaser';
import type { Weapon } from './config';

/** 마을 씬에서 쓰는 텍스처 키. */
export const TEXTURES = {
  background: 'background',
  stump: 'stump',
  villagerIdleBody: 'villager_idle_body',
  villagerIdleDetail: 'villager_idle_detail',
  villagerDeadBody: 'villager_dead_body',
  villagerDeadDetail: 'villager_dead_detail',
  hunterGunBody: 'hunter_gun_body',
  hunterGunDetail: 'hunter_gun_detail',
  dictatorPistolBody: 'dictator_pistol_body',
  dictatorPistolDetail: 'dictator_pistol_detail',
  statusSedated: 'status_sedated',
  deviceBase: 'device_base',
  deviceLampOn: 'device_lamp_on',
  deviceGlow: 'device_glow',
} as const;

const TEXTURE_URLS: Record<keyof typeof TEXTURES, string> = {
  background: '/images/background.webp',
  stump: '/images/stump.png',
  villagerIdleBody: '/images/villager_idle_body.png',
  villagerIdleDetail: '/images/villager_idle_detail.png',
  villagerDeadBody: '/images/villager_dead_body.png',
  villagerDeadDetail: '/images/villager_dead_detail.png',
  hunterGunBody: '/images/hunter_gun_body.png',
  hunterGunDetail: '/images/hunter_gun_detail.png',
  dictatorPistolBody: '/images/dictator_pistol_body.png',
  dictatorPistolDetail: '/images/dictator_pistol_detail.png',
  statusSedated: '/images/status_anesthetized.webp',
  deviceBase: '/images/device_base.png',
  deviceLampOn: '/images/device_lamp_on.png',
  deviceGlow: '/images/device_glow.png',
};

/** 무기별 손(망토색으로 칠함)과 무기 그림 텍스처. */
export const WEAPON_TEXTURES: Record<Weapon, { hand: string; detail: string }> =
  {
    hunterGun: {
      hand: TEXTURES.hunterGunBody,
      detail: TEXTURES.hunterGunDetail,
    },
    dictatorPistol: {
      hand: TEXTURES.dictatorPistolBody,
      detail: TEXTURES.dictatorPistolDetail,
    },
  };

/** 알림창에 쓰는 아이콘 텍스처 키. SVG라 원하는 크기로 래스터화해 불러온다. */
export const ICON_TEXTURES = {
  citizen: 'icon_citizen',
  werewolf: 'icon_werewolf',
  wizard: 'icon_wizard',
} as const;

const ICON_URLS: Record<keyof typeof ICON_TEXTURES, string> = {
  citizen: '/images/icons/citizen.svg',
  werewolf: '/images/icons/werewolf.svg',
  wizard: '/images/icons/wizard.svg',
};

/** 아이콘 래스터화 크기 (원본 px). 고해상도 화면에서도 흐려지지 않도록 표시 크기보다 크게 잡는다. */
const ICON_RASTER_SIZE = 256;

export function preloadVillageAssets(load: Phaser.Loader.LoaderPlugin) {
  (Object.keys(TEXTURES) as (keyof typeof TEXTURES)[]).forEach((name) => {
    load.image(TEXTURES[name], TEXTURE_URLS[name]);
  });
  (Object.keys(ICON_TEXTURES) as (keyof typeof ICON_TEXTURES)[]).forEach(
    (name) => {
      load.svg(ICON_TEXTURES[name], ICON_URLS[name], {
        width: ICON_RASTER_SIZE,
        height: ICON_RASTER_SIZE,
      });
    },
  );
}
