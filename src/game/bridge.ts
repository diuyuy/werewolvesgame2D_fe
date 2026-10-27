import type {
  DetectiveReveal,
  IndependentKillResult,
  EngineerDetection,
  InformantReveal,
  InvestigationResult,
  Phase,
  PlayerId,
  PublicNightResult,
  PublicGameState,
  PublicPlayer,
  PublicShotResult,
  PublicVoteResult,
  RoleId,
  Team,
  Timestamp,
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
  /** 현재 페이즈. NIGHT면 밤 연출을 켜고, MAYOR_RESULT면 시장(isMayor) 선출을 알린다. */
  phase: Phase | null;
  /** 지난밤 결과. NIGHT_RESULT 페이즈가 되면 치료 연출, 사망 연출 후 진영 알림 순으로 보여 준다. */
  lastNightResult: PublicNightResult | null;
  /** 낮 투표 결과. VOTE_RESULT 페이즈가 되면 처형 연출 후 진영 알림을, 처형자가 없으면 그 사실을 알린다. */
  lastVoteResult: PublicVoteResult | null;
  /**
   * 사격 결과. HUNTER_RESULT / DICTATOR_RESULT 페이즈가 되면 사격 → 피격 →
   * 사격자 사망(사냥꾼, 독재자 역효과) 후 진영 알림 순으로 보여 준다.
   */
  lastShotResult: PublicShotResult | null;
  /** 시장 승계로 지명된 새 시장. MAYOR_SUCCESSION_RESULT 페이즈가 되면 새 시장을 알린다. */
  mayorSuccessorId: PlayerId | null;
  /** HUNTER / DICTATOR 페이즈 사격자. 서 있는 모습(사냥꾼은 사망했어도)으로 무기를 들고, 고른 대상을 겨눈다. */
  shooterId: PlayerId | null;
  /**
   * HUNTER / DICTATOR 페이즈에 사격자가 겨누는 대상. 사격자 본인은 직접 고른 대상,
   * 다른 플레이어는 서버가 알린 대상이라 모두 같은 조준 화면을 본다.
   */
  aimTargetId: PlayerId | null;
  /** WOLF_VOTE / NIGHT_ABILITY 중 이번 밤 마취된 플레이어. 머리 위에 마취 아이콘을 띄운다. */
  sedatedIds: PlayerId[];
  /**
   * 내가 늑대 진영이면 받는 늑대 투표 제안 현황(제안자 → 대상). WOLF_VOTE 동안 대상 그루터기에
   * 제안자 망토색 깃발을 꽂는다. 실제 투표(득표 수)와는 따로 그린다. 늑대 진영이 아니면 빈 객체.
   */
  wolfProposals: Record<PlayerId, PlayerId>;
  /**
   * 현재 페이즈가 끝나는 시각 (클라이언트 시계 기준 epoch ms). 서버 시각과의 차이(serverNow)는
   * 넣는 쪽에서 보정한다. 타이머 없는 페이즈는 null이며 타이머를 숨긴다.
   */
  phaseEndsAt: Timestamp | null;
  /**
   * DAY_ANNOUNCE·DAY 페이즈의 엔지니어 감지 결과. 대상 좌석에 장비를 달고, 지난밤 능력을 썼으면 파란 불빛을 깜빡인다.
   * DAY_ANNOUNCE 연출에서 대상에게 카메라를 당겨 장비가 떨어지며 달리고, DAY가 끝나면 사라진다.
   */
  engineerDetections: EngineerDetection[];
  /** 마법사가 자기 보호로 공격을 막아냈는지. DAY_ANNOUNCE 연출에서 누구인지 밝히지 않고 알린다. */
  wizardShieldNotice: boolean;
  /** 검은 늑대에게 감염된 플레이어가 있는지. DAY_ANNOUNCE 연출에서 누구인지 밝히지 않고 알린다. */
  infectionNotice: boolean;
  /**
   * 밀고자가 공개한 플레이어의 진영과 직업. DAY_ANNOUNCE 연출에서 차례로 대상에게 카메라를 당겨 알리고,
   * 이후 대상 머리 위에 직업 표시를 띄운다.
   */
  informantReveals: InformantReveal[];
  /**
   * 탐정 신원과 용의자. DAY_ANNOUNCE 연출에서 차례로 탐정에게 카메라를 당겨 머리 위에 돋보기를 띄우고,
   * 이어서 용의자에게 한 명씩 카메라를 옮기며 몸통에 "용의자" 팻말을 붙인다. 서버가 비울 때까지 유지한다.
   */
  detectiveReveals: DetectiveReveal[];
  /**
   * DAY 페이즈에 카우보이 올가미에 묶여 투표할 수 없는 플레이어. 낮 투표 시작 알림이 닫히면 올가미가 날아와
   * 몸통에 감기고, DAY 내내 밧줄을 두른다. 서버가 DAY 밖에서는 비우므로 VOTE_RESULT가 되면 풀린다.
   */
  lassoedIds: PlayerId[];
  /**
   * 내가 늑대 진영(하얀 늑대 포함)이면 서로 아는 늑대 진영 플레이어. 페이즈와 관계없이 이름을 붉은 글자로 그린다.
   * 늑대 진영이 아니면 빈 배열.
   */
  knownWolfIds: PlayerId[];
  /**
   * 그루터기를 눌러 고를 수 있는 플레이어(사망자 포함). null이면 살아 있는 플레이어를 모두 고를 수 있다.
   * 능력 사용 페이즈에 내 능력의 대상(묘지기는 사망자)만 고를 수 있게 한다.
   */
  targetIds: PlayerId[] | null;
  /**
   * 내가 경비병·묘지기로 조사한 결과 누적. 페이즈와 관계없이 대상 머리 위에 진영색 직업 아이콘과 직업 이름을 띄운다.
   * 같은 대상을 여러 번 조사했으면 마지막 결과를 보여 준다.
   */
  investigations: InvestigationResult[];
  /**
   * 내가 하얀 늑대·마법사·암살자 능력으로 처치한 대상의 사망 당시 진영·직업 누적. DAY부터 받는다.
   * 조사 결과와 같은 모양으로 대상 머리 위에 띄운다.
   */
  independentKills: IndependentKillResult[];
  /** 이번 게임에 포함된 직업. 왼쪽 목록에 진영과 함께 직업 아이콘으로 보여 준다. */
  gameRoles: RoleId[];
  /** 진영별 인원 수. 직업 목록의 진영 아이콘 모서리에 뱃지로 보여 준다. null이면 뱃지를 숨긴다. */
  teamCounts: Record<Team, number> | null;
  /**
   * 현재 진영 기준 생존 인원(사망·감염 반영). 진영 목록 아이콘 모서리 뱃지에 보여 준다.
   * 블라인드 모드면 null이며, 그때는 teamCounts(전체 인원)를 대신 보여 준다.
   */
  aliveTeamCounts: PublicGameState['aliveTeamCounts'];
  /** 사용자가 설정한 음량. 전체 음량은 사운드 매니저에, 배경음·효과음 음량은 각 소리에 곱한다. */
  volume: SoundVolume;
  /** 내 PlayerId. ROLE_REVEAL 알림창에 내 망토색 캐릭터를 그린다. */
  myId: PlayerId | null;
  /** 내 진영. ROLE_REVEAL 페이즈가 되면 내 직업(myRole)과 함께 알림창으로 알린다. */
  myTeam: Team | null;
  /** 내 직업. 일반 시민·늑대인간이면 null이며 진영만 알린다. */
  myRole: RoleId | null;
}

/** 씬 상태는 game.registry로 주입한다. React(추후 소켓)가 값을 바꾸면 씬이 다시 그린다. */
export const REGISTRY_KEYS = {
  players: 'players',
  voteTally: 'voteTally',
  selectedTargetId: 'selectedTargetId',
  myVote: 'myVote',
  phase: 'phase',
  lastNightResult: 'lastNightResult',
  lastVoteResult: 'lastVoteResult',
  lastShotResult: 'lastShotResult',
  mayorSuccessorId: 'mayorSuccessorId',
  shooterId: 'shooterId',
  aimTargetId: 'aimTargetId',
  sedatedIds: 'sedatedIds',
  wolfProposals: 'wolfProposals',
  phaseEndsAt: 'phaseEndsAt',
  engineerDetections: 'engineerDetections',
  wizardShieldNotice: 'wizardShieldNotice',
  infectionNotice: 'infectionNotice',
  informantReveals: 'informantReveals',
  detectiveReveals: 'detectiveReveals',
  lassoedIds: 'lassoedIds',
  knownWolfIds: 'knownWolfIds',
  targetIds: 'targetIds',
  investigations: 'investigations',
  independentKills: 'independentKills',
  gameRoles: 'gameRoles',
  teamCounts: 'teamCounts',
  aliveTeamCounts: 'aliveTeamCounts',
  volume: 'volume',
  myId: 'myId',
  myTeam: 'myTeam',
  myRole: 'myRole',
} as const satisfies { [K in keyof VillageRegistry]: K };

/** 씬 → React 방향 이벤트는 game.events로 보낸다. */
export const GAME_EVENTS = {
  /** payload: 클릭한 그루터기 주인의 PlayerId */
  stumpClick: 'stump-click',
  /** payload: SettingsAnchor. 타이머 옆 설정(톱니바퀴) 버튼을 눌렀다. */
  settingsClick: 'settings-click',
} as const;

/** 음량 설정 (각각 0~1). */
export interface SoundVolume {
  master: number;
  bgm: number;
  sfx: number;
}

/** 음량을 바꾼 적이 없을 때의 기본 음량. */
export const DEFAULT_VOLUME: SoundVolume = { master: 0.6, bgm: 0.5, sfx: 0.5 };

/**
 * 설정 버튼의 화면 위치. 설정 창을 버튼 바로 아래에 띄우는 데 쓴다.
 * 게임 컨테이너 기준 CSS px이며, top은 버튼 아래 끝, right는 컨테이너 오른쪽 끝에서 버튼 오른쪽 끝까지의 거리다.
 */
export interface SettingsAnchor {
  top: number;
  right: number;
}

/** 월드 크기 = 배경 이미지 원본 크기. 화면 맞춤은 Scale Manager(FIT)가 담당. */
export const WORLD_WIDTH = 1672;
export const WORLD_HEIGHT = 941;

/**
 * 캔버스를 월드 크기의 몇 배 픽셀로 그릴지. 고해상도 화면에서 CSS 확대로 흐려지지 않도록
 * devicePixelRatio를 따르고, 카메라 zoom으로 월드 좌표는 그대로 유지한다.
 * 픽셀 수가 제곱으로 늘어나므로 2배까지만 허용한다.
 */
export const RENDER_SCALE = Math.min(window.devicePixelRatio || 1, 2);
