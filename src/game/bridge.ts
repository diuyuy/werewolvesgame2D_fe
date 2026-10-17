import type {
  Phase,
  PlayerId,
  PublicPlayer,
  VoteChoice,
  VoteTally,
} from '@/types/types';

/** game.registry에 담기는 씬 상태. 값이 없으면 빈 값(빈 배열, null)으로 본다. */
export interface VillageRegistry {
  players: PublicPlayer[];
  voteTally: VoteTally | null;
  /** 투표 대상으로 고른(아직 제출 전) 플레이어. */
  selectedTargetId: PlayerId | null;
  myVote: VoteChoice | null;
  /** 현재 페이즈. NIGHT면 밤 연출을 켠다. */
  phase: Phase | null;
}

/** 씬 상태는 game.registry로 주입한다. React(추후 소켓)가 값을 바꾸면 씬이 다시 그린다. */
export const REGISTRY_KEYS = {
  players: 'players',
  voteTally: 'voteTally',
  selectedTargetId: 'selectedTargetId',
  myVote: 'myVote',
  phase: 'phase',
} as const satisfies { [K in keyof VillageRegistry]: K };

/** 씬 → React 방향 이벤트는 game.events로 보낸다. */
export const GAME_EVENTS = {
  /** payload: 클릭한 그루터기 주인의 PlayerId */
  stumpClick: 'stump-click',
} as const;

/** 월드 크기 = 배경 이미지 원본 크기. 화면 맞춤은 Scale Manager(FIT)가 담당. */
export const WORLD_WIDTH = 1672;
export const WORLD_HEIGHT = 941;
