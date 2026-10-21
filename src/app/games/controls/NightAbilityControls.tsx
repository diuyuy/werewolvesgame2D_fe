import { Button } from '@/components/Button';
import { Card, CardFooter, CardHeader, CardTitle } from '@/components/Card';
import { cn } from '@/lib/cn';
import {
  INDEPENDENT_ROLES,
  ROLE_GROUPS,
  ROLE_LABELS,
  TEAM_LABELS,
} from '@/lib/roles';
import type {
  NightAction,
  PlayerId,
  PrivateAbilityView,
  PrivateNightView,
  PublicPlayer,
  RoleId,
  Team,
  WizardGuess,
} from '@/types/types';
import { SkipForward, WandSparkles } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import {
  abilityOptions,
  findAbilityOption,
  type AbilityOption,
} from '../nightAbility';
import { useSpaceShortcut } from '../hooks/useSpaceShortcut';
import { BOTTOM_ACTION_ICON, BOTTOM_ACTION_ROW } from './bottomAction';
import { BottomNotice } from './BottomNotice';
import { SpaceHint } from './SpaceHint';

interface NightAbilityControlsProps {
  ability: PrivateAbilityView | null;
  sedated: boolean;
  night: Pick<PrivateNightView, 'ready' | 'submittedAction'>;
  players: PublicPlayer[];
  selectedTargetId: PlayerId | null;
  /** 이번 게임에 포함된 직업. 마법사 추측 창에서 고를 수 있는 직업을 거른다. */
  gameRoles: RoleId[];
  /** 진영별 인원 수. 마법사 추측 창에서 고를 수 있는 진영을 거른다. 모르면 null. */
  teamCounts: Record<Team, number> | null;
  /** 제출한 능력의 응답을 기다리는 중. 버튼 모습은 그대로 두고 누르지 못하게 한다. */
  pending: boolean;
  /** 확인 창이 떠 있는 동안 등 스페이스바로 능력을 쓰지 않아야 할 때. */
  shortcutDisabled?: boolean;
  onSubmit: (action: NightAction) => void;
}

const GUESS_TEAMS: Team[] = ['CITIZEN', 'WEREWOLF', 'INDEPENDENT'];

/** 마녀·마법사·하얀 늑대·암살자의 능력 버튼 색. 회복·보호는 초록, 죽음·공격·제거는 빨강. */
const ABILITY_VARIANTS: Partial<
  Record<AbilityOption['type'], ComponentProps<typeof Button>['variant']>
> = {
  WITCH_HEAL_POTION: 'success',
  WITCH_DEATH_POTION: 'danger',
  WIZARD_PROTECT: 'success',
  WIZARD_GUESS: 'danger',
  WHITE_WOLF_KILL: 'danger',
  ASSASSIN_KILL: 'danger',
};

/**
 * 마법사가 추측할 수 있는 진영과 직업. 이번 게임에 없는 진영·직업은 뺀다.
 * 직업은 게임당 1명이므로 마법사는 빼고, 독립 진영도 마법사 말고 독립 직업이 있을 때만 남긴다.
 */
function guessChoices(
  gameRoles: RoleId[],
  teamCounts: Record<Team, number> | null,
) {
  const roles: RoleId[] = gameRoles.filter((role) => role !== 'WIZARD');
  const roleGroups = ROLE_GROUPS.map(({ label, roles: groupRoles }) => ({
    label,
    roles: groupRoles.filter((role) => roles.includes(role)),
  })).filter(({ roles }) => roles.length > 0);
  const teams = GUESS_TEAMS.filter((team) =>
    team === 'INDEPENDENT'
      ? INDEPENDENT_ROLES.some((role) => roles.includes(role))
      : (teamCounts?.[team] ?? 1) > 0,
  );
  return { teams, roleGroups };
}

function guessLabel(guess: WizardGuess) {
  return guess.kind === 'TEAM'
    ? TEAM_LABELS[guess.team]
    : ROLE_LABELS[guess.role];
}

/**
 * NIGHT_ABILITY 페이즈에 내 직업의 능력 버튼과 건너뛰기를 보여 준다.
 * 제출(건너뛰기 포함)하면 수정할 수 없으므로 버튼 대신 제출 내용을 보여 준다.
 * 능력이 없거나 밤 입력이 없는 직업(사냥꾼)은 아무것도 보여 주지 않는다.
 */
export function NightAbilityControls({
  ability,
  sedated,
  night,
  players,
  selectedTargetId,
  gameRoles,
  teamCounts,
  pending,
  shortcutDisabled = false,
  onSubmit,
}: NightAbilityControlsProps) {
  /** 마법사 추측 대상. 값이 있으면 진영·직업 추측 창을 띄운다. */
  const [guessTargetId, setGuessTargetId] = useState<PlayerId | null>(null);
  const [guess, setGuess] = useState<WizardGuess | null>(null);

  const options = abilityOptions(ability);
  // 능력이 하나면 주요 행동으로, 마녀·마법사처럼 둘이면 대상을 고르는 능력을 주요 행동으로 둔다.
  const isPrimary = (option: AbilityOption) =>
    'targets' in option || options.length === 1;
  const submitOption = (option: AbilityOption) => {
    if (!('targets' in option)) {
      onSubmit({ type: option.type });
    } else if (selectedTargetId) {
      if (option.type === 'WIZARD_GUESS') {
        setGuessTargetId(selectedTargetId);
      } else {
        onSubmit({ type: option.type, targetId: selectedTargetId });
      }
    }
  };

  // 스페이스바로도 주요 능력 버튼을 누를 수 있다. 대상이 필요한 능력은 대상을 골랐을 때만 누른다.
  const primaryOption = options.find(isPrimary);
  const canPressPrimary =
    !!ability?.availableTonight &&
    !sedated &&
    !night.ready &&
    guessTargetId === null &&
    !pending &&
    !shortcutDisabled &&
    (!primaryOption ||
      !('targets' in primaryOption) ||
      selectedTargetId !== null);
  useSpaceShortcut(
    primaryOption && canPressPrimary ? () => submitOption(primaryOption) : null,
  );

  if (!ability || options.length === 0) return null;

  const nickname = (playerId: PlayerId) =>
    players.find(({ id }) => id === playerId)?.nickname ?? playerId;

  if (sedated) {
    return (
      <BottomNotice>
        마취되어 오늘 밤에는 능력을 사용할 수 없습니다.
      </BottomNotice>
    );
  }
  if (!ability.availableTonight) {
    return <BottomNotice>오늘 밤에는 능력을 사용할 수 없습니다.</BottomNotice>;
  }
  if (night.ready) {
    const action = night.submittedAction;
    if (!action)
      return <BottomNotice>오늘 밤에는 능력을 사용하지 않습니다.</BottomNotice>;

    const option = findAbilityOption(ability.role, action);
    const detail = [
      'targetId' in action ? nickname(action.targetId) : null,
      'guess' in action ? guessLabel(action.guess) : null,
    ].filter(Boolean);
    return (
      <BottomNotice>{`${option?.label ?? '능력 사용'} 완료${detail.length ? ` · ${detail.join(' · ')}` : ''}`}</BottomNotice>
    );
  }

  const closeGuess = () => {
    setGuessTargetId(null);
    setGuess(null);
  };

  if (guessTargetId) {
    const { teams, roleGroups } = guessChoices(gameRoles, teamCounts);
    return (
      <div className="absolute inset-0 grid place-items-center bg-ink/40 p-4">
        <Card
          role="dialog"
          aria-modal="true"
          aria-labelledby="wizard-guess-title"
          className="flex max-h-full short:max-h-[85%] w-full max-w-md flex-col overflow-y-auto scrollbar-chunky p-4 sm:p-5"
        >
          <CardHeader>
            <CardTitle id="wizard-guess-title">
              {nickname(guessTargetId)}님의 진영 또는 직업
            </CardTitle>
            <p className="text-caption text-text-muted">
              맞히면 대상이, 틀리면 내가 사망합니다.
            </p>
          </CardHeader>
          <div className="flex flex-col gap-3">
            <GuessChips
              label="진영"
              items={teams.map((team) => ({
                key: team,
                text: TEAM_LABELS[team],
                selected: guess?.kind === 'TEAM' && guess.team === team,
                onSelect: () => setGuess({ kind: 'TEAM', team }),
              }))}
            />
            {roleGroups.map(({ label, roles }) => (
              <GuessChips
                key={label}
                label={`직업 · ${label}`}
                items={roles.map((role) => ({
                  key: role,
                  text: ROLE_LABELS[role],
                  selected: guess?.kind === 'ROLE' && guess.role === role,
                  onSelect: () => setGuess({ kind: 'ROLE', role }),
                }))}
              />
            ))}
          </div>
          <CardFooter className="mt-4">
            <Button variant="light" size="sm" onClick={closeGuess}>
              취소
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!guess}
              pending={pending}
              onClick={() => {
                if (!guess) return;
                onSubmit({
                  type: 'WIZARD_GUESS',
                  targetId: guessTargetId,
                  guess,
                });
                closeGuess();
              }}
            >
              <WandSparkles className="size-4" aria-hidden />
              추측하기
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    // 높이가 낮으면 우측 하단에 세로로 두고 능력 버튼을 위에 둔다. 크기는 투표 버튼과 같다.
    <div className={BOTTOM_ACTION_ROW}>
      <Button
        variant="light"
        size="sm"
        className="min-w-28 roomy:min-h-11 roomy:min-w-40 roomy:px-5 roomy:text-lead"
        pending={pending}
        onClick={() => onSubmit(null)}
      >
        <SkipForward className={BOTTOM_ACTION_ICON} aria-hidden />
        건너뛰기
      </Button>
      {options.map((option) => {
        const targeted = 'targets' in option;
        const primary = isPrimary(option);
        return (
          <Button
            key={option.type}
            variant={
              ABILITY_VARIANTS[option.type] ??
              (primary ? 'primary' : 'secondary')
            }
            size="sm"
            className="relative min-w-28 roomy:min-h-11 roomy:min-w-40 roomy:px-5 roomy:text-lead"
            disabled={targeted && selectedTargetId === null}
            pending={pending}
            aria-keyshortcuts={option === primaryOption ? 'Space' : undefined}
            onClick={() => submitOption(option)}
          >
            <option.Icon className={BOTTOM_ACTION_ICON} aria-hidden />
            {option.label}
            {option === primaryOption && <SpaceHint />}
          </Button>
        );
      })}
    </div>
  );
}

interface GuessChip {
  key: string;
  text: string;
  selected: boolean;
  onSelect: () => void;
}

function GuessChips({ label, items }: { label: string; items: GuessChip[] }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 font-display text-caption text-text-muted">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {items.map(({ key, text, selected, onSelect }) => (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            onClick={onSelect}
            className={cn(
              'cursor-pointer rounded-control border-2 border-line px-3 py-1 font-display text-body shadow-chunky-sm transition-colors',
              selected
                ? 'bg-lantern text-ink'
                : 'bg-surface-sunken text-text hover:bg-surface',
            )}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
