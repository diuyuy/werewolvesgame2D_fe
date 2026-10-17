import { Button } from '@/components/Button';
import { MOCK_PLAYERS, MOCK_VOTE_TALLY } from '@/game/mock';
import {
  GAME_EVENTS,
  REGISTRY_KEYS,
  RENDER_SCALE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '@/game/bridge';
import { VillageScene } from '@/game/scenes/village/VillageScene';
import type { Phase, PlayerId, VoteChoice, VoteTally } from '@/types/types';
import { Moon, SkipForward, Sun, Vote } from 'lucide-react';
import Phaser from 'phaser';
import { useEffect, useMemo, useRef, useState } from 'react';

/** 서버 연동 전까지 내 투표 가중치는 1표로 가정한다. */
const MY_VOTE_WEIGHT = 1;

/** 서버 집계(base)에 내 투표를 더한 득표 현황. */
function applyMyVote(base: VoteTally, vote: VoteChoice | null): VoteTally {
  if (vote === null) return base;
  if (vote === 'SKIP') return { ...base, skip: base.skip + MY_VOTE_WEIGHT };

  return {
    ...base,
    byTarget: {
      ...base.byTarget,
      [vote]: (base.byTarget[vote] ?? 0) + MY_VOTE_WEIGHT,
    },
  };
}

export default function GameScreen() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Phaser.Game | null>(null);
  const [phase, setPhase] = useState<Phase>('DAY');
  const [selectedTargetId, setSelectedTargetId] = useState<PlayerId | null>(
    null,
  );
  const [myVote, setMyVote] = useState<VoteChoice | null>(null);

  const voteTally = useMemo(
    () => applyMyVote(MOCK_VOTE_TALLY, myVote),
    [myVote],
  );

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
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          width: Math.round(WORLD_WIDTH * RENDER_SCALE),
          height: Math.round(WORLD_HEIGHT * RENDER_SCALE),
        },
        // 큰 원본 텍스처를 크게 축소해 그리므로 mipmap으로 외곽선 뭉개짐을 줄인다.
        // Phaser는 2의 거듭제곱 크기 텍스처에만 mipmap을 만든다.
        render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
        scene: [VillageScene],
      });
      instance.registry.set(REGISTRY_KEYS.players, MOCK_PLAYERS);
      setGame(instance);
    });

    return () => {
      disposed = true;
      instance?.destroy(true);
    };
  }, []);

  // 같은 그루터기를 다시 누르면 선택 해제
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

  useEffect(() => {
    if (!game) return;

    game.registry.set(REGISTRY_KEYS.voteTally, voteTally);
    game.registry.set(REGISTRY_KEYS.selectedTargetId, selectedTargetId);
    game.registry.set(REGISTRY_KEYS.myVote, myVote);
  }, [game, voteTally, selectedTargetId, myVote]);

  useEffect(() => {
    if (!game) return;

    game.registry.set(REGISTRY_KEYS.phase, phase);
  }, [game, phase]);

  const isNight = phase === 'NIGHT';

  const submitVote = (vote: VoteChoice) => {
    setMyVote(vote);
    setSelectedTargetId(null);
  };

  // TODO: 서버 연동 후 페이즈는 서버 상태를 따른다. 지금은 화면 확인용 mock 전환.
  const togglePhase = () => {
    setPhase((prev) => (prev === 'NIGHT' ? 'DAY' : 'NIGHT'));
    setSelectedTargetId(null);
  };

  return (
    <main
      className="relative h-dvh w-full overflow-hidden bg-ink"
      data-time={isNight ? 'night' : 'day'}
    >
      <div ref={containerRef} className="size-full" />

      <Button
        variant="secondary"
        size="sm"
        className="absolute top-4 left-4 sm:top-6 sm:left-6"
        onClick={togglePhase}
      >
        {isNight ? (
          <Sun className="size-4" aria-hidden />
        ) : (
          <Moon className="size-4" aria-hidden />
        )}
        {isNight ? '낮으로' : '밤으로'}
      </Button>

      {/* 낮 투표는 DAY 페이즈에만 가능 */}
      <div
        className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-3 sm:bottom-6 sm:gap-4"
        hidden={isNight}
      >
        <Button
          variant="light"
          className="relative w-32 sm:w-40"
          aria-pressed={myVote === 'SKIP'}
          onClick={() => submitVote('SKIP')}
        >
          <SkipForward className="size-5" aria-hidden />
          건너뛰기
          <span
            className="absolute -top-3 -right-3 inline-flex min-w-7 items-center justify-center rounded-full border-2 border-line bg-blood px-1.5 font-display text-caption text-parchment shadow-chunky-sm"
            aria-label={`건너뛰기 ${voteTally.skip}표`}
          >
            {voteTally.skip}
          </span>
        </Button>
        <Button
          variant="primary"
          className="w-32 sm:w-40"
          disabled={selectedTargetId === null}
          onClick={() => selectedTargetId && submitVote(selectedTargetId)}
        >
          <Vote className="size-5" aria-hidden />
          투표하기
        </Button>
      </div>
    </main>
  );
}
