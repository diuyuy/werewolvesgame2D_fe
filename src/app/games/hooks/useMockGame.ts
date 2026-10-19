import {
  MOCK_ENGINEER_DETECTIONS,
  MOCK_KNOWN_WOLF_IDS,
  MOCK_NIGHT_RESULT,
  MOCK_PHASE_SECONDS,
  MOCK_SEDATED_IDS,
  MOCK_GAME_ROLES,
  MOCK_SHOOTER_IDS,
  MOCK_TEAM_COUNTS,
  MOCK_VOTE_TALLY,
  mockAbilityView,
  mockGameOver,
  mockInvestigation,
  mockMayorId,
  mockShotResult,
  mockVoteResult,
  MOCK_ROOM_STATE,
} from '@/game/mock';
import type {
  EngineerDetection,
  InvestigationResult,
  NightAction,
  Phase,
  PlayerId,
  PublicGameOver,
  PublicVoteResult,
  RoleId,
  Timestamp,
  VoteChoice,
  Winner,
} from '@/types/types';
import { useMemo, useReducer } from 'react';
import {
  applyMyVote,
  derivePlayers,
  NO_NIGHT_INPUT,
  type NightInput,
  type ShotResults,
} from '../derive';
import type { DevAbilityState } from '../NightAbilityDevPanel';
import { isShotPhase, NEXT_PHASE, shotPhaseOfResult } from '../phases';

/** registry에는 바뀐 값만 넣으므로 빈 배열도 참조가 유지되도록 상수로 둔다. */
const NO_PLAYER_IDS: PlayerId[] = [];
const NO_DETECTIONS: EngineerDetection[] = [];
const NO_INVESTIGATIONS: InvestigationResult[] = [];

interface MockGameState {
  phase: Phase;
  phaseEndsAt: Timestamp | null;
  myVote: VoteChoice | null;
  /** 늑대 투표는 낮 득표에 더하지 않도록 낮 투표와 따로 둔다. */
  myWolfVote: PlayerId | null;
  mayorId: PlayerId | null;
  voteResult: PublicVoteResult | null;
  shotResults: ShotResults;
  // TODO: 서버 연동 후 내 능력·마취·밤 입력은 me.ability, me.sedated, me.night를 따른다. 지금은 개발용 패널에서 고른 직업 시점으로 본다.
  devAbility: DevAbilityState;
  nightInput: NightInput;
  // TODO: 서버 연동 후 조사 결과는 me.investigations를 따른다. 지금은 조사를 제출하면 mock 결과를 바로 쌓는다.
  investigations: InvestigationResult[];
  gameOver: PublicGameOver | null;
}

/** 페이즈를 바꾸는 액션은 리듀서가 순수하도록 현재 시각(now)을 함께 넘긴다. */
type MockGameAction =
  | { type: 'vote'; vote: VoteChoice }
  | { type: 'submitNightAction'; action: NightAction }
  | { type: 'nextPhase'; targetId: PlayerId | null; now: Timestamp }
  | { type: 'changeDevAbility'; value: DevAbilityState }
  | { type: 'changeDevRole'; role: RoleId | null; now: Timestamp }
  | { type: 'devEndGame'; team: Winner['team']; now: Timestamp };

// TODO: 서버 연동 후 phaseEndsAt을 serverNow와의 차이만큼 보정해 넣는다. 지금은 페이즈가 바뀔 때 mock 시간으로 시작한다.
/** 같은 페이즈로 바꾸면 타이머를 다시 시작하지 않는다. */
function enterPhase(
  state: MockGameState,
  phase: Phase,
  now: Timestamp,
): MockGameState {
  if (phase === state.phase) return state;

  const seconds = MOCK_PHASE_SECONDS[phase];
  return {
    ...state,
    phase,
    phaseEndsAt: seconds ? now + seconds * 1000 : null,
  };
}

function initialState(now: Timestamp): MockGameState {
  const seconds = MOCK_PHASE_SECONDS.MAYOR_ELECTION;
  return {
    phase: 'MAYOR_ELECTION',
    phaseEndsAt: seconds ? now + seconds * 1000 : null,
    myVote: null,
    myWolfVote: null,
    mayorId: null,
    voteResult: null,
    shotResults: {},
    devAbility: { role: 'DOCTOR', sedated: false, availableTonight: true },
    nightInput: NO_NIGHT_INPUT,
    investigations: NO_INVESTIGATIONS,
    gameOver: null,
  };
}

function reducer(state: MockGameState, action: MockGameAction): MockGameState {
  switch (action.type) {
    // TODO: 서버 연동 후 늑대 투표는 'night:wolfVote'를 { targetId }와 함께 보낸다.
    case 'vote': {
      if (state.phase !== 'WOLF_VOTE') return { ...state, myVote: action.vote };
      if (action.vote === 'SKIP') return state;
      return { ...state, myWolfVote: action.vote };
    }

    // TODO: 서버 연동 후 'night:submitAction'을 { action }과 함께 보낸다. 건너뛰기는 null을 보낸다.
    // 경비병·묘지기 조사 결과는 ack로 바로 돌아오므로 제출과 함께 쌓는다.
    case 'submitNightAction': {
      const investigation = mockInvestigation(action.action);
      return {
        ...state,
        nightInput: { ready: true, submittedAction: action.action },
        investigations: investigation
          ? [...state.investigations, investigation]
          : state.investigations,
      };
    }

    // TODO: 서버 연동 후 페이즈는 서버 상태를 따른다. 지금은 화면 확인용 mock 전환.
    // targetId는 사격자가 쏜 대상이며, 버튼으로 넘기면 사격 포기로 본다.
    case 'nextPhase': {
      const { phase, myVote } = state;
      const voteTally = applyMyVote(MOCK_VOTE_TALLY, myVote);
      const shooterId = MOCK_SHOOTER_IDS[phase];
      const next = { ...state };

      // 시장 선거·낮이 끝나면 내 투표로, 사격 페이즈가 끝나면 사격 대상으로 mock 결과를 만든다.
      if (phase === 'MAYOR_ELECTION') {
        next.mayorId = mockMayorId(myVote, voteTally);
      }
      // 시장 선거 투표가 낮 투표로 이어지지 않도록 결과 공개가 끝나면 지운다.
      if (phase === 'MAYOR_RESULT') next.myVote = null;
      // 늑대 투표는 그 밤에만 유효하다.
      if (phase === 'WOLF_VOTE') next.myWolfVote = null;
      if (phase === 'NIGHT_ABILITY') next.nightInput = NO_NIGHT_INPUT;
      if (phase === 'DAY') next.voteResult = mockVoteResult(myVote, voteTally);
      if (isShotPhase(phase) && shooterId) {
        next.shotResults = {
          ...state.shotResults,
          [phase]: mockShotResult(phase, shooterId, action.targetId),
        };
      }
      return enterPhase(next, NEXT_PHASE[phase] ?? 'DAY', action.now);
    }

    // 개발용 패널에서 직업·능력 상태를 바꾸면 처음부터 다시 고르도록 제출 내용을 지운다.
    case 'changeDevAbility':
      return {
        ...state,
        devAbility: action.value,
        nightInput: NO_NIGHT_INPUT,
      };

    // 직업을 바꾸면 다른 플레이어 시점이 되므로 이전 직업의 조사 결과도 지운다.
    case 'changeDevRole':
      return enterPhase(
        {
          ...state,
          devAbility: { ...state.devAbility, role: action.role },
          nightInput: NO_NIGHT_INPUT,
          investigations: NO_INVESTIGATIONS,
        },
        'NIGHT_ABILITY',
        action.now,
      );

    // TODO: 서버 연동 후 게임 결과는 'game:over'(game.gameOver)를 따른다. 지금은 개발용 패널에서 고른 진영이 이긴다.
    case 'devEndGame':
      return enterPhase(
        { ...state, gameOver: mockGameOver(action.team) },
        'GAME_OVER',
        action.now,
      );
  }
}

/**
 * 서버 연동 전까지 쓰는 화면 확인용 게임 상태.
 * 서버 연동 후에는 같은 모양을 돌려주는 훅(소켓 상태 + 이벤트 전송)으로 바꾼다.
 */
export type GameController = ReturnType<typeof useMockGame>;

export function useMockGame() {
  const [state, dispatch] = useReducer(reducer, null, () =>
    initialState(Date.now()),
  );
  const { phase, myVote, mayorId, voteResult, shotResults, devAbility } = state;

  const voteTally = useMemo(
    () => applyMyVote(MOCK_VOTE_TALLY, myVote),
    [myVote],
  );

  // TODO: 서버 연동 후 플레이어·사망자는 서버 상태를 따른다.
  const players = useMemo(
    () => derivePlayers({ phase, mayorId, voteResult, shotResults }),
    [phase, mayorId, voteResult, shotResults],
  );

  const ability = useMemo(
    () => mockAbilityView(devAbility.role, devAbility.availableTonight),
    [devAbility.role, devAbility.availableTonight],
  );

  const actions = useMemo(
    () => ({
      vote: (vote: VoteChoice) => dispatch({ type: 'vote', vote }),
      submitNightAction: (action: NightAction) =>
        dispatch({ type: 'submitNightAction', action }),
      nextPhase: (targetId: PlayerId | null = null) =>
        dispatch({ type: 'nextPhase', targetId, now: Date.now() }),
      changeDevAbility: (value: DevAbilityState) =>
        dispatch({ type: 'changeDevAbility', value }),
      changeDevRole: (role: RoleId | null) =>
        dispatch({ type: 'changeDevRole', role, now: Date.now() }),
      devEndGame: (team: Winner['team']) =>
        dispatch({ type: 'devEndGame', team, now: Date.now() }),
    }),
    [],
  );

  const isNight = phase === 'WOLF_VOTE' || phase === 'NIGHT_ABILITY';
  const resultOf = shotPhaseOfResult(phase);

  return {
    phase,
    phaseEndsAt: state.phaseEndsAt,
    players,
    voteTally,
    myVote,
    myWolfVote: state.myWolfVote,
    nightInput: state.nightInput,
    ability,
    devAbility,
    lastNightResult: phase === 'NIGHT_RESULT' ? MOCK_NIGHT_RESULT : null,
    lastVoteResult: phase === 'VOTE_RESULT' ? voteResult : null,
    lastShotResult: resultOf ? (shotResults[resultOf] ?? null) : null,
    // TODO: 서버 연동 후 사격자는 game.shooterId를 따른다.
    shooterId: MOCK_SHOOTER_IDS[phase] ?? null,
    // TODO: 서버 연동 후 마취된 플레이어는 game.sedatedIds를 따른다.
    sedatedIds: isNight ? MOCK_SEDATED_IDS : NO_PLAYER_IDS,
    // TODO: 서버 연동 후 늑대 진영 목록은 me.knownWolfIds ?? []를 따른다. 지금은 늑대 진영 시점으로 본다.
    knownWolfIds: MOCK_KNOWN_WOLF_IDS,
    // TODO: 서버 연동 후 엔지니어 감지 결과는 game.engineerDetections를 따른다.
    engineerDetections:
      phase === 'DAY' ? MOCK_ENGINEER_DETECTIONS : NO_DETECTIONS,
    investigations: state.investigations,
    gameOver: phase === 'GAME_OVER' ? state.gameOver : null,
    // TODO: 서버 연동 후 내 id는 me.playerId를 따른다. 지금은 로비와 같이 방장 시점으로 본다.
    myId: MOCK_ROOM_STATE.hostId,
    gameRoles: MOCK_GAME_ROLES,
    teamCounts: MOCK_TEAM_COUNTS,
    actions,
  };
}
