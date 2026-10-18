/**
 * 시간 값은 epoch milliseconds, 제한 시간 설정은 초 단위.
 */

// 기본 타입
export type PlayerId = string;
export type RoomId = string;
export type Timestamp = number;

export type Phase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'MAYOR_ELECTION'
  /** 시장 선거 결과 공개. 서버 명세에 아직 없는 페이즈로 `[확인 필요]`. */
  | 'MAYOR_RESULT'
  | 'NIGHT'
  | 'NIGHT_RESULT'
  | 'HUNTER'
  | 'HUNTER_RESULT'
  | 'DICTATOR'
  | 'DICTATOR_RESULT'
  | 'DAY'
  | 'VOTE_RESULT'
  | 'GAME_OVER';

export type TimedPhase = Extract<Phase, 'NIGHT' | 'MAYOR_ELECTION' | 'DAY'>;
export type Team = 'CITIZEN' | 'WEREWOLF' | 'INDEPENDENT';
export type CitizenRole = 'DOCTOR' | 'GUARD' | 'HUNTER' | 'DICTATOR' | 'WITCH';
export type WerewolfRole = 'BLACK_WOLF' | 'FOG_WOLF' | 'GRAY_WOLF';
export type SharedRole = 'CLONER' | 'ANESTHETIST' | 'GRAVEKEEPER';
export type IndependentRole = 'WHITE_WOLF' | 'WIZARD';
export type RoleId = CitizenRole | WerewolfRole | SharedRole | IndependentRole;
export type GameMode = 'BLIND' | 'ACCUSATION';
export type VoteChoice = PlayerId | 'SKIP';
export type DeathCause =
  | 'WOLF_ATTACK'
  | 'WHITE_WOLF_ATTACK'
  | 'DEATH_POTION'
  | 'DAY_VOTE'
  | 'HUNTER_SHOT'
  | 'DICTATOR_SHOT'
  | 'DICTATOR_BACKFIRE' // 독재자가 시민을 쏴서 본인도 사망
  | 'WIZARD_GUESS'
  | 'WIZARD_BACKFIRE'; // 마법사 추측 실패

// 방장 설정
export interface TeamCounts {
  citizen: number;
  werewolf: number;
  independent: number;
}

/** 진영 인원 수에서 직업 합계를 뺀 값이 일반 시민/일반 늑대인간 수. */
export interface RoleCounts {
  citizen: Partial<Record<CitizenRole | SharedRole, number>>;
  werewolf: Partial<Record<WerewolfRole | SharedRole, number>>;
  independent: Partial<Record<IndependentRole, number>>;
}

export interface GameModes {
  blind: boolean;
  accusation: boolean;
}

/** 페이즈별 제한 시간 (초). */
export type PhaseDurations = Record<TimedPhase, number>;

export interface GameSettings {
  teamCounts: TeamCounts;
  roleCounts: RoleCounts;
  modes: GameModes;
  phaseDurations: PhaseDurations;
}

// 능력 제출, 채팅, 알림
export type WizardGuess =
  { kind: 'TEAM'; team: Team } | { kind: 'ROLE'; role: RoleId };

export type NightAction =
  | { type: 'DOCTOR_HEAL'; targetId: PlayerId }
  | { type: 'GUARD_INVESTIGATE'; targetId: PlayerId }
  /** 발동만 제출하고, 사격 대상은 DICTATOR 페이즈에서 선택. */
  | { type: 'DICTATOR_ACTIVATE' }
  | { type: 'WITCH_HEAL_POTION' }
  | { type: 'WITCH_DEATH_POTION'; targetId: PlayerId }
  /** 늑대 투표 결과 대상에게 적용. */
  | { type: 'BLACK_WOLF_INFECT' }
  | { type: 'FOG_WOLF_ACTIVATE' }
  | { type: 'GRAY_WOLF_ACTIVATE' }
  | { type: 'CLONER_ACTIVATE' }
  | { type: 'ANESTHETIST_SEDATE'; targetId: PlayerId }
  | { type: 'GRAVEKEEPER_INVESTIGATE'; targetId: PlayerId }
  | { type: 'WHITE_WOLF_KILL'; targetId: PlayerId }
  | { type: 'WIZARD_PROTECT' }
  | { type: 'WIZARD_GUESS'; targetId: PlayerId; guess: WizardGuess };

export type NightActionType = NightAction['type'];

export interface ChatMessage {
  id: string;
  senderId: PlayerId;
  text: string;
  sentAt: Timestamp;
}

export type AccusationNotice = 'WEREWOLF_ACCUSED' | 'NO_WEREWOLF_ACCUSED';

export interface VoteTally {
  /** 시장 1.5, 복제술사 ×2를 반영한 가중치 합. */
  byTarget: Record<PlayerId, number>;
  skip: number;
  aliveCount: number;
}

export type InvestigationResult = {
  day: number;
  source: 'GUARD' | 'GRAVEKEEPER';
  targetId: PlayerId;
  team: Team;
  role: RoleId | null;
};

export type PrivateNotice =
  | { type: 'INVESTIGATION'; result: InvestigationResult }
  | { type: 'SEDATED'; day: number }
  | { type: 'INFECTED'; day: number }
  | {
      type: 'WIZARD_GUESS_RESULT';
      day: number;
      targetId: PlayerId;
      success: boolean;
    };

export type Winner =
  | { team: 'CITIZEN' }
  | { team: 'WEREWOLF' }
  | { team: 'INDEPENDENT'; playerId: PlayerId };

// 공개 상태: 방 전체에 전송
export interface PublicPlayer {
  id: PlayerId;
  nickname: string;
  seatIndex: number;
  connected: boolean;
  alive: boolean;
  isMayor: boolean;
  isHost: boolean;
  /** 일반 모드: 사망자만 공개. 블라인드 모드: 항상 null. */
  revealedTeam: Team | null;
}

/** 공개용 사망 정보 (사망 원인 포함, 직업 제외) */
export interface PublicDeath {
  playerId: PlayerId;
  cause: DeathCause;
  /** 블라인드 모드면 null */
  team: Team | null;
}

/** 지난밤 결과. NIGHT_RESULT 페이즈에 공개한다. */
export interface PublicNightResult {
  lastNightDeaths: PublicDeath[];
  /** 의사 치료로 살아난 플레이어. */
  protectedId: PlayerId | null;
  /** 마녀의 회복의 물약으로 살아난 플레이어. */
  healedIds: PlayerId[];
}

export interface PublicDayVote {
  /** 안개여도 투표 완료 여부는 공개. */
  votedIds: PlayerId[];
  /** 안개면 null. */
  votes: Record<PlayerId, VoteChoice> | null;
  fog: boolean;
  timerShortened: boolean;
}

export interface PublicVoteResult {
  killed: PublicDeath | null;
  /** 안개면 null. */
  tally: VoteTally | null;
  /** 안개면 null. */
  votes: Record<PlayerId, VoteChoice> | null;
  fog: boolean;
}

/**
 * 사격 결과. HUNTER_RESULT / DICTATOR_RESULT 페이즈에 공개한다.
 * 서버 명세에 아직 없는 필드로, 형태는 `[확인 필요]`.
 */
export interface PublicShotResult {
  shooterId: PlayerId;
  /** 사격 포기면 null. */
  targetId: PlayerId | null;
  /** 이번 사격으로 사망한 플레이어. 사격 포기면 빈 배열. */
  deaths: PublicDeath[];
}

export interface PublicGameOver {
  winner: Winner;
  winnerIds: PlayerId[];
  /** 게임 종료 시 전원 직업 공개 (블라인드 모드 포함). */
  reveals: Array<{
    playerId: PlayerId;
    team: Team;
    originalTeam: Team;
    role: RoleId | null;
    originalRole: RoleId | null;
  }>;
}

export interface PublicGameState {
  roomId: RoomId;
  phase: Phase;
  /** 1일차부터 시작. N일차 밤과 낮이 같은 값을 공유. */
  day: number;
  phaseStartedAt: Timestamp;
  /** 타이머 없는 페이즈는 null. */
  phaseEndsAt: Timestamp | null;
  /** 클라이언트 타이머 보정용 서버 현재 시각. */
  serverNow: Timestamp;
  modes: GameModes;
  players: PublicPlayer[];
  mayorId: PlayerId | null;
  /** MAYOR_ELECTION 중 투표 완료자. */
  mayorElectionVotedIds: PlayerId[] | null;
  /** DAY 페이즈 중에만 값 존재. */
  dayVote: PublicDayVote | null;
  accusationNotice: AccusationNotice | null;
  infectionNotice: boolean;
  /** 회색 늑대 효과로 낮 시간이 1분으로 고정되었는지. */
  grayWolfActive: boolean;
  lastNightResult: PublicNightResult | null;
  lastVoteResult: PublicVoteResult | null;
  /** HUNTER_RESULT / DICTATOR_RESULT 페이즈에만 값 존재. `[확인 필요]` */
  lastShotResult: PublicShotResult | null;
  /** HUNTER / DICTATOR 페이즈 사격자. 공개 범위는 원본 명세상 확인 필요. */
  shooterId: PlayerId | null;
  gameOver: PublicGameOver | null;
}

// 개인 상태: 해당 플레이어에게만 전송
export interface PrivateAbilityView {
  role: RoleId;
  availableTonight: boolean;
  /** 무제한이면 null. */
  remainingUses: number | null;
  /** 마녀 전용. */
  witchPotions?: { heal: boolean; death: boolean };
  /** 의사 전용: 어제 치료하여 오늘 선택할 수 없는 대상. */
  blockedTargetIds?: PlayerId[];
}

export interface PrivateNightView {
  submittedAction: NightAction | null;
  accusationTargetId: PlayerId | null;
  /** 늑대 진영 (하얀 늑대 포함)에게만 제공. */
  wolfVotes: Record<PlayerId, PlayerId> | null;
  wolfChat: ChatMessage[] | null;
}

export interface PrivatePlayerState {
  playerId: PlayerId;
  team: Team;
  role: RoleId | null;
  lastNightInfected: boolean;
  /** 늑대 진영과 하얀 늑대에게만 제공. 하얀 늑대도 같은 편으로 포함. */
  knownWolfIds: PlayerId[] | null;
  ability: PrivateAbilityView | null;
  canAccuse: boolean;
  /** NIGHT 페이즈 중에만 값 존재. */
  night: PrivateNightView | null;
  myDayVote: VoteChoice | null;
  myMayorVote: PlayerId | null;
  /** 이번 낮 마취 상태 (투표 불가). */
  sedated: boolean;
  /** 시장 1.5 × 복제술사 2 반영. */
  voteWeight: number;
  isShooter: boolean;
  investigations: InvestigationResult[];
  notices: PrivateNotice[];
}

export const CHAT_MAX_LENGTH = 200;
