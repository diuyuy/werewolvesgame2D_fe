import type {
  ChatMessage,
  GameSettings,
  NightAction,
  Phase,
  PlayerId,
  PrivateNotice,
  PrivatePlayerState,
  PublicDayVote,
  PublicGameOver,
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
  | 'NO_ABILITY'
  | 'ABILITY_UNAVAILABLE'
  | 'TARGET_BLOCKED'
  | 'NOT_SHOOTER'
  | 'CHAT_NOT_ALLOWED'
  | 'CHAT_TOO_LONG'
  | 'INTERNAL';

export interface SocketError {
  code: ErrorCode;
  message: string;
}

export type Ack<T = void> =
  | (T extends void ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: SocketError };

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
  isHost: boolean;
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
  | 'PHASE_DURATION_INVALID';

export interface SettingsIssue {
  code: SettingsIssueCode;
  message: string;
}

// Client → Server 페이로드
export interface RoomJoinPayload {
  roomId: RoomId;
  password?: string;
}

export interface RoomSetReadyPayload {
  ready: boolean;
}

export interface RoomUpdateSettingsPayload {
  /** 부분 수정이 아닌 전체 교체. */
  settings: GameSettings;
}

export interface RoomUpdateSettingsAckData {
  issues: SettingsIssue[];
}

export interface MayorVotePayload {
  targetId: PlayerId;
}

export interface NightSubmitActionPayload {
  /** null이면 능력 미사용 선택. 확정 전까지 변경 가능. */
  action: NightAction | null;
}

export interface NightWolfVotePayload {
  targetId: PlayerId;
}

export interface DayVotePayload {
  /** 한 번 제출하면 변경 불가. */
  choice: VoteChoice;
}

export interface ShootPayload {
  /** null이면 사격 포기. */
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
  'room:updateSettings': (
    p: RoomUpdateSettingsPayload,
    ack: AckCallback<RoomUpdateSettingsAckData>,
  ) => void;
  'room:start': (ack: AckCallback) => void;
  'room:returnToLobby': (ack: AckCallback) => void;
  'game:sync': (ack: AckCallback<GameSyncPayload>) => void;
  'mayor:vote': (p: MayorVotePayload, ack: AckCallback) => void;
  /** NIGHT_ABILITY에서만 허용. */
  'night:submitAction': (p: NightSubmitActionPayload, ack: AckCallback) => void;
  /** WOLF_VOTE에서만 허용. */
  'night:wolfVote': (p: NightWolfVotePayload, ack: AckCallback) => void;
  'day:vote': (p: DayVotePayload, ack: AckCallback) => void;
  'hunter:shoot': (p: ShootPayload, ack: AckCallback) => void;
  'dictator:shoot': (p: ShootPayload, ack: AckCallback) => void;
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

export interface RoomClosedPayload {
  reason: 'EMPTY' | 'HOST_CLOSED' | 'SERVER';
}

export interface ServerErrorPayload extends SocketError {
  event?: keyof ClientToServerEvents;
}

export interface ServerToClientEvents {
  'room:state': (state: RoomState) => void;
  'room:closed': (p: RoomClosedPayload) => void;
  'game:started': (sync: GameSyncPayload) => void;
  'game:sync': (sync: GameSyncPayload) => void;
  'game:state': (state: PublicGameState) => void;
  'game:private': (state: PrivatePlayerState) => void;
  'game:notice': (notice: PrivateNotice) => void;
  'day:voteProgress': (p: DayVoteProgressPayload) => void;
  'mayor:voteProgress': (p: MayorVoteProgressPayload) => void;
  'game:timerShortened': (p: TimerShortenedPayload) => void;
  'game:over': (p: PublicGameOver) => void;
  'chat:message': (p: ChatReceivedPayload) => void;
  'server:error': (p: ServerErrorPayload) => void;
}
