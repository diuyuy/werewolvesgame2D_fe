import { GAME_EVENTS } from '@/game/bridge';
import type { PlayerId } from '@/types/types';
import type Phaser from 'phaser';
import { useEffect, useState } from 'react';

/** 그루터기를 눌러 고른 대상. 같은 그루터기를 다시 누르면 선택을 해제한다. */
export function useStumpSelection(game: Phaser.Game | null) {
  const [selectedTargetId, setSelectedTargetId] = useState<PlayerId | null>(
    null,
  );

  useEffect(() => {
    if (!game) return;

    const handleStumpClick = (playerId: PlayerId) => {
      setSelectedTargetId((prev) => (prev === playerId ? null : playerId));
    };

    game.events.on(GAME_EVENTS.stumpClick, handleStumpClick);

    return () => {
      game.events.off(GAME_EVENTS.stumpClick, handleStumpClick);
    };
  }, [game]);

  const clearSelection = () => setSelectedTargetId(null);

  return { selectedTargetId, clearSelection };
}
