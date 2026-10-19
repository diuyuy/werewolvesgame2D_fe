import { cn } from '@/lib/cn';
import { ROLE_GROUPS } from '@/lib/roles';
import type { RoleId } from '@/types/types';
import { Check, Plus } from 'lucide-react';
import type { SettingsFormController } from '../hooks/useSettingsForm';
import { LobbyColumn } from './LobbyColumn';
import { RoleRow } from './RoleRow';
import { ROLE_GROUP_TONES, enabledRoles, setRoleEnabled } from '../settings';

interface LobbyRolePoolProps {
  form: SettingsFormController;
  /** 방장만 직업을 넣고 뺄 수 있다. */
  editable: boolean;
  className?: string;
}

/** 고를 수 있는 모든 직업. 누르면 이번 게임의 직업에 넣거나 뺀다. */
export function LobbyRolePool({
  form,
  editable,
  className,
}: LobbyRolePoolProps) {
  const { roles } = form.draft;
  const enabled = enabledRoles(roles);

  const toggleRole = (role: RoleId) =>
    form.change('roles', setRoleEnabled(roles, role, !enabled[role]));

  return (
    <LobbyColumn title="모든 역할" className={className}>
      {ROLE_GROUPS.map(({ key, label, roles: groupRoles }) => (
        <fieldset key={key} className="flex min-w-0 flex-col gap-1.5">
          <legend className="mb-1 px-1 font-display text-caption text-text-muted">
            {label}
          </legend>
          {groupRoles.map((role) => (
            <RoleRow
              key={role}
              role={role}
              tone={ROLE_GROUP_TONES[key].row}
              aria-pressed={enabled[role]}
              disabled={!editable}
              onClick={() => toggleRole(role)}
              className={cn(enabled[role] && 'opacity-55')}
              trailing={
                enabled[role] ? (
                  <Check className="size-5" strokeWidth={3} aria-hidden />
                ) : (
                  editable && (
                    <Plus className="size-5" strokeWidth={3} aria-hidden />
                  )
                )
              }
            />
          ))}
        </fieldset>
      ))}
    </LobbyColumn>
  );
}
