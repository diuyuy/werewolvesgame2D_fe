import type {
  CitizenRole,
  IndependentRole,
  RoleId,
  SharedRole,
  Team,
  WerewolfRole,
} from '@/types/types';

export const ROLE_LABELS: Record<RoleId, string> = {
  DOCTOR: '의사',
  GUARD: '경비병',
  HUNTER: '사냥꾼',
  DICTATOR: '독재자',
  WITCH: '마녀',
  DETECTIVE: '탐정',
  BLACK_WOLF: '검은 늑대',
  GRAY_WOLF: '회색 늑대',
  ANESTHETIST: '마취사',
  GRAVEKEEPER: '묘지기',
  AGITATOR: '선동가',
  INFORMANT: '밀고자',
  ENGINEER: '엔지니어',
  COWBOY: '카우보이',
  WHITE_WOLF: '하얀 늑대',
  WIZARD: '마법사',
  ASSASSIN: '암살자',
};

export const TEAM_LABELS: Record<Team, string> = {
  CITIZEN: '시민',
  WEREWOLF: '늑대인간',
  INDEPENDENT: '독립',
};

export const CITIZEN_ROLES = [
  'DOCTOR',
  'GUARD',
  'HUNTER',
  'DICTATOR',
  'WITCH',
  'DETECTIVE',
] as const satisfies readonly CitizenRole[];

export const WEREWOLF_ROLES = [
  'BLACK_WOLF',
  'GRAY_WOLF',
] as const satisfies readonly WerewolfRole[];

export const SHARED_ROLES = [
  'ANESTHETIST',
  'GRAVEKEEPER',
  'AGITATOR',
  'INFORMANT',
  'ENGINEER',
  'COWBOY',
] as const satisfies readonly SharedRole[];

export const INDEPENDENT_ROLES = [
  'WHITE_WOLF',
  'WIZARD',
  'ASSASSIN',
] as const satisfies readonly IndependentRole[];

/** 진영 구분별 직업 목록. 직업 선택 화면에서 같은 순서로 보여 준다. key는 RoleSettings의 키와 같다. */
export const ROLE_GROUPS = [
  { key: 'citizen', label: '시민 전용', roles: CITIZEN_ROLES },
  { key: 'werewolf', label: '늑대인간 전용', roles: WEREWOLF_ROLES },
  { key: 'shared', label: '공용', roles: SHARED_ROLES },
  { key: 'independent', label: '독립', roles: INDEPENDENT_ROLES },
] as const;

/** React UI에서 쓰는 직업 아이콘. 전용 아이콘이 없는 검은 늑대·회색 늑대·하얀 늑대는 늑대인간 아이콘을 쓴다. */
export const ROLE_ICON_URLS: Record<RoleId, string> = {
  DOCTOR: '/images/icons/doctor.svg',
  GUARD: '/images/icons/guard.svg',
  HUNTER: '/images/icons/hunter.svg',
  DICTATOR: '/images/icons/dictator.svg',
  WITCH: '/images/icons/witch.svg',
  DETECTIVE: '/images/icons/detective.svg',
  BLACK_WOLF: '/images/icons/werewolf.svg',
  GRAY_WOLF: '/images/icons/werewolf.svg',
  ANESTHETIST: '/images/icons/anesthetist.svg',
  GRAVEKEEPER: '/images/icons/grave-keeper.svg',
  AGITATOR: '/images/icons/agitator.svg',
  INFORMANT: '/images/icons/informant.svg',
  ENGINEER: '/images/icons/engineer.svg',
  COWBOY: '/images/icons/cowboy.svg',
  WHITE_WOLF: '/images/icons/werewolf.svg',
  WIZARD: '/images/icons/wizard.svg',
  ASSASSIN: '/images/icons/assassin.svg',
};

export const ROLE_DESCRIPTIONS: Record<RoleId, string> = {
  DOCTOR:
    '매일 밤 1명을 치료할 수 있습니다. 자신도 고를 수 있지만 이틀 연속 같은 대상은 고를 수 없습니다.',
  GUARD: '매일 밤 1명의 진영과 직업을 조사합니다. 결과는 나만 볼 수 있습니다.',
  HUNTER: '죽으면 1명을 골라 사격하고, 맞은 대상은 사망합니다.',
  DICTATOR:
    '단 한 번, 다음 낮 직전에 1명을 사격합니다. 대상이 시민이 아니면 대상이 죽고 내가 시장이 되지만, 시민이면 둘 다 죽습니다.',
  WITCH:
    '회복의 물약(그 밤의 모든 사망자 치료)과 죽음의 물약(1명 사망)을 각각 한 번씩 쓸 수 있고, 밤에는 하나만 쓸 수 있습니다.',
  DETECTIVE:
    '매일 밤 1명을 지켜봅니다. 그 대상이 밤에 죽으면 다음 낮에 범인 1명이 섞인 용의자 2명을 알게 됩니다.',
  BLACK_WOLF:
    '단 한 번, 늑대 투표로 정해진 대상을 죽이는 대신 늑대인간으로 감염시킵니다.',
  GRAY_WOLF:
    '이틀에 한 번, 밤에 능력을 쓰면 다음 낮 투표로 사망한 플레이어의 진영이 "알 수 없음"으로 공개됩니다.',
  ANESTHETIST:
    '매일 밤 1명을 마취해 다음 날 밤의 늑대 투표와 능력 사용을 막습니다. 같은 대상에게 연속으로 쓸 수 없습니다.',
  GRAVEKEEPER:
    '매일 밤 사망자 1명의 진영과 직업을 조사합니다. 결과는 나만 볼 수 있습니다.',
  AGITATOR:
    '매일 밤 1명을 골라, 다음 낮 투표에서 그 대상이 표 1개를 이미 받은 상태로 시작하게 합니다.',
  INFORMANT: '단 한 번, 1명의 진영과 직업을 모두에게 공개합니다.',
  ENGINEER:
    '매일 밤 1명에게 감지 장비를 달아, 다음 낮 투표 때 그 대상이 능력을 썼는지 모두에게 공개합니다.',
  COWBOY:
    '이틀에 한 번, 밤에 1명을 올가미로 묶어 다음 낮 투표를 하지 못하게 합니다. 묶인 대상은 낮이 되면 모두에게 공개됩니다.',
  WHITE_WOLF:
    '늑대인간에게는 같은 편으로 보이지만 홀로 살아남아야 합니다. 2일차 밤부터 1명을 제거할 수 있고, 쓴 뒤 이틀 뒤에 다시 쓸 수 있습니다. 제거에 성공하면 다음 밤에 그 대상의 진영과 직업을 알게 됩니다.',
  WIZARD:
    '매일 밤 보호 마법 혹은 공격 마법을 사용할 수 있습니다. 공격 마법 사용 시 1명의 진영 또는 직업을 추측해야 합니다. 추측이 맞으면 대상이 죽고 다음 밤에 그 대상의 진영과 직업을 알게 되며, 틀리면 내가 죽습니다.',
  ASSASSIN:
    '홀로 살아남아야 합니다. 매일 밤 1명을 암살하고, 성공하면 다음 밤에 그 대상의 진영과 직업을 알게 됩니다.',
};

export const TEAM_DESCRIPTIONS: Record<Team, string> = {
  CITIZEN: '늑대인간과 독립 진영을 모두 제거하면 승리합니다.',
  WEREWOLF:
    '시민과 독립 진영을 모두 제거하면 승리합니다. 밤마다 늑대 투표로 1명을 공격합니다.',
  INDEPENDENT: '다른 진영을 모두 제거하고 홀로 살아남으면 승리합니다.',
};
