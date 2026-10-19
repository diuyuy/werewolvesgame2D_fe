import type { NightAction, PlayerId, RoleId, VoteChoice } from '@/types/types';
import { useMemo, useRef } from 'react';
import { highlightedVote } from './derive';
import { abilityOptions, abilityTargetIds } from './nightAbility';
import { NightAbilityControls } from './controls/NightAbilityControls';
import {
  NightAbilityDevPanel,
  type DevAbilityState,
} from './NightAbilityDevPanel';
import { PhaseButton } from './controls/PhaseButton';
import { ShootControl } from './controls/ShootControl';
import { useMockGame } from './hooks/useMockGame';
import { usePhaserGame } from './hooks/usePhaserGame';
import { useStumpSelection } from './hooks/useStumpSelection';
import { useVillageRegistry } from './hooks/useVillageRegistry';
import { VoteControls } from './controls/VoteControls';

export default function GameScreen() {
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
    devAbility,
    shooterId,
    actions,
    ...scene
  } = useMockGame();
  // 능력 사용 페이즈에는 내 능력의 대상만 고를 수 있고, 쓸 수 없거나 이미 제출했으면 아무도 고를 수 없다.
  const targetIds = useMemo(() => {
    if (phase !== 'NIGHT_ABILITY') return null;
    if (!ability?.availableTonight || devAbility.sedated || nightInput.ready) {
      return [];
    }
    return abilityTargetIds(
      abilityOptions(ability),
      players,
      ability.blockedTargetIds,
    );
  }, [phase, ability, devAbility.sedated, nightInput.ready, players]);
  const { selectedTargetId, clearSelection } = useStumpSelection(
    game,
    targetIds,
  );

  useVillageRegistry(game, {
    ...scene,
    phase,
    players,
    voteTally,
    shooterId,
    selectedTargetId,
    myVote: highlightedVote(phase, { myVote, myWolfVote, nightInput }),
    targetIds,
  });

  const isNight = phase === 'WOLF_VOTE' || phase === 'NIGHT_ABILITY';
  // 시장 선거도 낮 투표와 같은 화면으로 투표한다. 단, 시장 선거는 건너뛸 수 없다.
  const isMayorElection = phase === 'MAYOR_ELECTION';
  // TODO: 서버 연동 후 me.knownWolfIds !== null(하얀 늑대 포함) && !me.sedated로 판단한다. 지금은 투표 가능한 늑대 시점으로 본다.
  const canWolfVote = true;
  // 늑대 투표는 늑대 진영에게만 투표하기 버튼을 보여 주며, 건너뛸 수 없다.
  const isWolfVoting = phase === 'WOLF_VOTE' && canWolfVote;
  const isVoting = phase === 'DAY' || isMayorElection || isWolfVoting;
  const canSkip = phase === 'DAY';
  // TODO: 서버 연동 후 me.playerId === game.shooterId로 판단한다. 지금은 사격자 시점으로 본다.
  const isShooter = shooterId !== null;

  // 제출하거나 페이즈·직업이 바뀌면 고른 대상을 지운다.
  const submitVote = (vote: VoteChoice) => {
    actions.vote(vote);
    clearSelection();
  };

  const submitNightAction = (action: NightAction) => {
    actions.submitNightAction(action);
    clearSelection();
  };

  const nextPhase = (targetId: PlayerId | null = null) => {
    actions.nextPhase(targetId);
    clearSelection();
  };

  // TODO: 서버 연동 후 페이즈에 따라 'hunter:shoot' / 'dictator:shoot'을
  // { targetId }와 함께 보내고, 페이즈 전환은 서버 상태를 따른다. 지금은 사격하면 바로 다음 페이즈로 넘어간다.
  const shoot = () => {
    if (!selectedTargetId) return;
    nextPhase(selectedTargetId);
  };

  const changeDevAbility = (value: DevAbilityState) => {
    actions.changeDevAbility(value);
    clearSelection();
  };

  const changeDevRole = (role: RoleId | null) => {
    actions.changeDevRole(role);
    clearSelection();
  };

  return (
    <main
      className="relative h-dvh w-full overflow-hidden bg-ink"
      data-time={isNight ? 'night' : 'day'}
    >
      <div ref={containerRef} className="size-full" />

      <PhaseButton phase={phase} onClick={() => nextPhase()} />

      {/* 투표는 시장 선거·늑대 투표(늑대 진영만)·DAY 페이즈에만 가능. */}
      <VoteControls
        hidden={!isVoting}
        canSkip={canSkip}
        skipCount={voteTally.skip}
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
          // 직업을 바꾸면 마법사 추측 창 등 이전 직업의 입력 상태를 버린다.
          key={devAbility.role ?? 'NONE'}
          ability={ability}
          sedated={devAbility.sedated}
          night={nightInput}
          players={players}
          selectedTargetId={selectedTargetId}
          onSubmit={submitNightAction}
        />
      )}

      {import.meta.env.DEV && (
        <NightAbilityDevPanel
          value={devAbility}
          onRoleChange={changeDevRole}
          onChange={changeDevAbility}
        />
      )}
    </main>
  );
}
