import { useChatStore } from '@/stores/chat.store';
import { useConnectionStore } from '@/stores/connection.store';
import { useGameStore } from '@/stores/game.store';
import { useRoomStore } from '@/stores/room.store';
import { useSessionStore } from '@/stores/session.store';
import { toast } from '@/stores/toast.store';
import type { SocketError } from '@/types/socket';
import type { AppSocket } from './client';
import { gameEmit } from './emitters';
import {
  KICKED_MESSAGE,
  roomClosedMessage,
  socketErrorMessage,
  toastAckError,
} from './errors';

/** 연결(재연결 포함) 직후 전체 상태를 받아 store를 덮어쓴다. 끊긴 동안 놓친 이벤트는 따로 맞추지 않는다. */
async function syncAll() {
  const res = await gameEmit.sync();
  if (!res.ok) {
    toastAckError(res);
    return;
  }

  const { room, game, me, dayChat } = res.data;
  useRoomStore.getState().setRoom(room);
  useGameStore.getState().hydrate(game, me);
  useChatStore.getState().hydrate(dayChat, me?.night?.wolfChat ?? null);
}

/**
 * 서버 → 클라이언트 이벤트를 store에 연결한다. socket.on은 이곳에서만 등록한다.
 * 페이즈 진입 시 서버가 game:private → game:state 순으로 보내므로, 현재 페이즈는 game:state만 따른다.
 * 해제 함수를 돌려준다.
 */
export function registerListeners(socket: AppSocket) {
  const connection = useConnectionStore.getState();
  const room = useRoomStore.getState();
  const game = useGameStore.getState();
  const chat = useChatStore.getState();
  const session = useSessionStore.getState();

  socket.on('connect', () => {
    connection.setStatus('connected');
    void syncAll();
  });

  // 서버가 끊은 경우(io server disconnect)가 아니면 socket.io가 알아서 다시 연결한다.
  socket.on('disconnect', () => connection.setStatus('disconnected'));

  // 인증 미들웨어가 거부하면 자동 재연결하지 않는다 (socket.active === false).
  socket.on('connect_error', (err) => {
    if (socket.active) {
      connection.setStatus('connecting');
      return;
    }
    const data = (err as Error & { data?: SocketError }).data;
    connection.setStatus('failed');
    toast.error(
      socketErrorMessage(data ?? { code: 'INTERNAL', message: err.message }),
    );
    if (data?.code === 'INVALID_SESSION') session.clearSession();
  });

  // 방이 닫히거나 강퇴되면 이유를 알리고 세션을 지운다. 세션이 없으면 방 화면이 홈으로 돌려보낸다.
  // Toast는 앱 전체에 떠 있으므로 홈으로 옮겨 간 뒤에도 보인다.
  socket.on('room:state', room.setRoom);
  socket.on('room:closed', ({ reason }) => {
    toast.info(roomClosedMessage(reason));
    session.clearSession();
  });
  // 강퇴 알림은 방 전체에 오므로 나를 내보낸 경우만 처리한다. 다른 사람의 강퇴는 이어지는 room:state로 반영된다.
  socket.on('room:kicked', ({ playerId }) => {
    if (playerId === useSessionStore.getState().session?.playerId) {
      toast.info(KICKED_MESSAGE);
      session.clearSession();
    }
  });

  socket.on('game:private', game.setMe);
  socket.on('game:state', game.setGame);
  socket.on('day:voteProgress', game.setDayVoteProgress);
  socket.on('mayor:voteProgress', game.setMayorVoteProgress);
  socket.on('game:timerShortened', game.shortenTimer);
  socket.on('shooter:aim', game.setShooterAim);

  socket.on('chat:message', chat.append);

  socket.on('server:error', (error) => toast.error(socketErrorMessage(error)));

  return () => {
    socket.removeAllListeners();
  };
}
