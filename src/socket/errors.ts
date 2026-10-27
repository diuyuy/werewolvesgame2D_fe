import { toast } from '@/stores/toast.store';
import {
  CHAT_MAX_LENGTH,
  type ErrorCode,
  type RoomClosedPayload,
  type SocketError,
} from '@/types/socket';

/** 서버 에러 메시지는 개발용 영어 문장이라, 사용자에게는 코드별 안내 문구를 보여 준다. */
const ERROR_MESSAGES: Record<ErrorCode, string> = {
  INVALID_SESSION: '입장 정보가 만료됐어요. 마을에 다시 들어와 주세요',
  NICKNAME_TAKEN: '이미 마을에 있는 이름이에요',
  NICKNAME_INVALID: '쓸 수 없는 이름이에요',
  COLOR_TAKEN: '다른 사람이 이미 고른 색이에요',
  ROOM_NOT_FOUND: '마을을 찾을 수 없어요',
  ROOM_FULL: '마을이 가득 찼어요',
  ROOM_IN_GAME: '이미 게임이 진행 중인 마을이에요',
  ROOM_WRONG_PASSWORD: '비밀번호가 맞지 않아요',
  ALREADY_IN_ROOM: '이미 다른 마을에 들어가 있어요',
  NOT_IN_ROOM: '마을에 들어가 있지 않아요',
  NOT_HOST: '방장만 할 수 있어요',
  NOT_LOBBY: '게임 중에는 할 수 없어요',
  SETTINGS_INVALID: '게임 설정을 다시 확인해 주세요',
  NOT_ALL_READY: '모두 접속해서 준비해야 시작할 수 있어요',
  NOT_IN_GAME: '게임이 진행 중이 아니에요',
  WRONG_PHASE: '지금은 할 수 없는 행동이에요',
  PHASE_ENDED: '이미 끝난 단계예요',
  NOT_ALIVE: '살아 있는 사람만 할 수 있어요',
  INVALID_TARGET: '고를 수 없는 대상이에요',
  RATE_LIMITED: '너무 빨라요. 잠시 후 다시 시도해 주세요',
  BAD_REQUEST: '잘못된 요청이에요',
  ALREADY_VOTED: '이미 투표했어요',
  SEDATED: '마취되어 오늘 밤은 능력을 쓸 수 없어요',
  LASSOED: '올가미에 묶여 오늘은 투표할 수 없어요',
  NO_ABILITY: '쓸 수 있는 능력이 없어요',
  ABILITY_UNAVAILABLE: '지금은 능력을 쓸 수 없어요',
  TARGET_BLOCKED: '이번에는 이 대상을 고를 수 없어요',
  NOT_SHOOTER: '사격할 수 있는 사람이 아니에요',
  NOT_NOMINATOR: '시장을 지명할 수 있는 사람이 아니에요',
  CHAT_NOT_ALLOWED: '지금은 채팅할 수 없어요',
  CHAT_TOO_LONG: `채팅은 ${CHAT_MAX_LENGTH}자까지 쓸 수 있어요`,
  INTERNAL: '마을과 연락이 닿지 않아요. 잠시 후 다시 시도해 주세요',
};

const ROOM_CLOSED_MESSAGES: Record<RoomClosedPayload['reason'], string> = {
  EMPTY: '마을에 아무도 남지 않아 문을 닫았어요',
  HOST_CLOSED: '방장이 마을을 닫았어요',
  SERVER: '서버 사정으로 마을이 닫혔어요',
};

export const KICKED_MESSAGE = '방장이 마을에서 내보냈어요';

export function socketErrorMessage(error: SocketError) {
  return ERROR_MESSAGES[error.code] ?? error.message;
}

export function roomClosedMessage(reason: RoomClosedPayload['reason']) {
  return ROOM_CLOSED_MESSAGES[reason];
}

type AckResult = { ok: true } | { ok: false; error: SocketError };

/** 실패한 요청을 Toast로 알린다. 성공 결과는 이어지는 상태 이벤트로 반영되므로 따로 처리하지 않는다. */
export function toastAckError(res: AckResult) {
  if (!res.ok) toast.error(socketErrorMessage(res.error));
}
