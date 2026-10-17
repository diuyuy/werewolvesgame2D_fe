import { MOCK_PLAYERS, MOCK_VOTE_TALLY } from '@/game/mock';
import {
  REGISTRY_KEYS,
  VillageScene,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '@/game/scenes/VillageScene';
import Phaser from 'phaser';
import { useEffect, useRef } from 'react';

export default function GameScreen() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    let game: Phaser.Game | null = null;
    let disposed = false;

    // Phaser 텍스트는 캔버스에 한 번 그려지므로 웹폰트 로드 후 게임을 시작한다.
    document.fonts.load('22px Jua').finally(() => {
      if (disposed) return;

      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent,
        transparent: true,
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          width: WORLD_WIDTH,
          height: WORLD_HEIGHT,
        },
        scene: [VillageScene],
      });
      game.registry.set(REGISTRY_KEYS.players, MOCK_PLAYERS);
      game.registry.set(REGISTRY_KEYS.voteTally, MOCK_VOTE_TALLY);
    });

    return () => {
      disposed = true;
      game?.destroy(true);
    };
  }, []);

  return (
    <main className="h-dvh w-full overflow-hidden bg-ink">
      <div ref={containerRef} className="size-full" />
    </main>
  );
}
