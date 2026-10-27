import type { VillageRegistry } from '@/game/bridge';
import type Phaser from 'phaser';
import { useEffect, useRef } from 'react';

/** 키를 빠짐없이 담았는지 타입으로 확인한다. 빠진 키가 있으면 인자가 never가 되어 타입 오류가 난다. */
function syncOrder<const K extends readonly (keyof VillageRegistry)[]>(
  keys: Exclude<keyof VillageRegistry, K[number]> extends never ? K : never,
) {
  return keys;
}

/**
 * 씬은 키마다 다르게 반응하므로(좌석 재생성, 연출 시작 등) 넣는 순서가 화면 동작을 바꾼다.
 * - targetIds·players·결과는 phase보다 먼저 넣는다. phase가 바뀌면 결과 연출을 시작하므로,
 *   연출 도중 좌석을 다시 만들지 않고 연출이 바뀐 결과를 바로 읽게 한다.
 * - shooterId는 phase 뒤에 넣는다. 사격 → 사격 결과로 넘어갈 때 결과 페이즈의 사격자로
 *   좌석이 먼저 갱신되어야 총이 겨누던 방향을 이어 간다.
 * - 내 정보(myId·myTeam·myRole)와 knownWolfIds는 phase보다 먼저 넣는다. ROLE_REVEAL이 되면
 *   바로 내 직업을 알리므로, 알림이 갖춰진 정보로 한 번에 뜨게 한다.
 * - 낮 공개(마법사 보호·감염·밀고자·엔지니어·탐정)도 phase보다 먼저 넣는다. DAY_ANNOUNCE가 되면 바로 연출을 시작하므로,
 *   공개할 항목이 모두 갖춰진 채로 한 번에 보여 준다.
 * - 시장 승계 결과(mayorSuccessorId)도 phase보다 먼저 넣어 MAYOR_SUCCESSION_RESULT가 되자마자 새 시장을 알린다.
 * - 올가미 대상(lassoedIds)도 phase보다 먼저 넣어 DAY가 되자마자 올가미 연출을 준비한다.
 */
const SYNC_ORDER = syncOrder([
  'voteTally',
  'selectedTargetId',
  'myVote',
  'targetIds',
  'myId',
  'myTeam',
  'myRole',
  'knownWolfIds',
  'players',
  'lastNightResult',
  'lastVoteResult',
  'lastShotResult',
  'mayorSuccessorId',
  'engineerDetections',
  'wizardShieldNotice',
  'infectionNotice',
  'informantReveals',
  'detectiveReveals',
  'lassoedIds',
  'phase',
  'phaseEndsAt',
  'shooterId',
  'aimTargetId',
  'sedatedIds',
  'wolfProposals',
  'investigations',
  'independentKills',
  'gameRoles',
  'teamCounts',
  'aliveTeamCounts',
  'volume',
]);

/**
 * React 상태를 game.registry로 넣는다. registry.set은 값이 같아도 씬 핸들러를 부르므로
 * 바뀐 키만 넣는다. 그래서 배열·객체 값은 참조가 유지되도록 상수나 useMemo로 넘겨야 한다.
 */
export function useVillageRegistry(
  game: Phaser.Game | null,
  state: VillageRegistry,
) {
  const synced = useRef<{
    game: Phaser.Game;
    state: VillageRegistry;
  } | null>(null);

  useEffect(() => {
    if (!game) return;

    // 게임이 새로 만들어졌으면 모든 키를 처음부터 넣는다.
    const prev = synced.current?.game === game ? synced.current.state : null;
    for (const key of SYNC_ORDER) {
      if (prev && Object.is(prev[key], state[key])) continue;
      game.registry.set(key, state[key]);
    }
    synced.current = { game, state };
  });
}
