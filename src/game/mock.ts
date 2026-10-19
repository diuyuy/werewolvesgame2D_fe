import type {
  EngineerDetection,
  InvestigationResult,
  NightAction,
  Phase,
  PlayerId,
  PrivateAbilityView,
  PublicDeath,
  PublicGameOver,
  PublicNightResult,
  PublicPlayer,
  PublicShotResult,
  PublicVoteResult,
  RoleId,
  Team,
  VoteChoice,
  VoteTally,
  Winner,
} from '@/types/types';
import type { RoomState } from '@/types/socket';
import { ROLE_GROUPS } from '@/lib/roles';

/** 서버 연동 전까지 사용하는 14인 마을 mock 데이터. 시장은 시장 선거 뒤 applyMayor로 정한다. */
const NICKNAMES = [
  '달빛나그네',
  '도토리',
  '파수꾼',
  '늦잠쟁이',
  '숲지기',
  '반딧불',
  '물방앗간',
  '은방울',
  '부엉이',
  '대장장이',
  '빵굽는곰',
  '안개꽃',
  '양치기',
  '등불지기',
];

export const MOCK_PLAYERS: PublicPlayer[] = NICKNAMES.map((nickname, i) => ({
  id: `player-${i}`,
  nickname,
  seatIndex: i,
  connected: true,
  alive: true,
  isMayor: false,
  isHost: i === 0,
  revealedTeam: null,
}));

export const MOCK_VOTE_TALLY: VoteTally = {
  byTarget: {
    'player-0': 1,
    'player-1': 0,
    'player-2': 2,
    'player-3': 0,
    'player-4': 3.5,
    'player-5': 0,
    'player-6': 1,
    'player-7': 0,
    'player-8': 2,
    'player-9': 0,
    'player-10': 1,
    'player-11': 0,
    'player-12': 0,
    'player-13': 1,
  },
  skip: 0,
  aliveCount: MOCK_PLAYERS.length,
};

/** 타이머 확인용 페이즈별 제한 시간 (초). */
export const MOCK_PHASE_SECONDS: Partial<Record<Phase, number>> = {
  MAYOR_ELECTION: 60,
  MAYOR_RESULT: 10,
  DAY: 120,
  WOLF_VOTE: 60,
  NIGHT_ABILITY: 60,
  NIGHT_RESULT: 15,
  HUNTER_RESULT: 15,
  DICTATOR_RESULT: 15,
  VOTE_RESULT: 15,
  HUNTER: 30,
  DICTATOR: 30,
};

/** 밤 연출 확인용: 원인마다 다른 효과가 나오도록 고른 지난밤 사망자. */
export const MOCK_NIGHT_DEATHS: PublicDeath[] = [
  {
    playerId: 'player-4',
    cause: 'WOLF_ATTACK',
    isHunter: true,
    team: 'CITIZEN',
  },
  {
    playerId: 'player-9',
    cause: 'DEATH_POTION',
    isHunter: false,
    team: 'WEREWOLF',
  },
  {
    playerId: 'player-12',
    cause: 'WIZARD_GUESS',
    isHunter: false,
    team: 'INDEPENDENT',
  },
];

/**
 * 사격 페이즈 확인용 사격자. 지난밤 늑대에게 죽은 player-4가 사냥꾼, 살아 있는 player-6이 독재자다.
 * 서버 연동 전까지는 사격 버튼을 보기 위해 화면을 보는 플레이어도 사격자로 둔다.
 */
export const MOCK_SHOOTER_IDS: Partial<Record<Phase, PlayerId>> = {
  HUNTER: 'player-4',
  DICTATOR: 'player-6',
};

function isMockHunter(playerId: PlayerId): boolean {
  return playerId === MOCK_SHOOTER_IDS.HUNTER;
}

/**
 * 늑대 이름 표시 확인용: 화면을 보는 플레이어가 늑대 진영일 때 서로 아는 늑대 진영 플레이어.
 * 사격 결과 mock 진영(MOCK_TEAMS)의 늑대인간과 맞춘다.
 */
export const MOCK_KNOWN_WOLF_IDS: PlayerId[] = [
  'player-3',
  'player-9',
  'player-11',
];

/** 마취 표시 확인용: 밤(WOLF_VOTE / NIGHT_ABILITY) 동안 마취된 플레이어. */
export const MOCK_SEDATED_IDS: PlayerId[] = ['player-2'];

/** 묘지기 대상 확인용: 능력 사용(NIGHT_ABILITY) 페이즈에만 반영하는 이전 날 사망자. */
export const MOCK_PREVIOUS_DEATHS: PublicDeath[] = [
  {
    playerId: 'player-13',
    cause: 'DAY_VOTE',
    isHunter: false,
    team: 'CITIZEN',
  },
];

/** 의사·마취사 연속 대상 제한 확인용: 지난밤에 고른 대상. */
const MOCK_LAST_ABILITY_TARGET_ID: PlayerId = 'player-5';

/** 밤 능력 화면 확인용 내 능력 상태. 직업이 없으면 null. */
export function mockAbilityView(
  role: RoleId | null,
  availableTonight: boolean,
): PrivateAbilityView | null {
  if (!role) return null;

  return {
    role,
    availableTonight,
    remainingUses: null,
    ...(role === 'WITCH' && { witchPotions: { heal: true, death: true } }),
    ...((role === 'DOCTOR' || role === 'ANESTHETIST') && {
      blockedTargetIds: [MOCK_LAST_ABILITY_TARGET_ID],
    }),
  };
}

/**
 * 엔지니어 장비 확인용: DAY에 공개되는 감지 결과.
 * 지난밤 능력을 쓴 player-1, 쓰지 않은 player-11, 지난밤 사망한 player-9(사용함)에게 설치했다.
 */
export const MOCK_ENGINEER_DETECTIONS: EngineerDetection[] = [
  { targetId: 'player-1', usedAbility: true },
  { targetId: 'player-11', usedAbility: false },
  { targetId: 'player-9', usedAbility: true },
];

/** 밤 연출 확인용: 의사 치료와 회복의 물약 치료가 모두 나오도록 고른 지난밤 결과. */
export const MOCK_NIGHT_RESULT: PublicNightResult = {
  lastNightDeaths: MOCK_NIGHT_DEATHS,
  protectedId: 'player-1',
  healedIds: ['player-7'],
};

/**
 * 투표 결과 연출 확인용: 내가 투표한 플레이어가 처형된다.
 * 건너뛰기했거나 투표하지 않았으면 아무도 처형되지 않는다.
 */
export function mockVoteResult(
  vote: VoteChoice | null,
  tally: VoteTally,
): PublicVoteResult {
  return {
    killed:
      vote && vote !== 'SKIP'
        ? {
            playerId: vote,
            cause: 'DAY_VOTE',
            isHunter: isMockHunter(vote),
            team: 'WEREWOLF',
          }
        : null,
    tally,
  };
}

/**
 * 시장 선거 결과 확인용: 내가 투표한 플레이어가 시장이 된다.
 * 투표하지 않았으면 최다 득표자가 시장이 된다.
 */
export function mockMayorId(
  vote: VoteChoice | null,
  tally: VoteTally,
): PlayerId {
  if (vote && vote !== 'SKIP') return vote;

  const [topId] = Object.entries(tally.byTarget).reduce((top, entry) =>
    entry[1] > top[1] ? entry : top,
  );
  return topId;
}

/** 사격 결과 확인용 진영. 지난밤 사망자 진영과 맞추고, 나머지는 시민이다. */
const MOCK_TEAMS: Partial<Record<PlayerId, Team>> = {
  'player-3': 'WEREWOLF',
  'player-9': 'WEREWOLF',
  'player-11': 'WEREWOLF',
  'player-8': 'INDEPENDENT',
  'player-12': 'INDEPENDENT',
};

function mockTeam(playerId: PlayerId): Team {
  return MOCK_TEAMS[playerId] ?? 'CITIZEN';
}

/**
 * 조사 결과 확인용 직업. 진영(MOCK_TEAMS)·사격자와 맞추고, 나머지는 직업이 없다.
 * 공용 직업(묘지기)이 늑대 진영에 배정된 경우와 독립 진영 두 역할을 모두 확인할 수 있게 고른다.
 */
const MOCK_ROLES: Partial<Record<PlayerId, RoleId>> = {
  'player-1': 'DOCTOR',
  'player-3': 'BLACK_WOLF',
  'player-4': 'HUNTER',
  'player-5': 'WITCH',
  'player-6': 'DICTATOR',
  'player-7': 'ENGINEER',
  'player-8': 'WHITE_WOLF',
  'player-11': 'GRAVEKEEPER',
  'player-12': 'WIZARD',
  'player-13': 'GAMBLER',
};

/** 직업 목록 확인용: 모든 직업이 포함된 게임. */
// TODO: 서버 연동 후 방장 설정(GameSettings.roles)에서 true인 직업을 따른다.
export const MOCK_GAME_ROLES: RoleId[] = ROLE_GROUPS.flatMap(({ roles }) => [
  ...roles,
]);

/** 진영 인원 수 확인용: mock 플레이어의 진영(MOCK_TEAMS)을 센다. */
// TODO: 서버 연동 후 GameSettings.teamCounts와 독립 직업 수에서 구한다.
export const MOCK_TEAM_COUNTS: Record<Team, number> = {
  CITIZEN: 0,
  WEREWOLF: 0,
  INDEPENDENT: 0,
};
MOCK_PLAYERS.forEach(({ id }) => {
  MOCK_TEAM_COUNTS[mockTeam(id)] += 1;
});

/**
 * 경비병·묘지기 조사 결과 확인용: 조사 대상의 mock 진영·직업. 조사가 아니면 null.
 * mock은 날짜를 세지 않으므로 1일차로 둔다.
 */
export function mockInvestigation(
  action: NightAction,
): InvestigationResult | null {
  if (
    !action ||
    (action.type !== 'GUARD_INVESTIGATE' &&
      action.type !== 'GRAVEKEEPER_INVESTIGATE')
  ) {
    return null;
  }

  const { targetId } = action;
  return {
    day: 1,
    source: action.type === 'GUARD_INVESTIGATE' ? 'GUARD' : 'GRAVEKEEPER',
    targetId,
    team: mockTeam(targetId),
    role: MOCK_ROLES[targetId] ?? null,
  };
}

/**
 * 사격 결과 연출 확인용: 쏜 대상이 사망한다. 사격 포기면 사망자가 없다.
 * 독재자가 시민을 쐈으면 독재자도 역효과로 사망한다.
 */
export function mockShotResult(
  phase: 'HUNTER' | 'DICTATOR',
  shooterId: PlayerId,
  targetId: PlayerId | null,
): PublicShotResult {
  if (!targetId) return { shooterId, targetId, deaths: [] };

  const team = mockTeam(targetId);
  const deaths: PublicDeath[] = [
    {
      playerId: targetId,
      cause: phase === 'HUNTER' ? 'HUNTER_SHOT' : 'DICTATOR_SHOT',
      isHunter: isMockHunter(targetId),
      team,
    },
  ];
  if (phase === 'DICTATOR' && team === 'CITIZEN') {
    deaths.push({
      playerId: shooterId,
      cause: 'DICTATOR_BACKFIRE',
      isHunter: false,
      team: mockTeam(shooterId),
    });
  }
  return { shooterId, targetId, deaths };
}

/** 게임 결과 확인용 감염자: 원래 시민이었지만 검은 늑대에게 감염되어 늑대인간으로 끝난다. */
const MOCK_INFECTED_ID: PlayerId = 'player-10';

/**
 * 게임 결과 확인용: 고른 진영이 이긴 결과. 진영·직업은 조사 결과 mock(MOCK_TEAMS·MOCK_ROLES)과 맞춘다.
 * 독립 진영 승리는 마법사(player-12)가 이긴 것으로 본다.
 */
export function mockGameOver(team: Winner['team']): PublicGameOver {
  const reveals = MOCK_PLAYERS.map(({ id }) => {
    const infected = id === MOCK_INFECTED_ID;
    return {
      playerId: id,
      team: infected ? 'WEREWOLF' : mockTeam(id),
      originalTeam: mockTeam(id),
      role: MOCK_ROLES[id] ?? null,
      originalRole: MOCK_ROLES[id] ?? null,
    } satisfies PublicGameOver['reveals'][number];
  });

  const winner: Winner =
    team === 'INDEPENDENT' ? { team, playerId: 'player-12' } : { team };
  const winnerIds =
    winner.team === 'INDEPENDENT'
      ? [winner.playerId]
      : reveals
          .filter((reveal) => reveal.team === winner.team)
          .map(({ playerId }) => playerId);

  return { winner, winnerIds, reveals };
}

/** 지난밤 사망자를 반영한 플레이어 목록. */
export function applyDeaths(
  players: PublicPlayer[],
  deaths: PublicDeath[],
): PublicPlayer[] {
  return players.map((player) => {
    const death = deaths.find(({ playerId }) => playerId === player.id);
    return death
      ? { ...player, alive: false, revealedTeam: death.team }
      : player;
  });
}

/** 시장을 반영한 플레이어 목록. */
export function applyMayor(
  players: PublicPlayer[],
  mayorId: PlayerId | null,
): PublicPlayer[] {
  return players.map((player) => ({
    ...player,
    isMayor: player.id === mayorId,
  }));
}

/** 로비 확인용 방 코드. */
// TODO: 서버 연동 후 입장 세션의 roomCode를 따른다.
export const MOCK_ROOM_CODE = 'MOON42';

const MOCK_LOBBY_READY_IDS: PlayerId[] = [
  'player-1',
  'player-2',
  'player-3',
  'player-6',
];

/**
 * 로비 확인용 방 상태: 방장(player-0)을 포함한 8명이 모여 있고, 일부는 아직 준비하지 않았다.
 * 설정은 시민 5 + 늑대인간 2 + 독립(마법사) 1 = 8명으로 유효한 상태에서 시작한다.
 */
// TODO: 서버 연동 후 room:state를 따른다.
export const MOCK_ROOM_STATE: RoomState = {
  roomId: 'room-1',
  title: '보름달 뜨는 밤',
  maxPlayers: 12,
  isPrivate: false,
  status: 'LOBBY',
  hostId: 'player-0',
  players: MOCK_PLAYERS.slice(0, 8).map(({ id, nickname, isHost }) => ({
    id,
    nickname,
    isHost,
    ready: MOCK_LOBBY_READY_IDS.includes(id),
    connected: id !== 'player-5',
  })),
  settings: {
    teamCounts: { citizen: 5, werewolf: 2 },
    roles: {
      citizen: {
        DOCTOR: true,
        GUARD: true,
        HUNTER: false,
        DICTATOR: false,
        WITCH: false,
      },
      werewolf: { BLACK_WOLF: false },
      shared: {
        ANESTHETIST: false,
        GRAVEKEEPER: false,
        AGITATOR: false,
        INFORMANT: false,
        ENGINEER: true,
        GAMBLER: false,
      },
      independent: { WHITE_WOLF: false, WIZARD: true },
    },
    modes: { blind: false },
    phaseDurations: {
      MAYOR_ELECTION: 60,
      WOLF_VOTE: 60,
      NIGHT_ABILITY: 60,
      DAY: 120,
    },
  },
};
