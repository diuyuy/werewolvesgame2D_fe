/**
 * 시간 값은 epoch milliseconds, 제한 시간 설정은 초 단위.
 */

// 기본 타입
export type PlayerId = string;
export type RoomId = string;
export type Timestamp = number;
/** 플레이어가 로비에서 고르는 망토 색. 방 안에서 중복 불가. */
export type PlayerColor =
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'purple'
  | 'orange'
  | 'pink'
  | 'sky'
  | 'teal'
  | 'lime'
  | 'brown'
  | 'gray'
  | 'black'
  | 'white';

export type Phase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'MAYOR_ELECTION'
  | 'MAYOR_RESULT'
  | 'MAYOR_SUCCESSION'
  | 'MAYOR_SUCCESSION_RESULT'
  | 'WOLF_VOTE'
  | 'NIGHT_ABILITY'
  | 'NIGHT_RESULT'
  | 'HUNTER'
  | 'HUNTER_RESULT'
  | 'DICTATOR'
  | 'DICTATOR_RESULT'
  | 'DAY_ANNOUNCE' // 마법사 보호·감염 공지·밀고자 공개·엔지니어 감지 결과 연출
  | 'DAY' // 토론 + 투표 통합
  | 'VOTE_RESULT'
  | 'GAME_OVER';

/** 타이머가 있는 페이즈 (방장이 시간 설정 가능). */
export type TimedPhase = Extract<
  Phase,
  'MAYOR_ELECTION' | 'MAYOR_SUCCESSION' | 'WOLF_VOTE' | 'NIGHT_ABILITY' | 'DAY'
>;
export type Team = 'CITIZEN' | 'WEREWOLF' | 'INDEPENDENT';
/** 전체 공개용 진영. 'unknown'은 회색 늑대가 숨긴 낮 투표 사망자의 표시값이며 실제 진영이 아니다. */
export type PublicTeam = Team | 'unknown';
/** 시민 전용. */
export type CitizenRole =
  'DOCTOR' | 'GUARD' | 'HUNTER' | 'DICTATOR' | 'WITCH' | 'DETECTIVE';
/** 늑대인간 전용. */
export type WerewolfRole = 'BLACK_WOLF' | 'GRAY_WOLF';
/** 공용 (시민·늑대인간 어느 쪽에도 배정 가능). */
export type SharedRole =
  | 'ANESTHETIST'
  | 'GRAVEKEEPER'
  | 'AGITATOR'
  | 'INFORMANT'
  | 'ENGINEER'
  | 'COWBOY';
/** 독립 진영 고유 능력. 직업과 같은 슬롯으로 취급. */
export type IndependentRole = 'WHITE_WOLF' | 'WIZARD' | 'ASSASSIN';
export type RoleId = CitizenRole | WerewolfRole | SharedRole | IndependentRole;
export type GameMode = 'BLIND';
export type VoteChoice = PlayerId | 'SKIP';
export type DeathCause =
  | 'WOLF_ATTACK'
  | 'WHITE_WOLF_ATTACK'
  | 'ASSASSIN_ATTACK'
  | 'DEATH_POTION'
  | 'DAY_VOTE'
  | 'HUNTER_SHOT'
  | 'DICTATOR_SHOT'
  | 'DICTATOR_BACKFIRE' // 독재자가 시민을 쏘거나 시간 내 미사격하여 본인 사망
  | 'WIZARD_GUESS'
  | 'WIZARD_BACKFIRE'; // 마법사 추측 실패

// 방장 설정
/** 독립 진영 인원 수는 RoleSettings.independent에서 활성화된 역할 수로 계산. */
export interface TeamCounts {
  citizen: number;
  werewolf: number;
}

/**
 * 각 직업 및 독립 진영 역할은 게임당 최대 1명만 배정.
 * 공용 직업은 사용 여부만 설정하고, 배정 진영은 설정할 수 없음.
 * 진영 인원 수에서 배정된 직업 수를 뺀 값이 일반 시민/일반 늑대인간 수.
 */
export interface RoleSettings {
  citizen: Record<CitizenRole, boolean>;
  werewolf: Record<WerewolfRole, boolean>;
  shared: Record<SharedRole, boolean>;
  independent: Record<IndependentRole, boolean>;
}

export interface GameModes {
  blind: boolean;
}

/** 페이즈별 제한 시간 (초). */
export type PhaseDurations = Record<TimedPhase, number>;

export interface GameSettings {
  /** 방 최대 인원. 방장이 로비에서 바꾼다. */
  maxPlayers: number;
  teamCounts: TeamCounts;
  roles: RoleSettings;
  modes: GameModes;
  phaseDurations: PhaseDurations;
}

// 능력 제출, 채팅, 알림
export type WizardGuess =
  { kind: 'TEAM'; team: Team } | { kind: 'ROLE'; role: RoleId };

/** NIGHT_ABILITY에서 제출하는 능력. null은 능력 미사용. 늑대 투표는 별도 페이즈. */
export type NightAction =
  | null
  | { type: 'DOCTOR_HEAL'; targetId: PlayerId }
  | { type: 'GUARD_INVESTIGATE'; targetId: PlayerId }
  | { type: 'DETECTIVE_WATCH'; targetId: PlayerId }
  /** 발동만 제출하고, 사격 대상은 DICTATOR 페이즈에서 선택. */
  | { type: 'DICTATOR_ACTIVATE' }
  | { type: 'WITCH_HEAL_POTION' }
  | { type: 'WITCH_DEATH_POTION'; targetId: PlayerId }
  /** 늑대 투표 결과 대상에게 적용. */
  | { type: 'BLACK_WOLF_INFECT' }
  /** 이어지는 낮 투표 사망자의 진영을 숨긴다. */
  | { type: 'GRAY_WOLF_HIDE' }
  | { type: 'ANESTHETIST_SEDATE'; targetId: PlayerId }
  | { type: 'GRAVEKEEPER_INVESTIGATE'; targetId: PlayerId }
  | { type: 'AGITATOR_AGITATE'; targetId: PlayerId }
  | { type: 'INFORMANT_REVEAL'; targetId: PlayerId }
  | { type: 'ENGINEER_INSTALL'; targetId: PlayerId }
  | { type: 'COWBOY_LASSO'; targetId: PlayerId }
  | { type: 'WHITE_WOLF_KILL'; targetId: PlayerId }
  | { type: 'ASSASSIN_KILL'; targetId: PlayerId }
  | { type: 'WIZARD_PROTECT' }
  | { type: 'WIZARD_GUESS'; targetId: PlayerId; guess: WizardGuess };

export type NightActionType = NonNullable<NightAction>['type'];

export interface ChatMessage {
  id: string;
  senderId: PlayerId;
  text: string;
  sentAt: Timestamp;
}

/** 밤 처리 완료 후 진영·직업의 스냅샷. 사망한 대상도 포함. */
export interface InformantReveal {
  targetId: PlayerId;
  team: Team;
  role: RoleId | null;
}

export interface EngineerDetection {
  targetId: PlayerId;
  /** 유효한 능력 사용만 포함. 늑대 투표는 제외. */
  usedAbility: boolean;
}

export interface VoteTally {
  /** 대상별 득표 합계 (선동 표 + 시장 가중치 반영). */
  byTarget: Record<PlayerId, number>;
  skip: number;
  /** 과반 기준이 된 생존자 수. */
  aliveCount: number;
}

export type InvestigationResult = {
  day: number;
  source: 'GUARD' | 'GRAVEKEEPER';
  targetId: PlayerId;
  team: Team;
  role: RoleId | null;
};

/** 하얀 늑대·마법사·암살자가 본인 능력으로 처치한 대상의 사망 당시 진영·직업. role이 null이면 직업 없음. */
export interface IndependentKillResult {
  day: number;
  targetId: PlayerId;
  team: Team;
  role: RoleId | null;
}

/**
 * DAY_ANNOUNCE부터 모두에게 공개하는 탐정 결과. suspectIds는 서버가 섞은 순서이며 실제 범인을 구분하지 않는다.
 * 두 번째 후보가 없으면 용의자는 1명이다. 실제 범인이 이미 사망했을 수 있으므로 사망자도 포함한다.
 */
export interface DetectiveReveal {
  detectiveId: PlayerId;
  day: number;
  /** 탐정이 관찰했고 그 밤 사망한 대상. 용의자가 아니다. */
  targetId: PlayerId;
  suspectIds: PlayerId[];
}

/** 밤 능력 제출 ack로 반환하는 즉시 결과. 별도 개인 알림 이벤트는 없다. */
export type NightActionResult = {
  type: 'INVESTIGATION';
  result: InvestigationResult;
};

export type Winner =
  | { team: 'CITIZEN' }
  | { team: 'WEREWOLF' }
  | { team: 'INDEPENDENT'; playerId: PlayerId }
  | { team: 'DRAW' };

// 공개 상태: 방 전체에 전송
export interface PublicPlayer {
  id: PlayerId;
  nickname: string;
  /** 로비에서 고른 망토 색. 게임 중에는 바뀌지 않는다. */
  color: PlayerColor;
  seatIndex: number;
  connected: boolean;
  alive: boolean;
  isMayor: boolean;
  isHost: boolean;
  /** 일반 모드: 사망자는 Team, 생존자는 null. 블라인드 모드: 항상 null. */
  revealedTeam: PublicTeam | null;
}

/** 공개용 사망 정보 (사망 원인 및 사냥꾼 여부 포함) */
export interface PublicDeath {
  playerId: PlayerId;
  cause: DeathCause;
  isHunter: boolean;
  /** 블라인드 모드면 null. 회색 늑대가 숨긴 낮 투표 사망자는 'unknown' */
  team: PublicTeam | null;
  /** 독립 진영은 직업이 곧 진영이므로 함께 공개한다. 독립 진영이 아니거나 블라인드 모드면 null */
  independentRole: IndependentRole | null;
}

/** 지난밤 결과. NIGHT_RESULT 페이즈에 공개한다. */
export interface PublicNightResult {
  lastNightDeaths: PublicDeath[];
  /** 의사가 치료한 대상. */
  protectedId: PlayerId | null;
  /** 마녀의 치료의 물약으로 치료된 대상 목록. */
  healedIds: PlayerId[];
}

export interface PublicDayVote {
  /** 투표 완료 여부만 공개. 개별 투표 대상은 비공개. */
  votedIds: PlayerId[];
  /** 실시간 대상별 득표 및 건너뛰기 합계. */
  tally: VoteTally;
  timerShortened: boolean;
}

export interface PublicVoteResult {
  killed: PublicDeath | null;
  /** 최종 득표 합계. 개별 투표 대상은 비공개. */
  tally: VoteTally;
}

/** 사격 결과. HUNTER_RESULT / DICTATOR_RESULT 페이즈에 공개한다. */
export interface PublicShotResult {
  shooterId: PlayerId;
  /** 사격 포기(독재자는 시간 내 미사격)면 null. */
  targetId: PlayerId | null;
  /** 이번 사격으로 사망한 플레이어. 사냥꾼의 사격 포기면 빈 배열, 독재자의 미사격이면 독재자 본인(역효과)만 담긴다. */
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
  /** 현재 진영 기준 생존 인원. 사망·감염을 반영하며 블라인드 모드에서는 null. */
  aliveTeamCounts: {
    citizen: number;
    werewolf: number;
    whiteWolf: number;
    assassin: number;
    wizard: number;
  } | null;
  mayorId: PlayerId | null;
  /** WOLF_VOTE / NIGHT_ABILITY 중 이번 밤 마취된 사용자. 그 외에는 빈 배열. */
  sedatedIds: PlayerId[];
  /** 승계 진행·결과 페이즈에서만 공개. 지명 대상(successorId)은 결과 페이즈에서만 공개한다. */
  mayorSuccession: {
    previousMayorId: PlayerId;
    successorId: PlayerId | null;
  } | null;
  /** MAYOR_ELECTION 중 투표 완료자. */
  mayorElectionVotedIds: PlayerId[] | null;
  /** DAY 페이즈 중에만 값 존재. */
  dayVote: PublicDayVote | null;
  /** 카우보이에게 묶여 이번 낮 투표를 할 수 없는 대상. DAY에서만 공개하며 그 외에는 빈 배열. */
  lassoedIds: PlayerId[];
  /**
   * 지난밤 마법사가 자기 보호로 공격을 막아냈으면 true. 마법사가 누구인지, 어떤 공격이었는지는 공개하지 않는다.
   * 의사·마녀도 같은 밤 마법사를 치료했으면 정체가 드러날 수 있어 false. DAY_ANNOUNCE 시작 전에는 false.
   */
  wizardShieldNotice: boolean;
  /** 검은 늑대에게 감염된 사용자가 있으면 true. */
  infectionNotice: boolean;
  /** DAY_ANNOUNCE 시작 전에는 빈 배열. 블라인드 모드에서도 공개. */
  informantReveals: InformantReveal[];
  /** DAY_ANNOUNCE 시작 전에는 빈 배열. 감지 대상과 사용 여부만 공개. */
  engineerDetections: EngineerDetection[];
  /**
   * DAY_ANNOUNCE 시작 전에는 빈 배열. 블라인드 모드에서도 공개. 탐정마다 1건이며 DAY까지 유지하고,
   * 다음 WOLF_VOTE에서 비운다.
   */
  detectiveReveals: DetectiveReveal[];
  lastNightResult: PublicNightResult | null;
  lastVoteResult: PublicVoteResult | null;
  lastShotResult: PublicShotResult | null;
  /** HUNTER / DICTATOR 페이즈의 사격자. */
  shooterId: PlayerId | null;
  gameOver: PublicGameOver | null;
}

// 개인 상태: 해당 플레이어에게만 전송
export interface PrivateAbilityView {
  role: RoleId;
  /** 마취, 쿨다운, 2일차 제한, 사용 완료 등 반영. */
  availableTonight: boolean;
  /** 1회성 능력의 남은 횟수. 무제한이면 null. */
  remainingUses: number | null;
  /** 마녀 전용. */
  witchPotions?: { heal: boolean; death: boolean };
  /** 의사·마취사: 연속 대상 제한 등을 반영한 선택 불가 대상. 암살자·탐정·카우보이: 자기 자신. */
  blockedTargetIds?: PlayerId[];
}

export interface PrivateNightView {
  /** 능력 입력 확정 여부. true이면 능력 수정 불가. */
  ready: boolean;
  submittedAction: NightAction | null;
  /** 검은 늑대에게만 확정 대상 통지. 그 외에는 null. */
  infectionTargetId: PlayerId | null;
  /** 늑대 진영 (하얀 늑대 포함)에게만 제공. */
  wolfVotes: Record<PlayerId, PlayerId> | null;
  /**
   * 늑대 진영 (하얀 늑대 포함)에게만 제공. 제안자 → 제안 대상의 현재 전체 현황이며 실제 투표와 별개다.
   * 받을 때마다 병합하지 않고 교체하며, 새 밤이 시작되면 빈 객체가 된다.
   */
  wolfProposals: Record<PlayerId, PlayerId> | null;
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
  /** WOLF_VOTE / NIGHT_ABILITY 중에만 값 존재. */
  night: PrivateNightView | null;
  myDayVote: VoteChoice | null;
  myMayorVote: PlayerId | null;
  /** MAYOR_SUCCESSION 중 지명 권한자(사망한 이전 시장)에게만 제공. */
  mayorNomination: {
    submitted: boolean;
    targetId: PlayerId | null;
  } | null;
  /** 이번 밤 마취 상태. 낮 투표·사냥꾼 사격에는 영향 없음. */
  sedated: boolean;
  /** 기본 1 × 시장 가중치. */
  voteWeight: number;
  isShooter: boolean;
  /** 경비병/묘지기 조사 결과 누적. */
  investigations: InvestigationResult[];
  /** 독립 진영 능력 처치 결과 누적. 당일 결과는 DAY 진입부터 공개하며, 바로 게임 종료 시에도 제공. */
  independentKills: IndependentKillResult[];
}
