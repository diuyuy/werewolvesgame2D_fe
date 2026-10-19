import type { ChatChannel, ChatReceivedPayload } from '@/types/socket';
import type { ChatMessage } from '@/types/types';
import { create } from 'zustand';

type ChatMessages = Record<ChatChannel, ChatMessage[]>;

interface ChatStore {
  messages: ChatMessages;
  /** 동기화 시 받은 지난 대화로 채널을 통째로 바꾼다. */
  hydrate: (dayChat: ChatMessage[], wolfChat: ChatMessage[] | null) => void;
  append: (payload: ChatReceivedPayload) => void;
  reset: () => void;
}

const EMPTY: ChatMessages = { DAY: [], WOLF: [], DEAD: [] };

export const useChatStore = create<ChatStore>()((set) => ({
  messages: EMPTY,

  hydrate: (dayChat, wolfChat) =>
    set({ messages: { ...EMPTY, DAY: dayChat, WOLF: wolfChat ?? [] } }),

  // 재연결 직후 동기화와 수신이 겹칠 수 있어 같은 id는 한 번만 넣는다.
  append: ({ channel, message }) =>
    set((state) => {
      const list = state.messages[channel];
      if (list.some(({ id }) => id === message.id)) return {};
      return { messages: { ...state.messages, [channel]: [...list, message] } };
    }),

  reset: () => set({ messages: EMPTY }),
}));
