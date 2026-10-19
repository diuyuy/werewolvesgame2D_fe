import { MOCK_PLAYERS, MOCK_ROOM_CODE, MOCK_ROOM_STATE } from '@/game/mock';
import type { RoomState } from '@/types/socket';
import type { GameSettings, PlayerId } from '@/types/types';
import { useMemo, useReducer } from 'react';
import { useNavigate } from 'react-router';
import { settingsIssues } from '../settings';

interface MockRoomState {
  room: RoomState;
  // TODO: 서버 연동 후 내 id는 입장 세션의 playerId를 따른다. 지금은 개발용 패널에서 고른 시점으로 본다.
  myId: PlayerId;
}

type MockRoomAction =
  | { type: 'setReady'; ready: boolean }
  | { type: 'updateSettings'; settings: GameSettings }
  | { type: 'kick'; targetId: PlayerId }
  | { type: 'start' }
  | { type: 'returnToLobby' }
  | { type: 'devViewAsHost'; asHost: boolean }
  | { type: 'devSetOthersReady'; ready: boolean }
  | { type: 'devJoin' }
  | { type: 'devLeave' };

function initialState(): MockRoomState {
  return { room: MOCK_ROOM_STATE, myId: MOCK_ROOM_STATE.hostId };
}

function withPlayers(
  state: MockRoomState,
  players: RoomState['players'],
): MockRoomState {
  return { ...state, room: { ...state.room, players } };
}

function reducer(state: MockRoomState, action: MockRoomAction): MockRoomState {
  const { room, myId } = state;

  switch (action.type) {
    // TODO: 서버 연동 후 'room:setReady'를 { ready }와 함께 보내고, 결과는 room:state를 따른다.
    case 'setReady':
      return withPlayers(
        state,
        room.players.map((player) =>
          player.id === myId ? { ...player, ready: action.ready } : player,
        ),
      );

    // TODO: 서버 연동 후 'room:updateSettings'를 { settings }와 함께 보낸다.
    // 저장은 검증을 통과한 설정만 보내지만, 이후 인원이 바뀌면 저장된 설정에도 문제가 생길 수 있다.
    case 'updateSettings':
      return { ...state, room: { ...room, settings: action.settings } };

    // TODO: 서버 연동 후 'room:kick'을 { targetId }와 함께 보낸다.
    case 'kick':
      return withPlayers(
        state,
        room.players.filter(
          (player) => player.id !== action.targetId || player.isHost,
        ),
      );

    // TODO: 서버 연동 후 'game:start'를 보내고, 화면 전환은 room:state의 status를 따른다.
    case 'start':
      return { ...state, room: { ...room, status: 'IN_GAME' } };

    // TODO: 서버 연동 후 'room:returnToLobby'를 보내고, 화면 전환은 room:state의 status를 따른다.
    // 다음 게임은 다시 준비해야 하므로 준비 상태를 지운다.
    case 'returnToLobby':
      return {
        ...state,
        room: {
          ...room,
          status: 'LOBBY',
          players: room.players.map((player) => ({ ...player, ready: false })),
        },
      };

    // 개발용 패널: 방장 ↔ 참가자 시점 전환, 준비 상태·입장·퇴장 흉내.
    case 'devViewAsHost': {
      const guest = room.players.find((player) => !player.isHost);
      const nextId = action.asHost ? room.hostId : guest?.id;
      return nextId ? { ...state, myId: nextId } : state;
    }

    case 'devSetOthersReady':
      return withPlayers(
        state,
        room.players.map((player) =>
          player.id === myId || player.isHost
            ? player
            : { ...player, ready: action.ready },
        ),
      );

    case 'devJoin': {
      if (room.players.length >= room.maxPlayers) return state;
      const joined = MOCK_PLAYERS.find(
        ({ id }) => !room.players.some((player) => player.id === id),
      );
      if (!joined) return state;
      return withPlayers(state, [
        ...room.players,
        {
          id: joined.id,
          nickname: joined.nickname,
          isHost: false,
          ready: false,
          connected: true,
        },
      ]);
    }

    case 'devLeave': {
      const leaving = room.players.findLast(
        (player) => !player.isHost && player.id !== myId,
      );
      if (!leaving) return state;
      return withPlayers(
        state,
        room.players.filter((player) => player.id !== leaving.id),
      );
    }
  }
}

/**
 * 서버 연동 전까지 쓰는 화면 확인용 로비 상태.
 * 서버 연동 후에는 같은 모양을 돌려주는 훅(room:state + 이벤트 전송)으로 바꾼다.
 */
export function useMockRoom() {
  const navigate = useNavigate();
  const [{ room, myId }, dispatch] = useReducer(reducer, null, initialState);
  const me = room.players.find((player) => player.id === myId);
  const isHost = myId === room.hostId;

  const issues = useMemo(
    () => settingsIssues(room.settings, room.players.length),
    [room.settings, room.players.length],
  );

  // 방장은 준비 대상이 아니다. 방장을 뺀 전원이 준비해야 시작할 수 있다.
  const waitingCount = room.players.filter(
    (player) => !player.isHost && !player.ready,
  ).length;
  const canStart = isHost && issues.length === 0 && waitingCount === 0;

  const actions = useMemo(
    () => ({
      setReady: (ready: boolean) => dispatch({ type: 'setReady', ready }),
      updateSettings: (settings: GameSettings) =>
        dispatch({ type: 'updateSettings', settings }),
      kick: (targetId: PlayerId) => dispatch({ type: 'kick', targetId }),
      start: () => dispatch({ type: 'start' }),
      returnToLobby: () => dispatch({ type: 'returnToLobby' }),
      // TODO: 서버 연동 후 'room:leave'를 보내고 ack를 받으면 이동한다.
      leave: () => navigate('/'),
    }),
    [navigate],
  );

  const dev = useMemo(
    () => ({
      viewAsHost: (asHost: boolean) =>
        dispatch({ type: 'devViewAsHost', asHost }),
      setOthersReady: (ready: boolean) =>
        dispatch({ type: 'devSetOthersReady', ready }),
      join: () => dispatch({ type: 'devJoin' }),
      leave: () => dispatch({ type: 'devLeave' }),
    }),
    [],
  );

  return {
    room,
    roomCode: MOCK_ROOM_CODE,
    myId,
    ready: me?.ready ?? false,
    isHost,
    issues,
    waitingCount,
    canStart,
    actions,
    dev,
  };
}

export type RoomController = ReturnType<typeof useMockRoom>;
