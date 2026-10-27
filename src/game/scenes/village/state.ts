import {
  DEFAULT_VOLUME,
  REGISTRY_KEYS,
  type VillageRegistry,
} from '@/game/bridge';
import type Phaser from 'phaser';

/** registry에서 씬 상태를 읽는다. 아직 set되지 않은 키는 빈 값으로 채운다. */
export function readVillageState(
  registry: Phaser.Data.DataManager,
): VillageRegistry {
  return {
    players: registry.get(REGISTRY_KEYS.players) ?? [],
    voteTally: registry.get(REGISTRY_KEYS.voteTally) ?? null,
    selectedTargetId: registry.get(REGISTRY_KEYS.selectedTargetId) ?? null,
    myVote: registry.get(REGISTRY_KEYS.myVote) ?? null,
    phase: registry.get(REGISTRY_KEYS.phase) ?? null,
    lastNightResult: registry.get(REGISTRY_KEYS.lastNightResult) ?? null,
    lastVoteResult: registry.get(REGISTRY_KEYS.lastVoteResult) ?? null,
    lastShotResult: registry.get(REGISTRY_KEYS.lastShotResult) ?? null,
    mayorSuccessorId: registry.get(REGISTRY_KEYS.mayorSuccessorId) ?? null,
    shooterId: registry.get(REGISTRY_KEYS.shooterId) ?? null,
    aimTargetId: registry.get(REGISTRY_KEYS.aimTargetId) ?? null,
    sedatedIds: registry.get(REGISTRY_KEYS.sedatedIds) ?? [],
    wolfProposals: registry.get(REGISTRY_KEYS.wolfProposals) ?? {},
    phaseEndsAt: registry.get(REGISTRY_KEYS.phaseEndsAt) ?? null,
    engineerDetections: registry.get(REGISTRY_KEYS.engineerDetections) ?? [],
    wizardShieldNotice: registry.get(REGISTRY_KEYS.wizardShieldNotice) ?? false,
    infectionNotice: registry.get(REGISTRY_KEYS.infectionNotice) ?? false,
    informantReveals: registry.get(REGISTRY_KEYS.informantReveals) ?? [],
    detectiveReveals: registry.get(REGISTRY_KEYS.detectiveReveals) ?? [],
    lassoedIds: registry.get(REGISTRY_KEYS.lassoedIds) ?? [],
    knownWolfIds: registry.get(REGISTRY_KEYS.knownWolfIds) ?? [],
    targetIds: registry.get(REGISTRY_KEYS.targetIds) ?? null,
    investigations: registry.get(REGISTRY_KEYS.investigations) ?? [],
    independentKills: registry.get(REGISTRY_KEYS.independentKills) ?? [],
    gameRoles: registry.get(REGISTRY_KEYS.gameRoles) ?? [],
    teamCounts: registry.get(REGISTRY_KEYS.teamCounts) ?? null,
    aliveTeamCounts: registry.get(REGISTRY_KEYS.aliveTeamCounts) ?? null,
    volume: registry.get(REGISTRY_KEYS.volume) ?? DEFAULT_VOLUME,
    myId: registry.get(REGISTRY_KEYS.myId) ?? null,
    myTeam: registry.get(REGISTRY_KEYS.myTeam) ?? null,
    myRole: registry.get(REGISTRY_KEYS.myRole) ?? null,
  };
}
