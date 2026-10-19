import { create } from 'zustand';

/** failed는 세션 거부처럼 자동 재연결하지 않는 연결 실패. */
export type ConnectionStatus =
  'idle' | 'connecting' | 'connected' | 'disconnected' | 'failed';

interface ConnectionStore {
  status: ConnectionStatus;
  setStatus: (status: ConnectionStatus) => void;
  reset: () => void;
}

/** 에러 내용은 store에 남기지 않고 바로 Toast로 보여 준다. */
export const useConnectionStore = create<ConnectionStore>()((set) => ({
  status: 'idle',
  setStatus: (status) => set({ status }),
  reset: () => set({ status: 'idle' }),
}));
