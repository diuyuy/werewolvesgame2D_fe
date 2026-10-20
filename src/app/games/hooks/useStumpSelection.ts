import { GAME_EVENTS } from '@/game/bridge';
import type { Phase, PlayerId } from '@/types/types';
import type Phaser from 'phaser';
import { useEffect, useState } from 'react';

/**
 * 그루터기를 눌러 고른 대상. 같은 그루터기를 다시 누르면 선택을 해제한다.
 * 고를 수 있는 대상(targetIds)이 정해져 있는데 고른 대상이 빠지면(대상 사망·제출 완료 등) 선택을 해제한다.
 * 페이즈가 바뀌어도 선택을 해제한다.
 */
export function useStumpSelection(
  game: Phaser.Game | null,
  targetIds: PlayerId[] | null,
  phase: Phase | null,
) {
  const [selectedTargetId, setSelectedTargetId] = useState<PlayerId | null>(
    null,
  );
  const [selectedPhase, setSelectedPhase] = useState(phase);

  // 흐린 좌석에 선택 불빛이 남거나 제출 버튼이 켜지지 않도록 렌더 중에 바로 해제한다.
  if (selectedPhase !== phase) {
    setSelectedPhase(phase);
    setSelectedTargetId(null);
  } else if (
    selectedTargetId !== null &&
    targetIds &&
    !targetIds.includes(selectedTargetId)
  ) {
    setSelectedTargetId(null);
  }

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
