import type { RoomState } from '@/types/socket';
import { create } from 'zustand';

interface RoomStore {
  /** 첫 room:state 또는 game:sync를 받기 전에는 null. */
  room: RoomState | null;
  setRoom: (room: RoomState) => void;
  reset: () => void;
}

export const useRoomStore = create<RoomStore>()((set) => ({
  room: null,
  setRoom: (room) => set({ room }),
  reset: () => set({ room: null }),
}));
