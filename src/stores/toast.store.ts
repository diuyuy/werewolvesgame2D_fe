import { create } from 'zustand';

/** error: 실패한 요청·연결 문제, info: 강퇴·방 닫힘 같은 상황 안내. */
export type ToastTone = 'error' | 'info';

export interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastStore {
  toasts: ToastItem[];
  show: (tone: ToastTone, message: string) => void;
  dismiss: (id: number) => void;
}

/** 화면을 가리지 않도록 한 번에 보여 주는 개수를 제한한다. 넘치면 오래된 것부터 지운다. */
const MAX_TOASTS = 3;

let nextId = 0;

export const useToastStore = create<ToastStore>()((set) => ({
  toasts: [],

  // 재연결 실패처럼 같은 알림이 연달아 오면 이미 떠 있는 것을 그대로 둔다.
  show: (tone, message) =>
    set((state) => {
      if (state.toasts.some((toast) => toast.message === message)) return {};
      const toast = { id: nextId++, tone, message };
      return { toasts: [...state.toasts, toast].slice(-MAX_TOASTS) };
    }),

  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}));

/** React 밖(소켓 리스너, 요청 콜백)에서도 부를 수 있는 단축 함수. */
export const toast = {
  error: (message: string) => useToastStore.getState().show('error', message),
  info: (message: string) => useToastStore.getState().show('info', message),
};
