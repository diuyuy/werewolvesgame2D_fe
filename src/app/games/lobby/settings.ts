import {
  CITIZEN_ROLES,
  INDEPENDENT_ROLES,
  SHARED_ROLES,
  WEREWOLF_ROLES,
} from '@/lib/roles';
import type { SettingsIssue } from '@/types/socket';
import type {
  GameSettings,
  RoleId,
  RoleSettings,
  TimedPhase,
} from '@/types/types';
import { z } from 'zod';
import { MAX_PLAYERS, MIN_PLAYERS } from '@/app/home/schemas';

// 페이즈 시간 범위는 서버 검증 기준이 정해지면 맞춘다.
export const PHASE_DURATION_LIMITS = { min: 10, max: 600, step: 10 };

export const PHASE_DURATION_LABELS: Record<TimedPhase, string> = {
  MAYOR_ELECTION: '시장 선거',
  MAYOR_SUCCESSION: '시장 승계',
  WOLF_VOTE: '늑대 투표',
  NIGHT_ABILITY: '능력 사용',
  DAY: '낮 (토론·투표)',
};

export const TIMED_PHASES = Object.keys(PHASE_DURATION_LABELS) as TimedPhase[];

/** 직업 구분별 색. row는 직업 줄, header는 구분 머리줄에 쓴다. */
export const ROLE_GROUP_TONES: Record<
  keyof RoleSettings,
  { row: string; header: string }
> = {
  citizen: { row: 'bg-moss', header: 'bg-moss-deep' },
  werewolf: { row: 'bg-blood', header: 'bg-blood-deep' },
  shared: { row: 'bg-ink-soft', header: 'bg-ink' },
  independent: { row: 'bg-arcane', header: 'bg-arcane-deep' },
};

function countEnabled(record: Partial<Record<RoleId, boolean>>) {
  return Object.values(record).filter(Boolean).length;
}

/** 구분별로 켠 직업 수. 독립 진영 인원 수는 켠 독립 역할 수와 같다. */
export function roleCounts(roles: RoleSettings) {
  return {
    citizen: countEnabled(roles.citizen),
    werewolf: countEnabled(roles.werewolf),
    shared: countEnabled(roles.shared),
    independent: countEnabled(roles.independent),
  };
}

/** 구분과 상관없이 직업 사용 여부를 찾을 수 있도록 펼친다. */
export function enabledRoles(roles: RoleSettings): Record<RoleId, boolean> {
  return {
    ...roles.citizen,
    ...roles.werewolf,
    ...roles.shared,
    ...roles.independent,
  };
}

export function setRoleEnabled(
  roles: RoleSettings,
  role: RoleId,
  enabled: boolean,
): RoleSettings {
  const group = (Object.keys(roles) as (keyof RoleSettings)[]).find(
    (key) => role in roles[key],
  );
  if (!group) return roles;
  return { ...roles, [group]: { ...roles[group], [role]: enabled } };
}

/**
 * 서버 검증(feature-spec 4.1)과 같은 기준으로 설정 문제를 찾는다.
 * 서버 연동 후에도 즉시 피드백용으로 쓰고, 최종 판단은 room:updateSettings ack의 issues를 따른다.
 */
export function settingsIssues(
  settings: GameSettings,
  playerCount: number,
): SettingsIssue[] {
  const issues: SettingsIssue[] = [];
  if (
    settings.maxPlayers < Math.max(MIN_PLAYERS, playerCount) ||
    settings.maxPlayers > MAX_PLAYERS
  ) {
    issues.push({
      code: 'MAX_PLAYERS_INVALID',
      message: `최대 인원은 현재 인원(${playerCount}명) 이상, ${MAX_PLAYERS}명 이하로 정해 주세요`,
    });
  }
  const { citizen, werewolf } = settings.teamCounts;
  const counts = roleCounts(settings.roles);
  const total = citizen + werewolf + counts.independent;

  if (total !== playerCount) {
    issues.push({
      code: 'TEAM_COUNT_MISMATCH',
      message: `진영 인원 합계(${total}명)를 마을 인원(${playerCount}명)과 맞춰 주세요`,
    });
  }
  if (werewolf < 1) {
    issues.push({
      code: 'WEREWOLF_MIN',
      message: '늑대인간은 1명 이상이어야 해요',
    });
  }
  if (counts.citizen > citizen) {
    issues.push({
      code: 'ROLE_COUNT_EXCEEDS_TEAM',
      message: `시민 전용 직업(${counts.citizen}개)이 시민 인원(${citizen}명)보다 많아요`,
    });
  }
  if (counts.werewolf > werewolf) {
    issues.push({
      code: 'ROLE_COUNT_EXCEEDS_TEAM',
      message: `늑대인간 전용 직업(${counts.werewolf}개)이 늑대인간 인원(${werewolf}명)보다 많아요`,
    });
  }
  // 공용 직업은 시민·늑대인간 진영 안에서 남은 자리에 배정된다.
  const teamRoles = counts.citizen + counts.werewolf + counts.shared;
  if (
    counts.citizen <= citizen &&
    counts.werewolf <= werewolf &&
    teamRoles > citizen + werewolf
  ) {
    issues.push({
      code: 'ROLE_COUNT_EXCEEDS_TEAM',
      message: `시민·늑대인간 진영(${citizen + werewolf}명)에 비해 직업(${teamRoles}개)이 많아요`,
    });
  }
  const { min, max } = PHASE_DURATION_LIMITS;
  if (
    TIMED_PHASES.some((phase) => {
      const seconds = settings.phaseDurations[phase];
      return seconds < min || seconds > max;
    })
  ) {
    issues.push({
      code: 'PHASE_DURATION_INVALID',
      message: `페이즈 시간은 ${min}초~${max / 60}분 사이로 정해 주세요`,
    });
  }

  return issues;
}

const teamCount = z.number().int().min(0);
const roleFlags = <T extends string>(roles: readonly [T, ...T[]]) =>
  z.record(z.enum(roles), z.boolean());
const duration = z.number().int();

/**
 * 저장 전에 설정 초안을 검증하는 스키마. 모양은 GameSettings와 같고,
 * 인원·직업 규칙은 마을 인원 수에 따라 달라지므로 settingsIssues로 검사한다.
 */
export function gameSettingsSchema(playerCount: number) {
  return z
    .object({
      maxPlayers: z.number().int(),
      teamCounts: z.object({ citizen: teamCount, werewolf: teamCount }),
      roles: z.object({
        citizen: roleFlags(CITIZEN_ROLES),
        werewolf: roleFlags(WEREWOLF_ROLES),
        shared: roleFlags(SHARED_ROLES),
        independent: roleFlags(INDEPENDENT_ROLES),
      }),
      modes: z.object({ blind: z.boolean() }),
      phaseDurations: z.object({
        MAYOR_ELECTION: duration,
        MAYOR_SUCCESSION: duration,
        WOLF_VOTE: duration,
        NIGHT_ABILITY: duration,
        DAY: duration,
      }),
    })
    .superRefine((settings, ctx) => {
      for (const issue of settingsIssues(settings, playerCount)) {
        ctx.addIssue({ code: 'custom', message: issue.message });
      }
    }) satisfies z.ZodType<GameSettings>;
}
