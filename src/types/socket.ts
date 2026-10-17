import type {
  AccusationNotice,
  ChatMessage,
  GameSettings,
  NightAction,
  Phase,
  PlayerId,
  PrivateNotice,
  PrivatePlayerState,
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
  | 'ACCUSE_NOT_ALLOWED'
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
  action: NightAction;
}

export interface NightWolfVotePayload {
  targetId: PlayerId;
}

export interface NightAccusePayload {
  /** 자기 자신 불가. null이면 지목 취소. */
  targetId: PlayerId | null;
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
  'room:setReady': (p: RoomSetReadyPayload, ack: AckCallback) => void;
  'room:updateSettings': (
    p: RoomUpdateSettingsPayload,
    ack: AckCallback<RoomUpdateSettingsAckData>,
  ) => void;
  'room:start': (ack: AckCallback) => void;
  'game:sync': (ack: AckCallback<GameSyncPayload>) => void;
  'mayor:vote': (p: MayorVotePayload, ack: AckCallback) => void;
  'night:submitAction': (p: NightSubmitActionPayload, ack: AckCallback) => void;
  'night:wolfVote': (p: NightWolfVotePayload, ack: AckCallback) => void;
  'night:accuse': (p: NightAccusePayload, ack: AckCallback) => void;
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

export interface DayVoteProgressPayload {
  votedIds: PlayerId[];
  /** 안개면 null. */
  votes: Record<PlayerId, VoteChoice> | null;
}

export interface MayorVoteProgressPayload {
  votedIds: PlayerId[];
  /** 안개면 null. */
  votes: Record<PlayerId, VoteChoice> | null;
}

export interface TimerShortenedPayload {
  phase: Phase;
  phaseEndsAt: Timestamp;
  serverNow: Timestamp;
}

export interface AccusationNoticePayload {
  day: number;
  notice: AccusationNotice | null;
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
