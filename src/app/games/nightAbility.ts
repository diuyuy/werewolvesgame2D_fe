import type {
  NightAction,
  PlayerId,
  PrivateAbilityView,
  PublicPlayer,
  RoleId,
  WizardGuess,
} from '@/types/types';
import {
  Cog,
  Crown,
  Eye,
  EyeOff,
  FlaskConical,
  HeartPulse,
  Lasso,
  type LucideIcon,
  Megaphone,
  ScrollText,
  Search,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Syringe,
  WandSparkles,
} from 'lucide-react';

type Action = NonNullable<NightAction>;
/** 대상 없이 발동만 제출하는 능력. */
type UntargetedType = Exclude<Action, { targetId: PlayerId }>['type'];
/** 대상 1명만 골라 제출하는 능력. 마법사 추측은 진영·직업 추측을 함께 고르므로 따로 둔다. */
type TargetedType = Exclude<
  Extract<Action, { targetId: PlayerId }>,
  { guess: WizardGuess }
>['type'];

/** 밤 능력 버튼 하나. 대상이 있는 능력은 살아 있는 플레이어 또는 사망자 중에서 고른다. */
export type AbilityOption = { label: string; Icon: LucideIcon } & (
  | { type: UntargetedType }
  | { type: TargetedType; targets: 'ALIVE' | 'DEAD' }
  | { type: 'WIZARD_GUESS'; targets: 'ALIVE' }
);

/** 직업별 밤 능력 버튼. 사냥꾼처럼 밤 입력이 없는 직업은 비워 둔다. */
const NIGHT_ABILITIES: Partial<Record<RoleId, AbilityOption[]>> = {
  DOCTOR: [
    {
      type: 'DOCTOR_HEAL',
      label: '치료하기',
      Icon: HeartPulse,
      targets: 'ALIVE',
    },
  ],
  GUARD: [
    {
      type: 'GUARD_INVESTIGATE',
      label: '조사하기',
      Icon: Search,
      targets: 'ALIVE',
    },
  ],
  DETECTIVE: [
    {
      type: 'DETECTIVE_WATCH',
      label: '지켜보기',
      Icon: Eye,
      targets: 'ALIVE',
    },
  ],
  DICTATOR: [{ type: 'DICTATOR_ACTIVATE', label: '능력 사용', Icon: Crown }],
  WITCH: [
    { type: 'WITCH_HEAL_POTION', label: '회복의 물약', Icon: FlaskConical },
    {
      type: 'WITCH_DEATH_POTION',
      label: '죽음의 물약',
      Icon: Skull,
      targets: 'ALIVE',
    },
  ],
  BLACK_WOLF: [
    { type: 'BLACK_WOLF_INFECT', label: '능력 사용', Icon: Sparkles },
  ],
  GRAY_WOLF: [{ type: 'GRAY_WOLF_HIDE', label: '진영 숨기기', Icon: EyeOff }],
  ANESTHETIST: [
    {
      type: 'ANESTHETIST_SEDATE',
      label: '마취하기',
      Icon: Syringe,
      targets: 'ALIVE',
    },
  ],
  GRAVEKEEPER: [
    {
      type: 'GRAVEKEEPER_INVESTIGATE',
      label: '조사하기',
      Icon: Search,
      targets: 'DEAD',
    },
  ],
  AGITATOR: [
    {
      type: 'AGITATOR_AGITATE',
      label: '선동하기',
      Icon: Megaphone,
      targets: 'ALIVE',
    },
  ],
  INFORMANT: [
    {
      type: 'INFORMANT_REVEAL',
      label: '밀고하기',
      Icon: ScrollText,
      targets: 'ALIVE',
    },
  ],
  ENGINEER: [
    {
      type: 'ENGINEER_INSTALL',
      label: '설치하기',
      Icon: Cog,
      targets: 'ALIVE',
    },
  ],
  COWBOY: [
    {
      type: 'COWBOY_LASSO',
      label: '묶기',
      Icon: Lasso,
      targets: 'ALIVE',
    },
  ],
  WHITE_WOLF: [
    {
      type: 'WHITE_WOLF_KILL',
      label: '제거하기',
      Icon: Skull,
      targets: 'ALIVE',
    },
  ],
  ASSASSIN: [
    {
      type: 'ASSASSIN_KILL',
      label: '암살하기',
      Icon: Sword,
      targets: 'ALIVE',
    },
  ],
  WIZARD: [
    { type: 'WIZARD_PROTECT', label: '보호 마법', Icon: Shield },
    {
      type: 'WIZARD_GUESS',
      label: '공격 마법',
      Icon: WandSparkles,
      targets: 'ALIVE',
    },
  ],
};

/** 오늘 밤 쓸 수 있는 능력 버튼. 마녀는 남은 물약만 보여 준다. */
export function abilityOptions(
  ability: PrivateAbilityView | null,
): AbilityOption[] {
  if (!ability) return [];

  const options = NIGHT_ABILITIES[ability.role] ?? [];
  const potions = ability.witchPotions;
  if (!potions) return options;
  return options.filter(({ type }) =>
    type === 'WITCH_HEAL_POTION'
      ? potions.heal
      : type === 'WITCH_DEATH_POTION'
        ? potions.death
        : true,
  );
}

/**
 * 능력 대상으로 고를 수 있는 플레이어. 대상이 있는 능력이 없으면 아무도 고를 수 없다.
 * 의사·마취사의 연속 대상 제한 등 서버가 막은 대상은 뺀다.
 */
export function abilityTargetIds(
  options: AbilityOption[],
  players: PublicPlayer[],
  blockedTargetIds: PlayerId[] = [],
): PlayerId[] {
  const targets = new Set(
    options.flatMap((option) => ('targets' in option ? [option.targets] : [])),
  );
  return players
    .filter(({ alive }) => targets.has(alive ? 'ALIVE' : 'DEAD'))
    .map(({ id }) => id)
    .filter((id) => !blockedTargetIds.includes(id));
}

export function findAbilityOption(
  role: RoleId,
  action: Action,
): AbilityOption | undefined {
  return NIGHT_ABILITIES[role]?.find(({ type }) => type === action.type);
}
