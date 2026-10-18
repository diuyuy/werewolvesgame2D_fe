import { Button } from '@/components/Button';
import {
  GAME_EVENTS,
  REGISTRY_KEYS,
  RENDER_SCALE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '@/game/bridge';
import {
  applyDeaths,
  MOCK_NIGHT_DEATHS,
  MOCK_NIGHT_RESULT,
  MOCK_PHASE_SECONDS,
  MOCK_PLAYERS,
  MOCK_SHOOTER_IDS,
  MOCK_VOTE_TALLY,
} from '@/game/mock';
import { VillageScene } from '@/game/scenes/village/VillageScene';
import type { Phase, PlayerId, VoteChoice, VoteTally } from '@/types/types';
import {
  Crosshair,
  Crown,
  Moon,
  SkipForward,
  Sun,
  Sunrise,
  Vote,
} from 'lucide-react';
import Phaser from 'phaser';
import { useEffect, useMemo, useRef, useState } from 'react';

/** 화면 확인용 mock 페이즈 순서: 낮 → 밤 → 밤 결과 → 사냥꾼 → 독재자 → 낮. */
const NEXT_PHASE: Partial<Record<Phase, Phase>> = {
  DAY: 'NIGHT',
  NIGHT: 'NIGHT_RESULT',
  NIGHT_RESULT: 'HUNTER',
  HUNTER: 'DICTATOR',
  DICTATOR: 'DAY',
};

const PHASE_BUTTON: Partial<
  Record<Phase, { label: string; Icon: typeof Moon }>
> = {
  DAY: { label: '밤으로', Icon: Moon },
  NIGHT: { label: '아침으로', Icon: Sunrise },
  NIGHT_RESULT: { label: '사냥꾼으로', Icon: Crosshair },
  HUNTER: { label: '독재자로', Icon: Crown },
  DICTATOR: { label: '낮으로', Icon: Sun },
};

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

  // TODO: 서버 연동 후 플레이어·사망자는 서버 상태를 따른다. 지금은 밤 결과에만 mock 사망자를 반영한다.
  useEffect(() => {
    if (!game) return;

    const nightResult = phase === 'NIGHT_RESULT';
    // 사냥꾼·독재자 페이즈는 밤 결과 뒤에 온다.
    const afterNight =
      nightResult || phase === 'HUNTER' || phase === 'DICTATOR';
    game.registry.set(
      REGISTRY_KEYS.players,
      afterNight ? applyDeaths(MOCK_PLAYERS, MOCK_NIGHT_DEATHS) : MOCK_PLAYERS,
    );
    game.registry.set(
      REGISTRY_KEYS.lastNightResult,
      nightResult ? MOCK_NIGHT_RESULT : null,
    );
    game.registry.set(REGISTRY_KEYS.phase, phase);
  }, [game, phase]);

  // TODO: 서버 연동 후 phaseEndsAt을 serverNow와의 차이만큼 보정해 넣는다. 지금은 페이즈가 바뀔 때 mock 시간으로 시작한다.
  useEffect(() => {
    if (!game) return;

    const seconds = MOCK_PHASE_SECONDS[phase];
    game.registry.set(
      REGISTRY_KEYS.phaseEndsAt,
      seconds ? Date.now() + seconds * 1000 : null,
    );
  }, [game, phase]);

  // TODO: 서버 연동 후 사격자는 game.shooterId를 따른다.
  const shooterId = MOCK_SHOOTER_IDS[phase] ?? null;

  useEffect(() => {
    if (!game) return;

    game.registry.set(REGISTRY_KEYS.shooterId, shooterId);
  }, [game, shooterId]);

  const isNight = phase === 'NIGHT';
  // TODO: 서버 연동 후 me.playerId === game.shooterId로 판단한다. 지금은 사격자 시점으로 본다.
  const isShooter = shooterId !== null;
  const phaseButton = PHASE_BUTTON[phase];

  const submitVote = (vote: VoteChoice) => {
    setMyVote(vote);
    setSelectedTargetId(null);
  };

  // TODO: 서버 연동 후 페이즈는 서버 상태를 따른다. 지금은 화면 확인용 mock 전환.
  const nextPhase = () => {
    setPhase((prev) => NEXT_PHASE[prev] ?? 'DAY');
    setSelectedTargetId(null);
  };

  // TODO: 서버 연동 후 페이즈에 따라 'hunter:shoot' / 'dictator:shoot'을
  // { targetId }와 함께 보내고, 페이즈 전환은 서버 상태를 따른다. 지금은 사격하면 바로 다음 페이즈로 넘어간다.
  const shoot = () => {
    if (!selectedTargetId) return;
    nextPhase();
  };

  return (
    <main
      className="relative h-dvh w-full overflow-hidden bg-ink"
      data-time={isNight ? 'night' : 'day'}
    >
      <div ref={containerRef} className="size-full" />

      {phaseButton && (
        <Button
          variant="secondary"
          size="sm"
          className="absolute top-4 left-4 sm:top-6 sm:left-6"
          onClick={nextPhase}
        >
          <phaseButton.Icon className="size-4" aria-hidden />
          {phaseButton.label}
        </Button>
      )}

      {/* 낮 투표는 DAY 페이즈에만 가능. 높이가 낮으면 우측 하단에 세로로 두고 투표하기를 위에 둔다. */}
      <div
        className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-3 roomy:bottom-6 roomy:gap-4 short:right-4 short:left-auto short:translate-x-0 short:flex-col-reverse"
        hidden={phase !== 'DAY'}
      >
        {/* 작은 화면에서는 sm 크기로 시작해 너비·높이가 모두 넉넉하면(roomy) md 크기로 키운다. */}
        <Button
          variant="light"
          size="sm"
          className="relative w-28 roomy:min-h-11 roomy:w-40 roomy:px-5 roomy:text-lead"
          aria-pressed={myVote === 'SKIP'}
          onClick={() => submitVote('SKIP')}
        >
          <SkipForward className="size-4 roomy:size-5" aria-hidden />
          건너뛰기
          <span
            className="absolute -top-2.5 -right-2.5 inline-flex min-w-6 items-center justify-center rounded-full border-2 border-line bg-blood px-1 font-display text-caption text-parchment shadow-chunky-sm roomy:-top-3 roomy:-right-3 roomy:min-w-7 roomy:px-1.5"
            aria-label={`건너뛰기 ${voteTally.skip}표`}
          >
            {voteTally.skip}
          </span>
        </Button>
        <Button
          variant="primary"
          size="sm"
          className="w-28 roomy:min-h-11 roomy:w-40 roomy:px-5 roomy:text-lead"
          disabled={selectedTargetId === null}
          onClick={() => selectedTargetId && submitVote(selectedTargetId)}
        >
          <Vote className="size-4 roomy:size-5" aria-hidden />
          투표하기
        </Button>
      </div>

      {/* 사냥꾼·독재자 페이즈에 사격자 본인에게만 보인다. 위치·크기는 투표 버튼과 같다. */}
      <div
        className="absolute bottom-4 left-1/2 -translate-x-1/2 roomy:bottom-6 short:right-4 short:left-auto short:translate-x-0"
        hidden={!isShooter}
      >
        <Button
          variant="primary"
          size="sm"
          className="w-28 roomy:min-h-11 roomy:w-40 roomy:px-5 roomy:text-lead"
          disabled={selectedTargetId === null}
          onClick={shoot}
        >
          <Crosshair className="size-4 roomy:size-5" aria-hidden />
          사격하기
        </Button>
      </div>
    </main>
  );
}
