import { FullscreenToggle } from '@/components/FullscreenToggle';
import { GAME_EVENTS, type SettingsAnchor } from '@/game/bridge';
import { useSoundStore } from '@/stores/sound.store';
import type { NightAction, PlayerId, VoteChoice } from '@/types/types';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { highlightedVote } from './derive';
import { GameOverOverlay } from './GameOverOverlay';
import { abilityOptions, abilityTargetIds } from './nightAbility';
import { BottomNotice } from './controls/BottomNotice';
import { NightAbilityControls } from './controls/NightAbilityControls';
import { NominateControl } from './controls/NominateControl';
import { ReturnToLobbyDialog } from './controls/ReturnToLobbyDialog';
import { SettingsPanel } from './controls/SettingsPanel';
import { ShootControl } from './controls/ShootControl';
import type { GameController } from './hooks/useGame';
import { usePhaserGame } from './hooks/usePhaserGame';
import { useStumpSelection } from './hooks/useStumpSelection';
import { useVillageRegistry } from './hooks/useVillageRegistry';
import { VoteControls } from './controls/VoteControls';

/** 아무도 고를 수 없을 때. registry에는 바뀐 값만 넣으므로 참조가 유지되도록 상수로 둔다. */
const NO_TARGETS: PlayerId[] = [];

interface GameScreenProps {
  game: GameController;
  /** 방장이면 설정 창 맨 아래에 "로비로 이동" 버튼을 보여 준다. */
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
    wolfProposals,
    nightInput,
    ability,
    sedated,
    lassoed,
    isWolfVoter,
    canWolfVote,
    isShooter,
    mayorNomination,
    mayorSuccessorId,
    shooterId,
    shooterAimTargetId,
    actions,
    phaseEndsAt,
    lastNightResult,
    lastVoteResult,
    lastShotResult,
    sedatedIds,
    knownWolfIds,
    engineerDetections,
    wizardShieldNotice,
    infectionNotice,
    informantReveals,
    detectiveReveals,
    lassoedIds,
    investigations,
    independentKills,
    gameRoles,
    teamCounts,
    aliveTeamCounts,
    myId,
    myTeam,
    myRole,
    gameOver,
  } = state;
  // 능력 사용 페이즈에는 내 능력의 대상만 고를 수 있고, 쓸 수 없거나 이미 제출했으면 아무도 고를 수 없다.
  // 사격 페이즈에는 사격자만 고를 수 있다.
  // 시장 승계 페이즈에는 아직 지명하지 않은 지명 권한자(사망한 이전 시장)만 생존자를 고를 수 있다.
  // 낮 투표 페이즈에 올가미에 묶였으면 아무도 고를 수 없다.
  const canNominate =
    phase === 'MAYOR_SUCCESSION' &&
    mayorNomination !== null &&
    !mayorNomination.submitted;
  const targetIds = useMemo(() => {
    if (phase === 'HUNTER' || phase === 'DICTATOR') {
      return isShooter ? null : NO_TARGETS;
    }
    if (phase === 'MAYOR_SUCCESSION') {
      return canNominate
        ? players.filter(({ alive }) => alive).map(({ id }) => id)
        : NO_TARGETS;
    }
    if (phase === 'DAY') return lassoed ? NO_TARGETS : null;
    if (phase !== 'NIGHT_ABILITY') return null;
    if (!ability?.availableTonight || sedated || nightInput.ready) {
      return [];
    }
    return abilityTargetIds(
      abilityOptions(ability),
      players,
      ability.blockedTargetIds,
    );
  }, [
    phase,
    isShooter,
    canNominate,
    lassoed,
    ability,
    sedated,
    nightInput.ready,
    players,
  ]);
  const { selectedTargetId, clearSelection } = useStumpSelection(
    game,
    targetIds,
    phase,
  );
  // 사격자 본인은 누르자마자 겨누도록 직접 고른 대상을, 다른 플레이어는 서버가 알린 대상을 겨눈다.
  const aimTargetId = isShooter ? selectedTargetId : shooterAimTargetId;

  // 사격자가 고른 대상이 바뀔 때마다 다른 플레이어에게 알린다. 마지막으로 보낸 대상과 같으면 다시 보내지 않는다.
  const sentAimRef = useRef<PlayerId | null>(null);
  useEffect(() => {
    if (!isShooter) {
      sentAimRef.current = null;
      return;
    }
    if (sentAimRef.current === selectedTargetId) return;
    sentAimRef.current = selectedTargetId;
    actions.aim(selectedTargetId);
  }, [isShooter, selectedTargetId, actions]);

  const volume = useSoundStore(({ volume }) => volume);

  useVillageRegistry(game, {
    phase,
    phaseEndsAt,
    players,
    voteTally,
    lastNightResult,
    lastVoteResult,
    lastShotResult,
    mayorSuccessorId,
    shooterId,
    aimTargetId,
    sedatedIds,
    wolfProposals,
    knownWolfIds,
    engineerDetections,
    wizardShieldNotice,
    infectionNotice,
    informantReveals,
    detectiveReveals,
    lassoedIds,
    investigations,
    independentKills,
    gameRoles,
    teamCounts,
    aliveTeamCounts,
    selectedTargetId,
    myVote: highlightedVote(phase, {
      myVote,
      myWolfVote,
      nightInput,
      myNomination: mayorNomination?.targetId ?? null,
    }),
    targetIds,
    volume,
    myId,
    myTeam,
    myRole,
  });

  // 씬의 설정 버튼을 누르면 버튼 바로 아래에 설정 창을 띄운다.
  const [settingsAnchor, setSettingsAnchor] = useState<SettingsAnchor | null>(
    null,
  );
  const closeSettings = useCallback(() => setSettingsAnchor(null), []);

  useEffect(() => {
    if (!game) return;

    const openSettings = (anchor: SettingsAnchor) => setSettingsAnchor(anchor);

    game.events.on(GAME_EVENTS.settingsClick, openSettings);

    return () => {
      game.events.off(GAME_EVENTS.settingsClick, openSettings);
    };
  }, [game]);

  // 설정 창의 "로비로 이동" 버튼을 누르면 바로 돌아가지 않고 확인 창을 띄운다.
  const [confirmingReturn, setConfirmingReturn] = useState(false);
  // 방장이 아니게 되면 열려 있던 확인 창도 닫는다.
  if (confirmingReturn && !isHost) setConfirmingReturn(false);
  // 게임이 끝나면 결과판의 로비 버튼을 쓰므로 열려 있던 설정 창·확인 창을 닫는다.
  if (gameOver && settingsAnchor) setSettingsAnchor(null);
  if (gameOver && confirmingReturn) setConfirmingReturn(false);
  // 설정 창이나 확인 창이 열려 있으면 Space 단축키로 투표·제출하지 않는다.
  const shortcutDisabled = confirmingReturn || settingsAnchor !== null;

  // 죽은 플레이어에게는 투표·능력 사용 버튼을 보여 주지 않는다.
  const isDead = players.find(({ id }) => id === myId)?.alive === false;

  const isNight = phase === 'WOLF_VOTE' || phase === 'NIGHT_ABILITY';
  // 시장 선거도 낮 투표와 같은 화면으로 투표한다. 단, 시장 선거는 건너뛸 수 없다.
  const isMayorElection = phase === 'MAYOR_ELECTION';
  // 늑대 투표는 늑대 진영에게만 투표하기 버튼을 보여 주며, 건너뛸 수 없다.
  const isWolfVoting = phase === 'WOLF_VOTE' && canWolfVote;
  // 올가미에 묶이면 낮 투표(건너뛰기 포함)를 할 수 없다.
  const isDayLassoed = !isDead && phase === 'DAY' && lassoed;
  const isVoting =
    !isDead &&
    ((phase === 'DAY' && !lassoed) || isMayorElection || isWolfVoting);
  const canSkip = phase === 'DAY';
  // 마취된 늑대는 투표하기 버튼 대신 마취 안내를 본다.
  const isWolfVoteSedated =
    !isDead && phase === 'WOLF_VOTE' && isWolfVoter && sedated;

  // 제출한 요청의 응답을 기다리는 동안 제출 버튼을 막아 두 번 보내지 않게 한다.
  const [submitting, setSubmitting] = useState(false);
  // 제출하면 고른 대상을 지운다.
  const submit = (request: Promise<void>, clear = true) => {
    setSubmitting(true);
    if (clear) clearSelection();
    void request.finally(() => setSubmitting(false));
  };

  const submitVote = (vote: VoteChoice) => submit(actions.vote(vote));

  // 제안한 대상에게 바로 투표할 수도 있도록 고른 대상을 지우지 않는다.
  const proposeWolfTarget = (targetId: PlayerId) =>
    submit(actions.proposeWolfTarget(targetId), false);

  const submitNightAction = (action: NightAction) =>
    submit(actions.submitNightAction(action));

  const nominate = () => {
    if (!selectedTargetId) return;
    submit(actions.nominate(selectedTargetId));
  };

  // 시장 승계 중 지명 권한자가 아니면 지명을 기다린다는 안내를 본다.
  const nominationNotice =
    phase !== 'MAYOR_SUCCESSION'
      ? null
      : mayorNomination === null
        ? '이전 시장이 후임 시장을 지명하고 있습니다.'
        : mayorNomination.submitted
          ? '후임 시장을 지명했습니다.'
          : null;

  // 사격하면 결과 페이즈로 넘어갈 때까지 쏜 대상을 계속 겨누도록 고른 대상을 지우지 않는다.
  // 지우면 조준이 풀려 사격자가 원래 방향으로 돌아섰다가 결과 연출에서 다시 대상 쪽으로 돈다.
  const shoot = () => {
    if (!selectedTargetId) return;
    submit(actions.shoot(selectedTargetId), false);
  };

  return (
    <main
      className="relative h-dvh w-full overflow-hidden bg-ink"
      data-time={isNight ? 'night' : 'day'}
    >
      <div ref={containerRef} className="size-full" />

      {/* 위 모서리는 타이머·진영 목록, 아래 가운데·오른쪽은 행동 버튼이 쓰므로 왼쪽 아래에 둔다. */}
      <FullscreenToggle className="absolute bottom-safe-4 left-safe-4 roomy:bottom-safe-6" />

      {/* 투표는 시장 선거·늑대 투표(늑대 진영만)·DAY 페이즈에만 가능. */}
      <VoteControls
        hidden={!isVoting}
        canSkip={canSkip}
        skipCount={voteTally?.skip ?? 0}
        myVote={myVote}
        selectedTargetId={selectedTargetId}
        pending={submitting}
        shortcutDisabled={shortcutDisabled}
        onVote={submitVote}
        // 늑대 투표에서는 건너뛰기 대신 제안하기 버튼을 둔다.
        onPropose={isWolfVoting ? proposeWolfTarget : undefined}
      />

      {isWolfVoteSedated && (
        <BottomNotice>마취되어 오늘 밤에는 투표할 수 없습니다.</BottomNotice>
      )}

      {isDayLassoed && (
        <BottomNotice>올가미에 묶여 오늘은 투표할 수 없습니다.</BottomNotice>
      )}

      <NominateControl
        hidden={!canNominate}
        disabled={selectedTargetId === null}
        pending={submitting}
        shortcutDisabled={shortcutDisabled}
        onNominate={nominate}
      />

      {nominationNotice && <BottomNotice>{nominationNotice}</BottomNotice>}

      <ShootControl
        hidden={!isShooter}
        disabled={selectedTargetId === null}
        pending={submitting}
        shortcutDisabled={shortcutDisabled}
        onShoot={shoot}
      />

      {phase === 'NIGHT_ABILITY' && !isDead && (
        <NightAbilityControls
          // 직업이 바뀌면(감염 등) 마법사 추측 창 등 이전 직업의 입력 상태를 버린다.
          key={ability?.role ?? 'NONE'}
          ability={ability}
          sedated={sedated}
          night={nightInput}
          players={players}
          selectedTargetId={selectedTargetId}
          gameRoles={gameRoles}
          teamCounts={teamCounts}
          pending={submitting}
          shortcutDisabled={shortcutDisabled}
          onSubmit={submitNightAction}
        />
      )}

      {settingsAnchor && (
        <SettingsPanel
          anchor={settingsAnchor}
          isHost={isHost}
          onClose={closeSettings}
          onReturnToLobby={() => {
            setSettingsAnchor(null);
            setConfirmingReturn(true);
          }}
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

      {gameOver && (
        <GameOverOverlay
          gameOver={gameOver}
          players={players}
          myId={myId}
          isHost={isHost}
          onReturnToLobby={onReturnToLobby}
        />
      )}
    </main>
  );
}
