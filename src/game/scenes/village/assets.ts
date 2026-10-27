import type { RoleId, Team } from '@/types/types';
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
  detectiveMark: 'detective_mark',
  deviceBase: 'device_base',
  deviceLampOn: 'device_lamp_on',
  deviceGlow: 'device_glow',
  lasso: 'lasso',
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
  detectiveMark: '/images/detective.webp',
  deviceBase: '/images/device_base.png',
  deviceLampOn: '/images/device_lamp_on.png',
  deviceGlow: '/images/device_glow.png',
  lasso: '/images/lasso.png',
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

/** 알림창·직업 표시에 쓰는 아이콘 텍스처 키. SVG라 원하는 크기로 래스터화해 불러온다. */
export const ICON_TEXTURES = {
  citizen: 'icon_citizen',
  werewolf: 'icon_werewolf',
  wizard: 'icon_wizard',
  doctor: 'icon_doctor',
  guard: 'icon_guard',
  hunter: 'icon_hunter',
  dictator: 'icon_dictator',
  witch: 'icon_witch',
  anesthetist: 'icon_anesthetist',
  graveKeeper: 'icon_grave_keeper',
  agitator: 'icon_agitator',
  informant: 'icon_informant',
  engineer: 'icon_engineer',
  cowboy: 'icon_cowboy',
  assassin: 'icon_assassin',
  detective: 'icon_detective',
  unknown: 'icon_unknown',
} as const;

const ICON_URLS: Record<keyof typeof ICON_TEXTURES, string> = {
  citizen: '/images/icons/citizen.svg',
  werewolf: '/images/icons/werewolf.svg',
  wizard: '/images/icons/wizard.svg',
  doctor: '/images/icons/doctor.svg',
  guard: '/images/icons/guard.svg',
  hunter: '/images/icons/hunter.svg',
  dictator: '/images/icons/dictator.svg',
  witch: '/images/icons/witch.svg',
  anesthetist: '/images/icons/anesthetist.svg',
  graveKeeper: '/images/icons/grave-keeper.svg',
  agitator: '/images/icons/agitator.svg',
  informant: '/images/icons/informant.svg',
  engineer: '/images/icons/engineer.svg',
  cowboy: '/images/icons/cowboy.svg',
  assassin: '/images/icons/assassin.svg',
  detective: '/images/icons/detective.svg',
  unknown: '/images/icons/unknown.svg',
};

/** 직업별 아이콘. 전용 아이콘이 없는 검은 늑대·회색 늑대·하얀 늑대는 늑대인간 아이콘을 쓴다. */
export const ROLE_ICONS: Record<RoleId, string> = {
  DOCTOR: ICON_TEXTURES.doctor,
  GUARD: ICON_TEXTURES.guard,
  HUNTER: ICON_TEXTURES.hunter,
  DICTATOR: ICON_TEXTURES.dictator,
  WITCH: ICON_TEXTURES.witch,
  DETECTIVE: ICON_TEXTURES.detective,
  BLACK_WOLF: ICON_TEXTURES.werewolf,
  GRAY_WOLF: ICON_TEXTURES.werewolf,
  ANESTHETIST: ICON_TEXTURES.anesthetist,
  GRAVEKEEPER: ICON_TEXTURES.graveKeeper,
  AGITATOR: ICON_TEXTURES.agitator,
  INFORMANT: ICON_TEXTURES.informant,
  ENGINEER: ICON_TEXTURES.engineer,
  COWBOY: ICON_TEXTURES.cowboy,
  WHITE_WOLF: ICON_TEXTURES.werewolf,
  WIZARD: ICON_TEXTURES.wizard,
  ASSASSIN: ICON_TEXTURES.assassin,
};

/** 직업이 없는 플레이어(일반 시민·늑대인간)의 진영 아이콘. */
export const TEAM_ICONS: Record<Team, string> = {
  CITIZEN: ICON_TEXTURES.citizen,
  WEREWOLF: ICON_TEXTURES.werewolf,
  INDEPENDENT: ICON_TEXTURES.wizard,
};

/** 결과 연출에서 쓰는 효과음 키. */
export const SOUNDS = {
  swordSlash: 'sfx_sword_slash',
  potionBubbling: 'sfx_potion_bubbling',
  lightningStrike: 'sfx_lightning_strike',
  punch: 'sfx_punch',
  gunshot: 'sfx_gunshot',
  backfire: 'sfx_backfire',
  loadAGun: 'sfx_load_a_gun',
  heal: 'sfx_heal',
  upgrade: 'sfx_upgrade',
  detectiveFind: 'sfx_detective_find',
} as const;

const SOUND_URLS: Record<keyof typeof SOUNDS, string> = {
  swordSlash: '/sound/sword-slash.mp3',
  potionBubbling: '/sound/potion-bubbling.mp3',
  lightningStrike: '/sound/lightning-strike.mp3',
  punch: '/sound/punch.mp3',
  gunshot: '/sound/gunshot.mp3',
  backfire: '/sound/backfire.mp3',
  loadAGun: '/sound/load-a-gun.mp3',
  heal: '/sound/heal.mp3',
  upgrade: '/sound/upgrade.mp3',
  detectiveFind: '/sound/detective-find.mp3',
};

/** 배경음. 용량이 커서 Phaser 로더로 디코딩하지 않고 audio 요소로 스트리밍한다. */
export const BGM = { url: '/sound/bgm.mp3' } as const;

/** 아이콘 래스터화 크기 (원본 px). 고해상도 화면에서도 흐려지지 않도록 표시 크기보다 크게 잡는다. */
const ICON_RASTER_SIZE = 256;

export function preloadVillageAssets(load: Phaser.Loader.LoaderPlugin) {
  (Object.keys(SOUNDS) as (keyof typeof SOUNDS)[]).forEach((name) => {
    load.audio(SOUNDS[name], SOUND_URLS[name]);
  });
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
