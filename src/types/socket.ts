import type {
  ChatMessage,
  GameSettings,
  NightAction,
  NightActionResult,
  Phase,
  PlayerColor,
  PlayerId,
  PrivatePlayerState,
  PublicDayVote,
  PublicGameState,
  RoomId,
  Timestamp,
  VoteChoice,
} from './types';

// Socket.io 인증, 응답, 에러
export interface SocketHandshakeAuth {
  sessionToken: string;
}

export type ErrorCode =
  | 'INVALID_SESSION'
  | 'NICKNAME_TAKEN'
  | 'NICKNAME_INVALID'
  | 'COLOR_TAKEN'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'ROOM_IN_GAME'
  | 'ROOM_WRONG_PASSWORD'
  | 'ALREADY_IN_ROOM'
  | 'NOT_IN_ROOM'
  | 'NOT_HOST'
  | 'NOT_LOBBY'
  | 'SETTINGS_INVALID'
  | 'NOT_ALL_READY'
  | 'NOT_IN_GAME'
  | 'WRONG_PHASE'
  | 'PHASE_ENDED'
  | 'NOT_ALIVE'
  | 'INVALID_TARGET'
  | 'RATE_LIMITED'
  | 'BAD_REQUEST'
  | 'ALREADY_VOTED'
  | 'SEDATED'
  | 'LASSOED'
  | 'NO_ABILITY'
  | 'ABILITY_UNAVAILABLE'
  | 'TARGET_BLOCKED'
  | 'NOT_SHOOTER'
  | 'NOT_NOMINATOR'
  | 'CHAT_NOT_ALLOWED'
  | 'CHAT_TOO_LONG'
  | 'INTERNAL';

/** 서버가 socket.data에 보관하는 연결 컨텍스트. */
export interface SocketData {
  playerId: PlayerId;
  nickname: string;
  /** 현재 들어가 있는 방. 없으면 null. */
  roomId: RoomId | null;
}

export interface SocketError {
  code: ErrorCode;
  message: string;
}

export type Ack<T = void> =
  | (T extends void ? { ok: true } : { ok: true; data: T })
  | {
      ok: false;
      error: SocketError;
      /** 설정 검증 실패 상세 사유. */
      issues?: SettingsIssue[];
    };

export type AckCallback<T = void> = (res: Ack<T>) => void;

export const CHAT_MAX_LENGTH = 200;

// 로비 / 방
export type RoomStatus = 'LOBBY' | 'IN_GAME';

/** REST 방 목록 응답에도 동일하게 사용. */
export interface RoomSummary {
  roomId: RoomId;
  title: string;
  maxPlayers: number;
  playerCount: number;
  isPrivate: boolean;
  status: RoomStatus;
  hostNickname: string;
}

export interface LobbyPlayer {
  id: PlayerId;
  nickname: string;
  /** 입장 시 서버가 남은 색 중 하나를 정해 주고, 로비에서 바꿀 수 있다. */
  color: PlayerColor;
  isHost: boolean;
  /** 방장은 준비 없이 시작하므로 방장의 값은 쓰지 않는다. 설정이 바뀌어도 풀리지 않는다. */
  ready: boolean;
  connected: boolean;
}

export interface RoomState {
  roomId: RoomId;
  title: string;
  maxPlayers: number;
  isPrivate: boolean;
  status: RoomStatus;
  hostId: PlayerId;
  players: LobbyPlayer[];
  settings: GameSettings;
}

export type SettingsIssueCode =
  | 'TEAM_COUNT_MISMATCH'
  | 'ROLE_TEAM_CONSTRAINT'
  | 'ROLE_COUNT_EXCEEDS_TEAM'
  | 'INDEPENDENT_LIMIT'
  | 'ROLE_MAX_EXCEEDED'
  | 'WEREWOLF_MIN'
  | 'PHASE_DURATION_INVALID'
  | 'MAX_PLAYERS_INVALID';

export interface SettingsIssue {
  code: SettingsIssueCode;
  message: string;
}

// Client → Server 페이로드
export interface RoomJoinPayload {
  roomId: RoomId;
  password?: string;
}

export interface RoomKickPayload {
  targetId: PlayerId;
}

export interface RoomSetReadyPayload {
  ready: boolean;
}

export interface RoomSetNicknamePayload {
  nickname: string;
}

export interface RoomSetColorPayload {
  color: PlayerColor;
}

export interface RoomUpdateSettingsPayload {
  /** 전체 교체. 서버가 검증 후 반영하고 전원에게 room:state 브로드캐스트. */
  settings: GameSettings;
}

/** 설정 변경 성공 시 issues는 빈 배열. 실패 시 Ack.issues에 상세 사유를 제공. */
export interface RoomUpdateSettingsAckData {
  issues: SettingsIssue[];
}

export interface MayorVotePayload {
  targetId: PlayerId;
}

export interface MayorNominatePayload {
  /** 생존자만 가능. 첫 유효 제출 이후 변경 불가. */
  targetId: PlayerId;
}

export interface NightSubmitActionPayload {
  /** null이면 능력 미사용 선택. 첫 성공 제출로 확정되며 변경 불가. */
  action: NightAction | null;
}

/**
 * 조사의 즉시 결과. 처치 등 다른 능력이나 미사용 선택은 data 없이 성공 응답.
 * 하얀 늑대·마법사·암살자의 처치 결과는 DAY 진입 후 game:private의 independentKills로 제공한다.
 * 탐정의 대상 선택도 data 없이 성공하며, 탐정 신원과 용의자는 DAY_ANNOUNCE부터 game:state의 detectiveReveals로 모두에게 공개한다.
 */
export type NightSubmitActionAckData = NightActionResult;

export interface NightWolfVotePayload {
  targetId: PlayerId;
}

export interface NightWolfProposePayload {
  /** 제안자별 최신 대상 1명만 유지한다. 취소는 없고 대상 변경만 가능. */
  targetId: PlayerId;
}

export interface DayVotePayload {
  /** 한 번 제출하면 변경 불가. */
  choice: VoteChoice;
}

export interface ShootPayload {
  /** 사냥꾼·독재자 모두 null 제출 불가. 시간 초과 미제출은 사격 없이 종료. 독재자는 자기 사격 불가. */
  targetId: PlayerId | null;
}

export interface AimPayload {
  /** 사격자가 지금 겨누는 대상. 선택을 해제하면 null. 실제 사격은 hunter:shoot / dictator:shoot로 한다. */
  targetId: PlayerId | null;
}

/** DEAD는 원본 명세상 사망자 채팅 확정 시 활성화 (확인 필요). */
export type ChatChannel = 'DAY' | 'WOLF' | 'DEAD';

export interface ChatSendPayload {
  channel: ChatChannel;
  text: string;
}

export interface ClientToServerEvents {
  'room:leave': (ack: AckCallback) => void;
  /** 방장이 방을 닫는다. */
  'room:close': (ack: AckCallback) => void;
  /** 방장이 지정한 플레이어를 강퇴한다. */
  'room:kick': (p: RoomKickPayload, ack: AckCallback) => void;
  /** 방장이 아닌 플레이어만, 로비에서만 허용. */
  'room:setReady': (p: RoomSetReadyPayload, ack: AckCallback) => void;
  /** 로비에서만 허용. 준비한 상태에서도 바꿀 수 있다. 방 안에서 겹치면 NICKNAME_TAKEN. */
  'room:setNickname': (p: RoomSetNicknamePayload, ack: AckCallback) => void;
  /** 로비에서만 허용. 준비한 상태에서도 바꿀 수 있다. 다른 플레이어가 쓰는 색이면 COLOR_TAKEN. */
  'room:setColor': (p: RoomSetColorPayload, ack: AckCallback) => void;
  'room:updateSettings': (
    p: RoomUpdateSettingsPayload,
    ack: AckCallback<RoomUpdateSettingsAckData>,
  ) => void;
  'room:returnToLobby': (ack: AckCallback) => void;
  'game:start': (ack: AckCallback) => void;
  /** 재접속/새로고침 시 전체 상태 재요청. */
  'game:sync': (ack: AckCallback<GameSyncPayload>) => void;
  'mayor:vote': (p: MayorVotePayload, ack: AckCallback) => void;
  /** MAYOR_SUCCESSION에서 사망한 이전 시장만 허용. */
  'mayor:nominate': (p: MayorNominatePayload, ack: AckCallback) => void;
  /** NIGHT_ABILITY에서만 허용. */
  'night:submitAction': (
    p: NightSubmitActionPayload,
    ack: AckCallback<NightSubmitActionAckData | undefined>,
  ) => void;
  /** WOLF_VOTE에서만 허용. */
  'night:wolfVote': (p: NightWolfVotePayload, ack: AckCallback) => void;
  /** WOLF_VOTE에서 마취되지 않은 생존 늑대 진영만 허용. 실제 투표로 처리되지 않는다. */
  'night:wolfPropose': (p: NightWolfProposePayload, ack: AckCallback) => void;
  'day:vote': (p: DayVotePayload, ack: AckCallback) => void;
  'hunter:shoot': (p: ShootPayload, ack: AckCallback) => void;
  'dictator:shoot': (p: ShootPayload, ack: AckCallback) => void;
  /** HUNTER에서 사격자만 허용. 서버가 검증 후 방 전체에 shooter:aim을 브로드캐스트한다. */
  'hunter:aim': (p: AimPayload, ack: AckCallback) => void;
  /** DICTATOR에서 사격자만 허용. 서버가 검증 후 방 전체에 shooter:aim을 브로드캐스트한다. */
  'dictator:aim': (p: AimPayload, ack: AckCallback) => void;
  'chat:send': (p: ChatSendPayload, ack: AckCallback) => void;
}

// Server → Client 페이로드
export interface GameSyncPayload {
  room: RoomState;
  /** 게임 시작 전이면 null. */
  game: PublicGameState | null;
  /** 게임 시작 전이면 null. */
  me: PrivatePlayerState | null;
  /** 최근 낮 채팅. 늑대 채팅은 me.night.wolfChat 참고. */
  dayChat: ChatMessage[];
}

export interface ChatReceivedPayload {
  channel: ChatChannel;
  message: ChatMessage;
}

/** 실시간 득표·완료 현황. 개별 투표 대상은 포함하지 않는다. */
export type DayVoteProgressPayload = PublicDayVote;

export interface MayorVoteProgressPayload {
  votedIds: PlayerId[];
  /** 시장 선거의 투표 현황 (낮 제거 투표와 별개). */
  votes: Record<PlayerId, PlayerId>;
}

export interface TimerShortenedPayload {
  phase: Phase;
  phaseEndsAt: Timestamp;
  serverNow: Timestamp;
}

/** 사격 페이즈에 사격자가 겨누는 대상. 새로고침 시에는 복구하지 않는다. */
export interface ShooterAimPayload {
  /** 늦게 도착한 이벤트를 걸러 내기 위한 페이즈. HUNTER / DICTATOR. */
  phase: Phase;
  shooterId: PlayerId;
  targetId: PlayerId | null;
}

/** 기존 입장자에게 전달하는 새 플레이어 정보. 전체 방 상태는 포함하지 않는다. */
export type RoomJoinedPayload = LobbyPlayer;

/** 강퇴 대상과 기존 입장자가 해당 플레이어를 식별하기 위한 정보. */
export interface RoomKickedPayload {
  playerId: PlayerId;
}

export interface RoomClosedPayload {
  reason: 'EMPTY' | 'HOST_CLOSED' | 'SERVER';
}

export interface ServerErrorPayload extends SocketError {
  event?: keyof ClientToServerEvents;
}

export interface ServerToClientEvents {
  'room:state': (state: RoomState) => void;
  'room:closed': (p: RoomClosedPayload) => void;
  'room:kicked': (p: RoomKickedPayload) => void;
  /**
   * 공개 상태 전체 갱신 (방 전체 브로드캐스트). 페이즈 진입 및 동기화 시 전송.
   * 페이즈 진입 시에는 game:private가 먼저 온다.
   */
  'game:state': (state: PublicGameState) => void;
  /** 개인 상태 갱신 (해당 소켓에만). 페이즈 진입·동기화 시, 또는 개인 상태가 바뀔 때 전송. */
  'game:private': (state: PrivatePlayerState) => void;
  'day:voteProgress': (p: DayVoteProgressPayload) => void;
  'mayor:voteProgress': (p: MayorVoteProgressPayload) => void;
  'game:timerShortened': (p: TimerShortenedPayload) => void;
  /** 사격 페이즈에 사격자가 겨누는 대상이 바뀔 때마다 방 전체에 보낸다. 사격자 본인 포함. */
  'shooter:aim': (p: ShooterAimPayload) => void;
  'chat:message': (p: ChatReceivedPayload) => void;
  'server:error': (p: ServerErrorPayload) => void;
}
