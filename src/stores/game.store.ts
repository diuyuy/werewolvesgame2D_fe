import type {
  DayVoteProgressPayload,
  MayorVoteProgressPayload,
  ShooterAimPayload,
  TimerShortenedPayload,
} from '@/types/socket';
import type {
  InvestigationResult,
  PlayerId,
  PrivatePlayerState,
  PublicGameState,
  Timestamp,
} from '@/types/types';
import { create } from 'zustand';

interface GameStore {
  /** 게임 시작 전이면 null. 현재 페이즈는 game.phase만 따른다. */
  game: PublicGameState | null;
  me: PrivatePlayerState | null;
  /** 시장 선거 득표 현황. PublicGameState에는 투표 완료자만 있어서 따로 둔다. */
  mayorVotes: Record<PlayerId, PlayerId>;
  /** 사격 페이즈에 서버가 알린, 사격자가 겨누는 대상. 새로고침하면 복구하지 않는다. */
  shooterAimTargetId: PlayerId | null;
  /** 서버 시각 - 클라이언트 시각. 서버 시각을 받을 때마다 다시 잰다. */
  clockOffset: number;
  hydrate: (
    game: PublicGameState | null,
    me: PrivatePlayerState | null,
  ) => void;
  setGame: (game: PublicGameState) => void;
  setMe: (me: PrivatePlayerState) => void;
  setDayVoteProgress: (progress: DayVoteProgressPayload) => void;
  setMayorVoteProgress: (progress: MayorVoteProgressPayload) => void;
  shortenTimer: (payload: TimerShortenedPayload) => void;
  setShooterAim: (payload: ShooterAimPayload) => void;
  /** 조사 결과는 능력 제출 ack로 바로 오므로 다음 game:private 전에 미리 쌓아 둔다. */
  addInvestigation: (result: InvestigationResult) => void;
  reset: () => void;
}

const offsetFrom = (serverNow: Timestamp) => serverNow - Date.now();

const initialState = {
  game: null,
  me: null,
  mayorVotes: {},
  shooterAimTargetId: null,
  clockOffset: 0,
} satisfies Partial<GameStore>;

export const useGameStore = create<GameStore>()((set) => ({
  ...initialState,

  hydrate: (game, me) =>
    set({
      ...initialState,
      game,
      me,
      clockOffset: game ? offsetFrom(game.serverNow) : 0,
    }),

  // 페이즈가 바뀌면 이전 페이즈의 시장 득표 현황과 사격 조준 대상은 의미가 없으므로 지운다.
  setGame: (game) =>
    set((state) => {
      const samePhase = state.game?.phase === game.phase;
      return {
        game,
        clockOffset: offsetFrom(game.serverNow),
        mayorVotes: samePhase ? state.mayorVotes : {},
        shooterAimTargetId: samePhase ? state.shooterAimTargetId : null,
      };
    }),

  setMe: (me) => set({ me }),

  setDayVoteProgress: (dayVote) =>
    set((state) => (state.game ? { game: { ...state.game, dayVote } } : {})),

  setMayorVoteProgress: ({ votedIds, votes }) =>
    set((state) =>
      state.game
        ? {
            game: { ...state.game, mayorElectionVotedIds: votedIds },
            mayorVotes: votes,
          }
        : {},
    ),

  // 이미 다음 페이즈로 넘어갔다면 늦게 도착한 단축 알림은 무시한다.
  shortenTimer: ({ phase, phaseEndsAt, serverNow }) =>
    set((state) =>
      state.game?.phase === phase
        ? {
            game: { ...state.game, phaseEndsAt },
            clockOffset: offsetFrom(serverNow),
          }
        : {},
    ),

  // 이미 다음 페이즈로 넘어갔거나 사격자가 다르면 늦게 도착한 조준 알림은 무시한다.
  setShooterAim: ({ phase, shooterId, targetId }) =>
    set((state) =>
      state.game?.phase === phase && state.game.shooterId === shooterId
        ? { shooterAimTargetId: targetId }
        : {},
    ),

  // 같은 결과가 game:private로 이미 왔으면 다시 넣지 않는다.
  addInvestigation: (result) =>
    set((state) => {
      if (!state.me) return {};
      const exists = state.me.investigations.some(
        ({ day, source, targetId }) =>
          day === result.day &&
          source === result.source &&
          targetId === result.targetId,
      );
      if (exists) return {};
      return {
        me: {
          ...state.me,
          investigations: [...state.me.investigations, result],
        },
      };
    }),

  reset: () => set(initialState),
}));

/** 현재 페이즈 마감 시각을 클라이언트 시계 기준으로 돌려준다. 타이머 없는 페이즈는 null. */
export const selectPhaseEndsAt = (state: GameStore): Timestamp | null =>
  state.game?.phaseEndsAt == null
    ? null
    : state.game.phaseEndsAt - state.clockOffset;
