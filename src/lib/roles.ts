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
  BLACK_WOLF: '검은 늑대',
  ANESTHETIST: '마취사',
  GRAVEKEEPER: '묘지기',
  AGITATOR: '선동가',
  INFORMANT: '밀고자',
  ENGINEER: '엔지니어',
  GAMBLER: '도박사',
  WHITE_WOLF: '하얀 늑대',
  WIZARD: '마법사',
};

export const TEAM_LABELS: Record<Team, string> = {
  CITIZEN: '시민',
  WEREWOLF: '늑대인간',
  INDEPENDENT: '독립',
};

/** 진영 구분별 직업 목록. 직업 선택 화면에서 같은 순서로 보여 준다. */
export const ROLE_GROUPS = [
  {
    label: '시민 전용',
    roles: [
      'DOCTOR',
      'GUARD',
      'HUNTER',
      'DICTATOR',
      'WITCH',
    ] satisfies CitizenRole[],
  },
  { label: '늑대인간 전용', roles: ['BLACK_WOLF'] satisfies WerewolfRole[] },
  {
    label: '공용',
    roles: [
      'ANESTHETIST',
      'GRAVEKEEPER',
      'AGITATOR',
      'INFORMANT',
      'ENGINEER',
      'GAMBLER',
    ] satisfies SharedRole[],
  },
  {
    label: '독립',
    roles: ['WHITE_WOLF', 'WIZARD'] satisfies IndependentRole[],
  },
] as const;
