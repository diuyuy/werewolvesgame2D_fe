import { Switch } from '@/components/Switch';
import { cn } from '@/lib/cn';
import { ROLE_GROUPS, ROLE_LABELS } from '@/lib/roles';
import type { RoleId, Winner } from '@/types/types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

/** 개발용으로 고른 내 직업과 밤 능력 상태. */
export interface DevAbilityState {
  /** null이면 직업 없는 일반 시민/늑대인간. */
  role: RoleId | null;
  sedated: boolean;
  availableTonight: boolean;
}

interface NightAbilityDevPanelProps {
  value: DevAbilityState;
  /** 직업을 고르면 밤 능력 페이즈로 이동한다. */
  onRoleChange: (role: RoleId | null) => void;
  onChange: (value: DevAbilityState) => void;
  /** 고른 진영이 이긴 게임 결과 화면으로 이동한다. */
  onEndGame: (team: Winner['team']) => void;
}

const END_GAME_OPTIONS: Array<{ team: Winner['team']; label: string }> = [
  { team: 'CITIZEN', label: '시민 승리' },
  { team: 'WEREWOLF', label: '늑대 승리' },
  { team: 'INDEPENDENT', label: '독립 승리' },
  { team: 'DRAW', label: '무승부' },
];

/** 직업별 밤 능력 화면을 바꿔 보는 개발용 패널. 화면 우측에 접어 둘 수 있다. */
export function NightAbilityDevPanel({
  value,
  onRoleChange,
  onChange,
  onEndGame,
}: NightAbilityDevPanelProps) {
  const [open, setOpen] = useState(true);

  return (
    <aside className="absolute top-16 right-0 flex max-h-[calc(100%-5rem)] items-start sm:top-20 short:top-4 short:max-h-[calc(100%-10rem)]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="night-ability-dev-panel"
        aria-label={open ? '개발용 패널 접기' : '개발용 패널 펼치기'}
        onClick={() => setOpen((prev) => !prev)}
        className="mt-3 cursor-pointer rounded-l-control border-3 border-r-0 border-line bg-surface px-1 py-3 font-display text-caption text-text shadow-chunky [writing-mode:vertical-rl]"
      >
        {open ? (
          <ChevronRight className="size-4" aria-hidden />
        ) : (
          <>
            <ChevronLeft className="mb-1 size-4" aria-hidden />
            DEV
          </>
        )}
      </button>
      <div
        id="night-ability-dev-panel"
        hidden={!open}
        className="max-h-full w-56 overflow-y-auto rounded-bl-panel border-3 border-r-0 border-line bg-surface p-3 text-text shadow-chunky-lg sm:w-64"
      >
        <h2 className="text-lead">DEV · 밤 능력</h2>
        <p className="mb-3 text-caption text-text-muted">
          직업을 고르면 능력 사용 페이즈로 이동합니다.
        </p>

        <div className="flex flex-col gap-3">
          <RoleChips
            label="직업 없음"
            roles={[null]}
            value={value.role}
            onSelect={onRoleChange}
          />
          {ROLE_GROUPS.map(({ label, roles }) => (
            <RoleChips
              key={label}
              label={label}
              roles={roles}
              value={value.role}
              onSelect={onRoleChange}
            />
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t-2 border-line pt-3">
          <Switch
            label="마취됨"
            checked={value.sedated}
            onCheckedChange={(sedated) => onChange({ ...value, sedated })}
          />
          <Switch
            label="사용 가능"
            description="쿨다운·사용 완료면 끈다"
            checked={value.availableTonight}
            onCheckedChange={(availableTonight) =>
              onChange({ ...value, availableTonight })
            }
          />
        </div>

        <div className="mt-4 flex flex-col border-t-2 border-line pt-3">
          <h3 className="mb-1.5 font-display text-caption text-text-muted">
            게임 종료
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {END_GAME_OPTIONS.map(({ team, label }) => (
              <button
                key={team}
                type="button"
                onClick={() => onEndGame(team)}
                className="cursor-pointer rounded-control border-2 border-line bg-surface-sunken px-2 py-0.5 font-display text-caption text-text shadow-chunky-sm transition-colors hover:bg-surface"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

interface RoleChipsProps {
  label: string;
  roles: readonly (RoleId | null)[];
  value: RoleId | null;
  onSelect: (role: RoleId | null) => void;
}

function RoleChips({ label, roles, value, onSelect }: RoleChipsProps) {
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1.5 font-display text-caption text-text-muted">
        {label}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {roles.map((role) => (
          <button
            key={role ?? 'NONE'}
            type="button"
            aria-pressed={value === role}
            onClick={() => onSelect(role)}
            className={cn(
              'cursor-pointer rounded-control border-2 border-line px-2 py-0.5 font-display text-caption shadow-chunky-sm transition-colors',
              value === role
                ? 'bg-lantern text-ink'
                : 'bg-surface-sunken text-text hover:bg-surface',
            )}
          >
            {role ? ROLE_LABELS[role] : '일반 시민·늑대'}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
