import { useChatStore } from './chat.store';
import { useConnectionStore } from './connection.store';
import { useGameStore } from './game.store';
import { useRoomStore } from './room.store';

/** 방을 벗어날 때 소켓으로 받은 상태를 모두 지운다. 세션은 따로 지운다. */
export function resetRoomStores() {
  useConnectionStore.getState().reset();
  useRoomStore.getState().reset();
  useGameStore.getState().reset();
  useChatStore.getState().reset();
}
