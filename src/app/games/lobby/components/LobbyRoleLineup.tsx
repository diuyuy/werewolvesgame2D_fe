import { cn } from '@/lib/cn';
import { ROLE_GROUPS, ROLE_LABELS } from '@/lib/roles';
import type { RoleId, RoleSettings } from '@/types/types';
import { Minus, Plus, X } from 'lucide-react';
import type { SettingsFormController } from '../hooks/useSettingsForm';
import { LobbyColumn } from './LobbyColumn';
import { StepButton } from './NumberStepper';
import { RoleRow } from './RoleRow';
import {
  ROLE_GROUP_TONES,
  enabledRoles,
  roleCounts,
  setRoleEnabled,
} from '../settings';

interface LobbyRoleLineupProps {
  form: SettingsFormController;
  playerCount: number;
  maxPlayers: number;
  /** 방장만 진영 인원을 바꾸고 직업을 뺄 수 있다. */
  editable: boolean;
  className?: string;
}

const GROUP_NAMES: Record<keyof RoleSettings, string> = {
  citizen: '시민',
  werewolf: '늑대인간',
  shared: '공용',
  independent: '독립',
};

// 진영 인원이 먼저 보이도록 공용 직업은 맨 아래에 둔다.
const LINEUP_GROUP_ORDER: (keyof RoleSettings)[] = [
  'citizen',
  'werewolf',
  'independent',
  'shared',
];
const LINEUP_GROUPS = LINEUP_GROUP_ORDER.map(
  (key) => ROLE_GROUPS.find((group) => group.key === key)!,
);

/** 이번 게임에 쓰는 진영 인원과 직업. 직업을 누르면 뺀다. */
export function LobbyRoleLineup({
  form,
  playerCount,
  maxPlayers,
  editable,
  className,
}: LobbyRoleLineupProps) {
  const { teamCounts, roles } = form.draft;
  const counts = roleCounts(roles);
  const enabled = enabledRoles(roles);
  const total = teamCounts.citizen + teamCounts.werewolf + counts.independent;

  const removeRole = (role: RoleId) =>
    form.change('roles', setRoleEnabled(roles, role, false));

  // 시민·늑대인간은 인원을 정하고, 공용·독립은 켠 직업 수가 곧 인원이다.
  const teamSteppers: Partial<
    Record<
      keyof RoleSettings,
      { value: number; min: number; onChange: (value: number) => void }
    >
  > = {
    citizen: {
      value: teamCounts.citizen,
      min: 0,
      onChange: (citizen) =>
        form.change('teamCounts', { ...teamCounts, citizen }),
    },
    werewolf: {
      value: teamCounts.werewolf,
      min: 1,
      onChange: (werewolf) =>
        form.change('teamCounts', { ...teamCounts, werewolf }),
    },
  };

  return (
    <LobbyColumn
      title="역할"
      count={
        <span className={cn(total !== playerCount && 'text-[#ffb3ad]')}>
          {total}/{playerCount}
        </span>
      }
      className={className}
      footer={
        <p className="px-1 text-caption text-text-muted short:hidden">
          직업을 받지 않은 사람은 일반 시민·늑대인간이 돼요.
        </p>
      }
    >
      {LINEUP_GROUPS.map(({ key, roles: groupRoles }) => {
        const stepper = teamSteppers[key];
        const picked = groupRoles.filter((role) => enabled[role]);
        if (!stepper && picked.length === 0) return null;

        return (
          <section key={key} className="flex flex-col gap-1.5">
            <TeamHeader
              name={GROUP_NAMES[key]}
              tone={ROLE_GROUP_TONES[key].header}
              count={stepper?.value ?? counts[key]}
              stepper={
                editable && stepper
                  ? { ...stepper, max: maxPlayers }
                  : undefined
              }
            />
            {picked.map((role) => (
              <RoleRow
                key={role}
                role={role}
                tone={ROLE_GROUP_TONES[key].row}
                disabled={!editable}
                onClick={() => removeRole(role)}
                aria-label={editable ? `${ROLE_LABELS[role]} 빼기` : undefined}
                trailing={
                  editable && (
                    <X className="size-5" strokeWidth={3} aria-hidden />
                  )
                }
              />
            ))}
          </section>
        );
      })}
    </LobbyColumn>
  );
}

interface TeamHeaderProps {
  name: string;
  tone: string;
  count: number;
  stepper?: {
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
  };
}

function TeamHeader({ name, tone, count, stepper }: TeamHeaderProps) {
  return (
    <div
      role={stepper ? 'group' : undefined}
      aria-label={stepper ? `${name} 인원` : undefined}
      className={cn(
        'flex min-h-11 items-center gap-1.5 rounded-control border-3 border-line px-2 text-parchment shadow-chunky-sm short:min-h-9',
        tone,
      )}
    >
      <output
        aria-live={stepper ? 'polite' : undefined}
        className="min-w-7 font-display text-title tabular-nums short:text-lead"
      >
        {count}
      </output>
      <h3 className="min-w-0 flex-1 truncate text-center text-title short:text-lead">
        {name}
      </h3>
      {stepper ? (
        <span className="flex gap-1">
          <StepButton
            aria-label={`${name} 인원 줄이기`}
            disabled={stepper.value <= stepper.min}
            onClick={() => stepper.onChange(stepper.value - 1)}
            size="sm"
          >
            <Minus className="size-3.5" strokeWidth={3} aria-hidden />
          </StepButton>
          <StepButton
            aria-label={`${name} 인원 늘리기`}
            disabled={stepper.value >= stepper.max}
            onClick={() => stepper.onChange(stepper.value + 1)}
            size="sm"
          >
            <Plus className="size-3.5" strokeWidth={3} aria-hidden />
          </StepButton>
        </span>
      ) : (
        // 숫자 칸과 폭을 맞춰 진영 이름이 가운데 오게 한다.
        <span aria-hidden className="min-w-7" />
      )}
    </div>
  );
}
