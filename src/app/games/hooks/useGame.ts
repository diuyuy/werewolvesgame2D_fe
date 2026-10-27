import { gameEmit } from '@/socket/emitters';
import { toastAckError } from '@/socket/errors';
import { ROLE_GROUPS } from '@/lib/roles';
import { selectPhaseEndsAt, useGameStore } from '@/stores/game.store';
import { useRoomStore } from '@/stores/room.store';
import type {
  GameSettings,
  NightAction,
  PlayerId,
  PrivateNightView,
  PublicGameState,
  PublicPlayer,
  RoleId,
  Team,
  VoteChoice,
  VoteTally,
} from '@/types/types';
import { useMemo } from 'react';

export type NightInput = Pick<PrivateNightView, 'ready' | 'submittedAction'>;

/** registry에는 바뀐 값만 넣으므로 빈 값도 참조가 유지되도록 상수로 둔다. */
const NO_NIGHT_INPUT: NightInput = { ready: false, submittedAction: null };
const NO_PLAYER_IDS: PlayerId[] = [];
const NO_PROPOSALS: Record<PlayerId, PlayerId> = {};

/** 제출 행동은 응답을 받으면(실패 포함) resolve되어, 그동안 버튼을 막을 수 있게 한다. */
export interface GameActions {
  /** 시장 선거·늑대 투표·낮 투표 중 현재 페이즈에 맞는 투표를 보낸다. */
  vote: (vote: VoteChoice) => Promise<void>;
  /** 늑대 투표 페이즈에 다른 늑대에게 투표 대상을 제안한다. 실제 투표로 처리되지 않는다. */
  proposeWolfTarget: (targetId: PlayerId) => Promise<void>;
  submitNightAction: (action: NightAction) => Promise<void>;
  /** 시장 승계 페이즈에 사망한 이전 시장이 후임 시장을 지명한다. */
  nominate: (targetId: PlayerId) => Promise<void>;
  /** 사냥꾼·독재자 페이즈에 맞는 사격을 보낸다. */
  shoot: (targetId: PlayerId) => Promise<void>;
  /** 사냥꾼·독재자 페이즈에 지금 겨누는 대상을 다른 플레이어에게 알린다. 선택을 해제하면 null. */
  aim: (targetId: PlayerId | null) => void;
}

// 성공 결과는 이어지는 game:state / game:private로 반영되므로 실패만 알린다.
const actions: GameActions = {
  vote: async (vote) => {
    const phase = useGameStore.getState().game?.phase;
    if (phase === 'DAY') {
      await gameEmit.dayVote(vote).then(toastAckError);
      return;
    }
    // 시장 선거·늑대 투표는 건너뛸 수 없다.
    if (vote === 'SKIP') return;
    if (phase === 'MAYOR_ELECTION') {
      await gameEmit.mayorVote(vote).then(toastAckError);
    } else if (phase === 'WOLF_VOTE') {
      await gameEmit.wolfVote(vote).then(toastAckError);
    }
  },

  proposeWolfTarget: async (targetId) => {
    await gameEmit.wolfPropose(targetId).then(toastAckError);
  },

  // 경비병·묘지기 조사 결과는 ack로만 바로 오므로 받자마자 쌓는다.
  submitNightAction: async (action) => {
    const res = await gameEmit.submitNightAction(action);
    if (!res.ok) {
      toastAckError(res);
      return;
    }
    if ('data' in res && res.data?.type === 'INVESTIGATION') {
      useGameStore.getState().addInvestigation(res.data.result);
    }
  },

  nominate: async (targetId) => {
    await gameEmit.mayorNominate(targetId).then(toastAckError);
  },

  shoot: async (targetId) => {
    const phase = useGameStore.getState().game?.phase;
    if (phase === 'HUNTER') {
      await gameEmit.hunterShoot(targetId).then(toastAckError);
    } else if (phase === 'DICTATOR') {
      await gameEmit.dictatorShoot(targetId).then(toastAckError);
    }
  },

  // 조준 공유는 연출일 뿐이라 실패해도 알리지 않는다.
  // (사격 직후 선택을 지우며 보내는 null은 이미 결과 페이즈라 WRONG_PHASE로 거절된다.)
  aim: (targetId) => {
    const phase = useGameStore.getState().game?.phase;
    if (phase === 'HUNTER') {
      void gameEmit.hunterAim(targetId);
    } else if (phase === 'DICTATOR') {
      void gameEmit.dictatorAim(targetId);
    }
  },
};

/** 방장 설정에서 켠 직업. */
function enabledRoles({ roles }: GameSettings): RoleId[] {
  return ROLE_GROUPS.flatMap(({ key, roles: groupRoles }) =>
    groupRoles.filter(
      (role) => (roles[key] as Partial<Record<RoleId, boolean>>)[role],
    ),
  );
}

/** 독립 진영 인원 수는 켠 독립 직업 수와 같다. */
function teamCountsOf({
  teamCounts,
  roles,
}: GameSettings): Record<Team, number> {
  return {
    CITIZEN: teamCounts.citizen,
    WEREWOLF: teamCounts.werewolf,
    INDEPENDENT: Object.values(roles.independent).filter(Boolean).length,
  };
}

/** 시장 선거·늑대 투표는 개별 투표(투표자 → 대상)만 오므로 대상별로 센다. */
function tallyVotes(
  votes: Record<PlayerId, PlayerId>,
  players: PublicPlayer[],
): VoteTally {
  const byTarget: Record<PlayerId, number> = {};
  for (const targetId of Object.values(votes)) {
    byTarget[targetId] = (byTarget[targetId] ?? 0) + 1;
  }
  return {
    byTarget,
    skip: 0,
    aliveCount: players.filter(({ alive }) => alive).length,
  };
}

/**
 * game:state / game:private와 방 설정으로 게임 화면 상태를 만든다.
 * 게임 상태를 받기 전(게임 시작 직후, 재연결 동기화 전)에는 null.
 */
export function useGame() {
  const game = useGameStore((state) => state.game);
  const me = useGameStore((state) => state.me);
  const mayorVotes = useGameStore((state) => state.mayorVotes);
  const shooterAimTargetId = useGameStore((state) => state.shooterAimTargetId);
  const phaseEndsAt = useGameStore(selectPhaseEndsAt);
  const settings = useRoomStore((state) => state.room?.settings ?? null);

  const gameRoles = useMemo(
    () => (settings ? enabledRoles(settings) : []),
    [settings],
  );
  const teamCounts = useMemo(
    () => (settings ? teamCountsOf(settings) : null),
    [settings],
  );

  // game:state마다 새 객체가 오므로 값이 같으면 참조를 유지해 진영 목록을 다시 만들지 않게 한다.
  const aliveKey = JSON.stringify(game?.aliveTeamCounts ?? null);
  const aliveTeamCounts = useMemo(
    () => JSON.parse(aliveKey) as PublicGameState['aliveTeamCounts'],
    [aliveKey],
  );

  const phase = game?.phase;
  const players = game?.players;
  const dayTally = game?.dayVote?.tally ?? null;
  const resultTally = game?.lastVoteResult?.tally ?? null;
  // 늑대 진영이 아니면 null이라 집계도 null이 된다.
  const wolfVotes = me?.night?.wolfVotes ?? null;
  const voteTally = useMemo(() => {
    if (!players) return null;
    if (phase === 'MAYOR_ELECTION') {
      return tallyVotes(mayorVotes, players);
    }
    if (phase === 'WOLF_VOTE') {
      return wolfVotes ? tallyVotes(wolfVotes, players) : null;
    }
    if (phase === 'DAY') return dayTally;
    if (phase === 'VOTE_RESULT') return resultTally;
    return null;
  }, [phase, players, mayorVotes, wolfVotes, dayTally, resultTally]);

  if (!game || !me) return null;

  const isMayorPhase =
    game.phase === 'MAYOR_ELECTION' || game.phase === 'MAYOR_RESULT';

  return {
    phase: game.phase,
    phaseEndsAt,
    players: game.players,
    voteTally,
    myVote: isMayorPhase ? me.myMayorVote : me.myDayVote,
    myWolfVote: me.night?.wolfVotes?.[me.playerId] ?? null,
    /** 늑대 투표 제안 현황(제안자 → 대상). 늑대 진영이 아니거나 밤이 아니면 빈 객체. */
    wolfProposals: me.night?.wolfProposals ?? NO_PROPOSALS,
    nightInput: me.night ?? NO_NIGHT_INPUT,
    ability: me.ability,
    sedated: me.sedated,
    /** 카우보이 올가미에 묶여 이번 낮 투표를 할 수 없다. */
    lassoed: game.lassoedIds.includes(me.playerId),
    /** 늑대 진영(하얀 늑대 포함)이면 늑대 투표에 참여한다. */
    isWolfVoter: me.knownWolfIds !== null,
    /** 늑대 진영(하얀 늑대 포함)이면서 마취되지 않았을 때만 늑대 투표를 할 수 있다. */
    canWolfVote: me.knownWolfIds !== null && !me.sedated,
    isShooter: me.isShooter,
    /** 시장 승계 페이즈의 지명 권한자(사망한 이전 시장)에게만 값이 있다. */
    mayorNomination: me.mayorNomination,
    /** 시장 승계 결과 페이즈에 공개되는 새 시장. */
    mayorSuccessorId: game.mayorSuccession?.successorId ?? null,
    lastNightResult: game.lastNightResult,
    lastVoteResult: game.lastVoteResult,
    lastShotResult: game.lastShotResult,
    shooterId: game.shooterId,
    /** 서버가 알린 사격자의 조준 대상. 사격자 본인은 직접 고른 대상을 쓴다. */
    shooterAimTargetId,
    sedatedIds: game.sedatedIds,
    knownWolfIds: me.knownWolfIds ?? NO_PLAYER_IDS,
    engineerDetections: game.engineerDetections,
    wizardShieldNotice: game.wizardShieldNotice,
    infectionNotice: game.infectionNotice,
    informantReveals: game.informantReveals,
    detectiveReveals: game.detectiveReveals,
    lassoedIds: game.lassoedIds,
    investigations: me.investigations,
    independentKills: me.independentKills,
    gameOver: game.gameOver,
    myId: me.playerId,
    myTeam: me.team,
    myRole: me.role,
    gameRoles,
    teamCounts,
    aliveTeamCounts,
    actions,
  };
}

export type GameController = NonNullable<ReturnType<typeof useGame>>;
