import {
  applyDeaths,
  applyMayor,
  MOCK_NIGHT_DEATHS,
  MOCK_PLAYERS,
  MOCK_PREVIOUS_DEATHS,
} from '@/game/mock';
import type {
  Phase,
  PlayerId,
  PrivateNightView,
  PublicPlayer,
  PublicShotResult,
  PublicVoteResult,
  VoteChoice,
  VoteTally,
} from '@/types/types';
import { SHOT_PHASE_LIST, SHOT_PHASES, type ShotPhase } from './phases';

export type NightInput = Pick<PrivateNightView, 'ready' | 'submittedAction'>;

export const NO_NIGHT_INPUT: NightInput = {
  ready: false,
  submittedAction: null,
};

export type ShotResults = Partial<Record<ShotPhase, PublicShotResult>>;

/** 서버 연동 전까지 내 투표 가중치는 1표로 가정한다. */
const MY_VOTE_WEIGHT = 1;

/** 서버 집계(base)에 내 투표를 더한 득표 현황. */
export function applyMyVote(
  base: VoteTally,
  vote: VoteChoice | null,
): VoteTally {
  if (vote === null) return base;
  if (vote === 'SKIP') return { ...base, skip: base.skip + MY_VOTE_WEIGHT };

  return {
    ...base,
    byTarget: {
      ...base.byTarget,
      [vote]: (base.byTarget[vote] ?? 0) + MY_VOTE_WEIGHT,
    },
  };
}

/** 사냥꾼·독재자 페이즈와 그 사격 결과는 밤 결과 뒤에 온다. */
const NIGHT_RESULT_ORDER: Phase[] = [
  'NIGHT_RESULT',
  'HUNTER',
  'HUNTER_RESULT',
  'DICTATOR',
  'DICTATOR_RESULT',
];

interface DerivePlayersInput {
  phase: Phase;
  mayorId: PlayerId | null;
  voteResult: PublicVoteResult | null;
  shotResults: ShotResults;
}

// TODO: 서버 연동 후 플레이어·사망자는 서버 상태를 따른다. 지금은 밤·투표·사격 결과에만 mock 사망자를, 시장 선거 뒤에는 mock 시장을 반영한다.
// 능력 사용 페이즈에는 묘지기가 고를 수 있도록 이전 날 mock 사망자를 반영한다.
export function derivePlayers({
  phase,
  mayorId,
  voteResult,
  shotResults,
}: DerivePlayersInput): PublicPlayer[] {
  const withMayor = applyMayor(MOCK_PLAYERS, mayorId);
  const order = NIGHT_RESULT_ORDER.indexOf(phase);

  if (order >= 0) {
    // 쏜 대상(과 역효과로 죽은 독재자)은 사격 결과부터 사망 상태로 둔다.
    const shotDeaths = SHOT_PHASE_LIST.flatMap((shotPhase) =>
      order >= NIGHT_RESULT_ORDER.indexOf(SHOT_PHASES[shotPhase])
        ? (shotResults[shotPhase]?.deaths ?? [])
        : [],
    );
    return applyDeaths(withMayor, [...MOCK_NIGHT_DEATHS, ...shotDeaths]);
  }
  if (phase === 'NIGHT_ABILITY') {
    return applyDeaths(withMayor, MOCK_PREVIOUS_DEATHS);
  }
  const executed =
    phase === 'VOTE_RESULT' && voteResult?.killed ? [voteResult.killed] : [];
  return applyDeaths(withMayor, executed);
}

interface HighlightInput {
  myVote: VoteChoice | null;
  myWolfVote: PlayerId | null;
  nightInput: NightInput;
}

/** 늑대 투표 중에는 내가 투표한 늑대 투표 대상의, 능력 사용 중에는 능력을 쓴 대상의 이름표를 칠한다. */
export function highlightedVote(
  phase: Phase,
  { myVote, myWolfVote, nightInput }: HighlightInput,
): VoteChoice | null {
  if (phase === 'WOLF_VOTE') return myWolfVote;
  if (phase === 'NIGHT_ABILITY') {
    const submitted = nightInput.submittedAction;
    return submitted && 'targetId' in submitted ? submitted.targetId : null;
  }
  return myVote;
}
