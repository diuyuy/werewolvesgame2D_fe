import { API_BASE_URL } from '@/constants/app-constants';
import { useSessionStore } from '@/stores/session.store';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketHandshakeAuth,
} from '@/types/socket';
import { io, type Socket } from 'socket.io-client';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** 앱 전체에서 하나만 쓴다. 연결은 방 화면에 들어갈 때 useRoomSocket이 연다. */
export const socket: AppSocket = io(API_BASE_URL, {
  autoConnect: false,
  // polling → websocket 업그레이드를 건너뛰어 (재)연결을 빠르게 한다. 웹소켓이 막힌 네트워크에서만 polling으로 넘어간다.
  transports: ['websocket', 'polling'],
  tryAllTransports: true,
  // 재연결할 때마다 다시 호출되므로 항상 최신 세션 토큰을 보낸다.
  auth: (cb) => {
    const auth: SocketHandshakeAuth = {
      sessionToken: useSessionStore.getState().session?.sessionToken ?? '',
    };
    cb(auth);
  },
});
