import { DEFAULT_VOLUME, type SoundVolume } from '@/game/bridge';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface SoundStore {
  /** 전체·배경음·효과음 음량 (각각 0~1). */
  volume: SoundVolume;
  setVolume: (channel: keyof SoundVolume, value: number) => void;
}

/** 다음 게임·다음 방문에도 같은 음량으로 듣도록 localStorage에 보관한다. */
export const useSoundStore = create<SoundStore>()(
  persist(
    (set) => ({
      volume: DEFAULT_VOLUME,
      setVolume: (channel, value) =>
        set(({ volume }) => ({ volume: { ...volume, [channel]: value } })),
    }),
    {
      name: 'werewolves:sound',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ volume }) => ({ volume }),
    },
  ),
);
