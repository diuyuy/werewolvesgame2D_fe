import { roomEmit, gameEmit } from '@/socket/emitters';
import { toastAckError } from '@/socket/errors';
import { useRoomStore } from '@/stores/room.store';
import { useSessionStore } from '@/stores/session.store';
import type {
  Ack,
  LobbyPlayer,
  RoomState,
  SettingsIssue,
} from '@/types/socket';
import type { GameSettings, PlayerColor, PlayerId } from '@/types/types';
import { useMemo } from 'react';
import { settingsIssues } from '../settings';

export interface RoomActions {
  updateSettings: (settings: GameSettings) => void;
  kick: (targetId: PlayerId) => void;
  setReady: (ready: boolean) => void;
  /** 이름 입력란에 실패 사유를 보여 줄 수 있도록 응답을 돌려준다. */
  setNickname: (nickname: string) => Promise<Ack>;
  setColor: (color: PlayerColor) => void;
  start: () => void;
  returnToLobby: () => void;
  leave: () => void;
  close: () => void;
}

export interface RoomController {
  room: RoomState;
  roomCode: string;
  myId: PlayerId;
  /** 방 상태에 내가 아직 없으면(입장 직후 등) undefined. */
  me: LobbyPlayer | undefined;
  isHost: boolean;
  issues: SettingsIssue[];
  /** 접속이 끊긴 플레이어 수. 모두 접속해 있어야 시작할 수 있다. */
  waitingCount: number;
  /** 준비하지 않은 참가자 수 (방장 제외). 모두 준비해야 시작할 수 있다. */
  notReadyCount: number;
  canStart: boolean;
  actions: RoomActions;
}

const actions: RoomActions = {
  updateSettings: (settings) =>
    void roomEmit.updateSettings(settings).then(toastAckError),
  kick: (targetId) => void roomEmit.kick(targetId).then(toastAckError),
  setReady: (ready) => void roomEmit.setReady(ready).then(toastAckError),
  setNickname: (nickname) => roomEmit.setNickname(nickname),
  setColor: (color) => void roomEmit.setColor(color).then(toastAckError),
  start: () => void gameEmit.start().then(toastAckError),
  returnToLobby: () => void roomEmit.returnToLobby().then(toastAckError),
  // 나가기는 실패해도(게임 중 등) 화면을 떠나는 게 사용자의 의도이므로 세션을 지운다.
  // 세션이 없으면 방 화면이 홈으로 돌려보내고, 언마운트되며 연결도 끊긴다.
  leave: () =>
    void roomEmit.leave().then(() => useSessionStore.getState().clearSession()),
  // 방장이 나가면 방을 닫는다. 나가기와 같은 이유로 결과와 상관없이 세션을 지운다.
  close: () =>
    void roomEmit.close().then(() => useSessionStore.getState().clearSession()),
};

/** room:state와 세션으로 로비 화면 상태를 만든다. 첫 방 상태를 받기 전에는 null. */
export function useRoom(): RoomController | null {
  const room = useRoomStore((state) => state.room);
  const session = useSessionStore((state) => state.session);

  const issues = useMemo(
    () => (room ? settingsIssues(room.settings, room.players.length) : []),
    [room],
  );

  if (!room || !session) return null;

  const myId = session.playerId;
  const isHost = myId === room.hostId;
  const waitingCount = room.players.filter(
    (player) => !player.connected,
  ).length;
  const notReadyCount = room.players.filter(
    (player) => !player.isHost && !player.ready,
  ).length;

  return {
    room,
    roomCode: session.roomCode,
    myId,
    me: room.players.find((player) => player.id === myId),
    isHost,
    issues,
    waitingCount,
    notReadyCount,
    canStart:
      isHost &&
      issues.length === 0 &&
      waitingCount === 0 &&
      notReadyCount === 0,
    actions,
  };
}
