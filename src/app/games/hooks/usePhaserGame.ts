import { RENDER_SCALE, WORLD_HEIGHT, WORLD_WIDTH } from '@/game/bridge';
import { VillageScene } from '@/game/scenes/village/VillageScene';
import Phaser from 'phaser';
import { useEffect, useState, type RefObject } from 'react';

/** containerRef 안에 마을 씬을 띄운 Phaser 게임을 만들고, 언마운트하면 정리한다. */
export function usePhaserGame(containerRef: RefObject<HTMLDivElement | null>) {
  const [game, setGame] = useState<Phaser.Game | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    let instance: Phaser.Game | null = null;
    let disposed = false;

    // Phaser 텍스트는 캔버스에 한 번 그려지므로 웹폰트 로드 후 게임을 시작한다.
    document.fonts.load('22px Jua').finally(() => {
      if (disposed) return;

      instance = new Phaser.Game({
        type: Phaser.AUTO,
        parent,
        transparent: true,
        scale: {
          // 화면 비율이 월드(16:9)와 달라도 검은 여백 없이 꽉 채우고, 넘치는 쪽을 잘라낸다.
          mode: Phaser.Scale.ENVELOP,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          width: Math.round(WORLD_WIDTH * RENDER_SCALE),
          height: Math.round(WORLD_HEIGHT * RENDER_SCALE),
        },
        // 큰 원본 텍스처를 크게 축소해 그리므로 mipmap으로 외곽선 뭉개짐을 줄인다.
        // Phaser는 2의 거듭제곱 크기 텍스처에만 mipmap을 만든다.
        render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
        scene: [VillageScene],
      });
      setGame(instance);
    });

    return () => {
      disposed = true;
      instance?.destroy(true);
    };
  }, [containerRef]);

  return game;
}
