import { GAME_EVENTS } from '@/game/bridge';
import type { NightAction, VoteChoice } from '@/types/types';
import { useEffect, useMemo, useRef, useState } from 'react';
import { highlightedVote } from './derive';
import { abilityOptions, abilityTargetIds } from './nightAbility';
import { NightAbilityControls } from './controls/NightAbilityControls';
import { ReturnToLobbyDialog } from './controls/ReturnToLobbyDialog';
import { ShootControl } from './controls/ShootControl';
import type { GameController } from './hooks/useGame';
import { usePhaserGame } from './hooks/usePhaserGame';
import { useStumpSelection } from './hooks/useStumpSelection';
import { useVillageRegistry } from './hooks/useVillageRegistry';
import { VoteControls } from './controls/VoteControls';

interface GameScreenProps {
  game: GameController;
  /** 방장이면 타이머 옆에 "로비로" 버튼을 보여 준다. */
  isHost: boolean;
  onReturnToLobby: () => void;
}

export default function GameScreen({
  game: state,
  isHost,
  onReturnToLobby,
}: GameScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const game = usePhaserGame(containerRef);
  const {
    phase,
    players,
    voteTally,
    myVote,
    myWolfVote,
    nightInput,
    ability,
    sedated,
    canWolfVote,
    isShooter,
    shooterId,
    actions,
    phaseEndsAt,
    lastNightResult,
    lastVoteResult,
    lastShotResult,
    sedatedIds,
    knownWolfIds,
    engineerDetections,
    investigations,
    gameRoles,
    teamCounts,
    myId,
    myTeam,
    myRole,
  } = state;
  // 능력 사용 페이즈에는 내 능력의 대상만 고를 수 있고, 쓸 수 없거나 이미 제출했으면 아무도 고를 수 없다.
  const targetIds = useMemo(() => {
    if (phase !== 'NIGHT_ABILITY') return null;
    if (!ability?.availableTonight || sedated || nightInput.ready) {
      return [];
    }
    return abilityTargetIds(
      abilityOptions(ability),
      players,
      ability.blockedTargetIds,
    );
  }, [phase, ability, sedated, nightInput.ready, players]);
  const { selectedTargetId, clearSelection } = useStumpSelection(
    game,
    targetIds,
  );

  useVillageRegistry(game, {
    phase,
    phaseEndsAt,
    players,
    voteTally,
    lastNightResult,
    lastVoteResult,
    lastShotResult,
    shooterId,
    sedatedIds,
    knownWolfIds,
    engineerDetections,
    investigations,
    gameRoles,
    teamCounts,
    selectedTargetId,
    myVote: highlightedVote(phase, { myVote, myWolfVote, nightInput }),
    targetIds,
    isHost,
    myId,
    myTeam,
    myRole,
  });

  // 씬의 "로비로" 버튼을 누르면 바로 돌아가지 않고 확인 창을 띄운다.
  const [confirmingReturn, setConfirmingReturn] = useState(false);
  // 방장이 아니게 되면 열려 있던 확인 창도 닫는다.
  if (confirmingReturn && !isHost) setConfirmingReturn(false);

  // 씬의 "로비로" 버튼은 방장에게만 보이지만, 방장이 바뀌었을 때를 대비해 여기서도 확인한다.
  useEffect(() => {
    if (!game || !isHost) return;

    const openConfirm = () => setConfirmingReturn(true);

    game.events.on(GAME_EVENTS.returnToLobbyClick, openConfirm);

    return () => {
      game.events.off(GAME_EVENTS.returnToLobbyClick, openConfirm);
    };
  }, [game, isHost]);

  const isNight = phase === 'WOLF_VOTE' || phase === 'NIGHT_ABILITY';
  // 시장 선거도 낮 투표와 같은 화면으로 투표한다. 단, 시장 선거는 건너뛸 수 없다.
  const isMayorElection = phase === 'MAYOR_ELECTION';
  // 늑대 투표는 늑대 진영에게만 투표하기 버튼을 보여 주며, 건너뛸 수 없다.
  const isWolfVoting = phase === 'WOLF_VOTE' && canWolfVote;
  const isVoting = phase === 'DAY' || isMayorElection || isWolfVoting;
  const canSkip = phase === 'DAY';

  // 제출하면 고른 대상을 지운다.
  const submitVote = (vote: VoteChoice) => {
    actions.vote(vote);
    clearSelection();
  };

  const submitNightAction = (action: NightAction) => {
    actions.submitNightAction(action);
    clearSelection();
  };

  const shoot = () => {
    if (!selectedTargetId) return;
    actions.shoot(selectedTargetId);
    clearSelection();
  };

  return (
    <main
      className="relative h-dvh w-full overflow-hidden bg-ink"
      data-time={isNight ? 'night' : 'day'}
    >
      <div ref={containerRef} className="size-full" />

      {/* 투표는 시장 선거·늑대 투표(늑대 진영만)·DAY 페이즈에만 가능. */}
      <VoteControls
        hidden={!isVoting}
        canSkip={canSkip}
        skipCount={voteTally?.skip ?? 0}
        myVote={myVote}
        selectedTargetId={selectedTargetId}
        onVote={submitVote}
      />

      <ShootControl
        hidden={!isShooter}
        disabled={selectedTargetId === null}
        onShoot={shoot}
      />

      {phase === 'NIGHT_ABILITY' && (
        <NightAbilityControls
          // 직업이 바뀌면(감염 등) 마법사 추측 창 등 이전 직업의 입력 상태를 버린다.
          key={ability?.role ?? 'NONE'}
          ability={ability}
          sedated={sedated}
          night={nightInput}
          players={players}
          selectedTargetId={selectedTargetId}
          onSubmit={submitNightAction}
        />
      )}

      {confirmingReturn && (
        <ReturnToLobbyDialog
          onCancel={() => setConfirmingReturn(false)}
          onConfirm={() => {
            setConfirmingReturn(false);
            onReturnToLobby();
          }}
        />
      )}
    </main>
  );
}
