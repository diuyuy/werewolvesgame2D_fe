import { socket } from '@/socket/client';
import { registerListeners } from '@/socket/listeners';
import { useConnectionStore } from '@/stores/connection.store';
import { resetRoomStores } from '@/stores/reset';
import { useEffect } from 'react';

/** 방 화면이 떠 있는 동안만 소켓을 연결한다. 화면을 벗어나면 연결을 끊고 받은 상태를 지운다. */
export function useRoomSocket() {
  useEffect(() => {
    const unregister = registerListeners(socket);
    useConnectionStore.getState().setStatus('connecting');
    socket.connect();

    return () => {
      unregister();
      socket.disconnect();
      resetRoomStores();
    };
  }, []);
}
