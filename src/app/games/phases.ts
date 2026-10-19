import type { Phase } from '@/types/types';
import {
  Crosshair,
  Crown,
  Gavel,
  Moon,
  SkipForward,
  Sun,
  Sunrise,
} from 'lucide-react';

/**
 * 화면 확인용 mock 페이즈 순서:
 * 시장 선거 → 시장 선거 결과 → 늑대 투표 → 밤 능력 → 밤 결과 → … → 낮 → 투표 결과 → 늑대 투표 → 밤 능력 → 밤 결과 → 사냥꾼 → 사냥꾼 사격 결과 → 독재자 → 독재자 사격 결과 → 낮.
 */
export const NEXT_PHASE: Partial<Record<Phase, Phase>> = {
  MAYOR_ELECTION: 'MAYOR_RESULT',
  MAYOR_RESULT: 'WOLF_VOTE',
  DAY: 'VOTE_RESULT',
  VOTE_RESULT: 'WOLF_VOTE',
  WOLF_VOTE: 'NIGHT_ABILITY',
  NIGHT_ABILITY: 'NIGHT_RESULT',
  NIGHT_RESULT: 'HUNTER',
  HUNTER: 'HUNTER_RESULT',
  HUNTER_RESULT: 'DICTATOR',
  DICTATOR: 'DICTATOR_RESULT',
  DICTATOR_RESULT: 'DAY',
};

/** 사격 페이즈마다 이어지는 사격 결과 페이즈. */
export const SHOT_PHASES = {
  HUNTER: 'HUNTER_RESULT',
  DICTATOR: 'DICTATOR_RESULT',
} as const satisfies Partial<Record<Phase, Phase>>;
export type ShotPhase = keyof typeof SHOT_PHASES;

export const SHOT_PHASE_LIST = Object.keys(SHOT_PHASES) as ShotPhase[];

export function isShotPhase(phase: Phase): phase is ShotPhase {
  return phase in SHOT_PHASES;
}

/** 사격 결과 페이즈면 그 결과를 만든 사격 페이즈를, 아니면 null을 돌려준다. */
export function shotPhaseOfResult(phase: Phase): ShotPhase | null {
  return (
    SHOT_PHASE_LIST.find((shotPhase) => SHOT_PHASES[shotPhase] === phase) ??
    null
  );
}

export const PHASE_BUTTON: Partial<
  Record<Phase, { label: string; Icon: typeof Moon }>
> = {
  MAYOR_ELECTION: { label: '투표 마감', Icon: Gavel },
  MAYOR_RESULT: { label: '밤으로', Icon: Moon },
  DAY: { label: '투표 마감', Icon: Gavel },
  VOTE_RESULT: { label: '밤으로', Icon: Moon },
  WOLF_VOTE: { label: '능력 사용으로', Icon: Moon },
  NIGHT_ABILITY: { label: '아침으로', Icon: Sunrise },
  NIGHT_RESULT: { label: '사냥꾼으로', Icon: Crosshair },
  HUNTER: { label: '사격 포기', Icon: SkipForward },
  HUNTER_RESULT: { label: '독재자로', Icon: Crown },
  DICTATOR: { label: '사격 포기', Icon: SkipForward },
  DICTATOR_RESULT: { label: '낮으로', Icon: Sun },
};
