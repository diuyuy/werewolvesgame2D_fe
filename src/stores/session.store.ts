import type { RoomSession } from '@/apis/room.api';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface SessionStore {
  /** 방 생성·입장 응답. 소켓 handshake와 내 playerId 판별에 쓴다. */
  session: RoomSession | null;
  setSession: (session: RoomSession) => void;
  clearSession: () => void;
}

/** 새로고침해도 같은 탭에서는 다시 접속할 수 있도록 sessionStorage에 보관한다 (AUTH-2). */
export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      clearSession: () => set({ session: null }),
    }),
    {
      name: 'werewolves:session',
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
