import type {
  Ack,
  ChatSendPayload,
  GameSyncPayload,
  NightSubmitActionAckData,
  RoomUpdateSettingsAckData,
} from '@/types/socket';
import type {
  GameSettings,
  NightAction,
  PlayerColor,
  PlayerId,
  VoteChoice,
} from '@/types/types';
import { socket } from './client';

const ACK_TIMEOUT_MS = 5_000;

/** 응답이 없거나 연결이 끊겨 ack를 못 받으면 실패 응답으로 바꿔, 호출하는 쪽은 Ack만 다루게 한다. */
async function withAck<T>(request: Promise<Ack<T>>): Promise<Ack<T>> {
  try {
    return await request;
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: '마을과 연락이 닿지 않아요. 잠시 후 다시 시도해 주세요',
      },
    };
  }
}

const emit = () => socket.timeout(ACK_TIMEOUT_MS);

export const roomEmit = {
  leave: () => withAck<void>(emit().emitWithAck('room:leave')),
  close: () => withAck<void>(emit().emitWithAck('room:close')),
  kick: (targetId: PlayerId) =>
    withAck<void>(emit().emitWithAck('room:kick', { targetId })),
  setReady: (ready: boolean) =>
    withAck<void>(emit().emitWithAck('room:setReady', { ready })),
  setNickname: (nickname: string) =>
    withAck<void>(emit().emitWithAck('room:setNickname', { nickname })),
  setColor: (color: PlayerColor) =>
    withAck<void>(emit().emitWithAck('room:setColor', { color })),
  updateSettings: (settings: GameSettings) =>
    withAck<RoomUpdateSettingsAckData>(
      emit().emitWithAck('room:updateSettings', { settings }),
    ),
  returnToLobby: () => withAck<void>(emit().emitWithAck('room:returnToLobby')),
};

export const gameEmit = {
  start: () => withAck<void>(emit().emitWithAck('game:start')),
  sync: () => withAck<GameSyncPayload>(emit().emitWithAck('game:sync')),
  mayorVote: (targetId: PlayerId) =>
    withAck<void>(emit().emitWithAck('mayor:vote', { targetId })),
  mayorNominate: (targetId: PlayerId) =>
    withAck<void>(emit().emitWithAck('mayor:nominate', { targetId })),
  submitNightAction: (action: NightAction) =>
    withAck<NightSubmitActionAckData | undefined>(
      emit().emitWithAck('night:submitAction', { action }),
    ),
  wolfVote: (targetId: PlayerId) =>
    withAck<void>(emit().emitWithAck('night:wolfVote', { targetId })),
  wolfPropose: (targetId: PlayerId) =>
    withAck<void>(emit().emitWithAck('night:wolfPropose', { targetId })),
  dayVote: (choice: VoteChoice) =>
    withAck<void>(emit().emitWithAck('day:vote', { choice })),
  hunterShoot: (targetId: PlayerId) =>
    withAck<void>(emit().emitWithAck('hunter:shoot', { targetId })),
  dictatorShoot: (targetId: PlayerId) =>
    withAck<void>(emit().emitWithAck('dictator:shoot', { targetId })),
  hunterAim: (targetId: PlayerId | null) =>
    withAck<void>(emit().emitWithAck('hunter:aim', { targetId })),
  dictatorAim: (targetId: PlayerId | null) =>
    withAck<void>(emit().emitWithAck('dictator:aim', { targetId })),
};

export const chatEmit = {
  send: (payload: ChatSendPayload) =>
    withAck<void>(emit().emitWithAck('chat:send', payload)),
};
