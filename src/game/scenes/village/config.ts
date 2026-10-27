import type {
  DeathCause,
  DetectiveReveal,
  EngineerDetection,
  InformantReveal,
  Phase,
  PublicDeath,
  PublicNightResult,
  PublicShotResult,
  PublicVoteResult,
  RoleId,
  Team,
} from '@/types/types';
import Phaser from 'phaser';
import type { Rect } from './layout';

/** 공터(흙바닥) 중심과 캐릭터가 놓이는 타원 반지름 (월드 좌표). */
export const CLEARING = { x: 830, y: 500 };
export const CHARACTER_RING = { rx: 440, ry: 165 };

export const CHARACTER_SCALE = 0.5;
export const STUMP_SCALE = 0.5;
/** 그루터기 이미지에서 바닥(원점)부터 윗면 중앙까지의 거리 (원본 px). */
export const STUMP_TOP_OFFSET = 70;

/** 캐릭터 이미지의 불투명 영역 (원본 px 36~141, 11~159 / 원점 82, 156). */
export const CHARACTER_BOUNDS: Rect = {
  left: -46 * CHARACTER_SCALE,
  right: 59 * CHARACTER_SCALE,
  top: -145 * CHARACTER_SCALE,
  bottom: 3 * CHARACTER_SCALE,
};
/** 그루터기 이미지의 불투명 영역 (원본 px 23~190, 30~144 / 원점 107, 140). */
export const STUMP_BOUNDS: Rect = {
  left: -84 * STUMP_SCALE,
  right: 83 * STUMP_SCALE,
  top: -110 * STUMP_SCALE,
  bottom: 4 * STUMP_SCALE,
};
/** 그루터기 클릭 영역 = 불투명 영역 (원본 텍스처 px). */
export const STUMP_HIT_AREA = new Phaser.Geom.Rectangle(23, 30, 167, 114);
/**
 * 캐릭터·그루터기 발밑에 깔리는 그림자 타원 (월드 px, 중심은 각 원점 기준).
 * 배경의 나무·바위처럼 바닥에 붙어 보이게 한다. 쓰러진 캐릭터는 옆으로 누워 더 넓게 깐다.
 */
export const GROUND_SHADOW = {
  color: '--bark',
  alpha: 0.3,
  character: { y: 0, width: 44, height: 12 },
  deadCharacter: { y: -2, width: 72, height: 14 },
  stump: { y: -2, width: 86, height: 18 },
};
/** 선택된 그루터기 바닥에 깔리는 불빛 타원 (월드 px). */
export const SELECTION_RING = { width: 100, height: 30 };
/** 대상을 고르는 중에 고를 수 없는 좌석(캐릭터·그루터기·이름표)의 투명도. */
export const SEAT_DIM = { alpha: 0.4 };
/** 사격 페이즈에 사격자가 드는 무기. */
export type Weapon = 'hunterGun' | 'dictatorPistol';

/** 사격 페이즈마다 사격자가 드는 무기. */
export const SHOOTING_WEAPONS: Partial<Record<Phase, Weapon>> = {
  HUNTER: 'hunterGun',
  DICTATOR: 'dictatorPistol',
};

/** 사격 결과 페이즈에 사격자가 계속 드는 무기. 연출이 끝나면 총을 내려놓는다. */
export const SHOT_RESULT_WEAPONS: Partial<Record<Phase, Weapon>> = {
  HUNTER_RESULT: 'hunterGun',
  DICTATOR_RESULT: 'dictatorPistol',
};

/**
 * 무기 이미지(오른쪽을 겨눔)의 손 중심을 원점으로 잡아 캐릭터 손 위치에 붙인다.
 * 손 크기가 무기마다 비슷해 보이도록 배율을 맞춘다.
 */
export const WEAPONS: Record<
  Weapon,
  { origin: { x: number; y: number }; scale: number }
> = {
  /** 사냥꾼 장총 (360×118). 손(흰 덩어리) 중심 원본 px 106, 75. */
  hunterGun: { origin: { x: 106 / 360, y: 75 / 118 }, scale: 0.22 },
  /** 독재자 권총 (274×127). 손 중심 원본 px 64, 69. */
  dictatorPistol: { origin: { x: 64 / 274, y: 69 / 127 }, scale: 0.22 },
};

/** 무기를 손을 축으로 돌려 대상을 겨누는 움직임. */
export const AIM = {
  /** 캐릭터 발 기준 손 위치 (월드 px, 오른쪽을 볼 때). */
  handOffset: { x: 18, y: -26 },
  /** 위아래로 겨눌 수 있는 최대 각도 (라디안). */
  maxAngle: Math.PI / 3,
  turnMs: 180,
};
/** 사격자가 고른 대상 위에 뜨는 조준선 (월드 px). */
export const AIM_RETICLE = {
  radius: 22,
  /** 원 밖으로 뻗는 눈금 길이와 원 안으로 들어오는 길이. */
  tickOuter: 10,
  tickInner: 8,
  width: 4,
  outline: 3,
  /** 나타날 때 크게 시작해 줄어드는 배율. */
  popScale: 1.6,
  popMs: 160,
  /** 천천히 도는 한 바퀴 시간. */
  spinMs: 6000,
};
/** 대기 중 캐릭터가 위아래로 들썩이는 움직임. 좌석마다 위상을 어긋나게 한다. */
export const IDLE_BOB = { amplitude: 2, periodMs: 2000, seatPhase: 0.9 };
/**
 * 마취된 캐릭터 머리 위에 뜨는 아이콘. 원본 이미지 508×457 px.
 * 위치는 캐릭터 발 기준 아이콘 아래 끝 가운데(월드 px, 오른쪽을 볼 때)이며,
 * 이름표와 겹치지 않도록 바라보는 쪽으로 치우친다. 캐릭터는 멈추고 아이콘만 둥실거린다.
 */
export const SEDATED_BADGE = {
  offset: { x: 8, y: CHARACTER_BOUNDS.top - 2 },
  scale: 0.07,
  floatAmplitude: 3,
  floatPeriodMs: 2400,
};
/** 진영색 CSS 변수. */
export const TEAM_COLORS: Record<Team, string> = {
  CITIZEN: '--moss-deep',
  WEREWOLF: '--blood',
  INDEPENDENT: '--arcane',
};
/** 직업 목록에서 독립 진영 아이콘 대신 보여 주는 독립 직업의 배경색 CSS 변수. */
export const INDEPENDENT_ROLE_COLORS = {
  WHITE_WOLF: '--cloak-blue',
  WIZARD: '--arcane',
  ASSASSIN: '--cloak-blue',
} as const satisfies Partial<Record<RoleId, string>>;
export function isIndependentRole(
  role: RoleId,
): role is keyof typeof INDEPENDENT_ROLE_COLORS {
  return role in INDEPENDENT_ROLE_COLORS;
}
/**
 * 경비병·묘지기가 조사한 대상 머리 위에 뜨는 직업 표시. 진영색 원 안의 직업 아이콘과 직업 이름.
 * bottom은 캐릭터 발 기준 표시(그림자 포함) 아래 끝이며, 크기는 월드 px.
 * 마취 아이콘과 함께 뜨면 마취 아이콘을 stackGap만큼 띄워 그 위에 올린다.
 */
export const ROLE_BADGE = {
  bottom: CHARACTER_BOUNDS.top - 4,
  height: 34,
  iconSize: 22,
  gap: 6,
  paddingRight: 12,
  fontSize: 20,
  outline: 3,
  shadow: 3,
  stackGap: 2,
};
/**
 * 탐정 용의자 팻말. 캐릭터 몸통 앞에 붙인 양피지 판에 핏빛 글자로 "용의자"를 쓴다.
 * center는 캐릭터 발 기준 판 가운데 (오른쪽을 볼 때 기준, 왼쪽을 보면 x와 기울기를 뒤집는다). 크기는 월드 px.
 * 얼굴을 가리지 않도록 몸통 아래쪽에 둔다.
 */
export const SUSPECT_SIGN = {
  center: { x: 4, y: -19 },
  fontSize: 15,
  paddingX: 7,
  paddingY: 2,
  radius: 4,
  outline: 2.5,
  shadow: 2,
  angle: -6,
  /** 탐정 공개 연출에서 크게 기울어진 채 날아와 몸통에 탁 붙는다. 붙는 순간 납작하게 눌렸다 돌아온다. */
  slapFromScale: 2.4,
  slapFromAngle: -24,
  slapInMs: 200,
  squash: { scaleX: 1.18, scaleY: 0.8 },
  squashMs: 60,
};
/**
 * 카우보이 올가미에 묶인 대상의 몸통을 두르는 밧줄. 원본 이미지 1254×1254 px,
 * 불투명 영역 원본 px 62~1191, 448~931이며 원점은 매듭 위 밧줄 가운데(626, 640)다.
 * center는 캐릭터 발 기준 원점 위치(월드 px, 오른쪽을 볼 때)이며 몸통 아랫부분을 두른다.
 * DAY가 되면 머리 위에서 크게 벌어진 채 떨어져 몸통에 감기고, 조이는 순간 가로로 눌렸다 돌아온다.
 */
export const LASSO = {
  center: { x: 3, y: -16 },
  origin: { x: 626 / 1254, y: 640 / 1254 },
  /** 몸통 폭에 딱 맞도록 가로는 세로보다 좁게 줄인다. */
  scale: { x: 0.036, y: 0.042 },
  /** 떨어지기 시작하는 높이(center 기준 위로, 월드 px)와 그때의 배율. */
  dropHeight: 60,
  dropFromScale: 1.7,
  dropMs: 320,
  squash: { scaleX: 0.84, scaleY: 1.12 },
  squashMs: 90,
  /** 낮 투표 시작 알림창이 닫힌 뒤 던지기 전까지 기다리는 시간. */
  delayMs: 200,
};
/**
 * 탐정 머리 위에 뜨는 돋보기 표시. bottom은 캐릭터 발 기준 아래 끝이며, 크기는 월드 px.
 * 직업 표시와 함께 뜨면 stackGap만큼 띄워 그 위에 올린다.
 * 탐정 공개 연출에서는 작게 기울어진 채 위에서 튀어나와 제자리에 선다.
 */
export const DETECTIVE_MARK = {
  bottom: CHARACTER_BOUNDS.top - 2,
  size: 40,
  stackGap: 2,
  popFromAngle: -40,
  popRise: 14,
  popMs: 500,
};
/**
 * 늑대 투표 제안 깃발. 제안받은 그루터기 윗면에 제안자 망토색 깃발을 제안 수만큼 나란히 꽂는다.
 * base는 그루터기 원점 기준 첫 깃대 아래 끝이며 오른쪽을 볼 때 기준이다(왼쪽을 보면 x를 뒤집는다).
 * 득표 수를 가리지 않도록 엔지니어 장비 반대편으로 gap만큼 바깥쪽에 이어 꽂는다. 크기는 월드 px.
 * 내가 꽂은 깃발은 가로등 색 테두리(mineOutline)를 둘러 구분한다.
 */
export const PROPOSAL_FLAG = {
  base: { x: STUMP_BOUNDS.left + 24, y: -STUMP_TOP_OFFSET * STUMP_SCALE + 4 },
  gap: 12,
  poleHeight: 24,
  poleWidth: 2.5,
  flagWidth: 13,
  flagHeight: 10,
  outline: 2,
  mineOutline: 5,
};
/**
 * 왼쪽에 2열 격자로 놓이는 진영·직업 아이콘 목록과, 아이콘을 누르면 오른쪽에 뜨는 설명 팝오버 (월드 px).
 * 열마다 위에서 아래로 최대 rows개씩 채운다.
 */
export const ROLE_LIST = {
  left: 16,
  size: 56,
  iconSize: 34,
  /** 같은 열에서 위아래로 이웃한 아이콘 사이 간격. */
  rowGap: 8,
  /** 옆 열과의 아이콘 사이 간격. */
  columnGap: 12,
  /** 직업 목록의 한 열 아이콘 수. 진영 목록은 가로 한 줄로 놓는다. */
  rows: 8,
  /** 진영 목록 아래 끝과 직업 목록 사이의 최소 간격. */
  listGap: 16,
  /** 진영 아이콘 오른쪽 위 인원 수 뱃지. notch는 아이콘과 뱃지 사이를 파낸 테두리 두께. */
  countBadge: { radius: 12, notch: 3, fontSize: 18 },
  /** 시민·늑대인간 전용 직업 아이콘 오른쪽 위에 진영색으로 찍는 작은 점. */
  exclusiveMarker: { radius: 7, notch: 3 },
  /** 격자 위의 "역할 열람" 버튼. */
  toggle: {
    height: 40,
    gap: 10,
    paddingX: 16,
    fontSize: 22,
    chevronSize: 14,
    chevronGap: 8,
  },
  outline: 3,
  shadow: 3,
  popover: {
    width: 320,
    padding: 16,
    radius: 14,
    /** 아이콘과 팝오버 사이 간격. */
    offset: 14,
    titleFontSize: 26,
    bodyFontSize: 20,
    /** 제목과 본문 사이 간격. */
    gap: 8,
  },
};
/** 엔지니어 장비를 붙이는 곳. stump는 그루터기 아래쪽 옆면, avatar는 캐릭터 발치 옆. */
export type DeviceMount = 'stump' | 'avatar';

/**
 * 엔지니어 감지 장비. 원본 이미지 3장(576×576)은 같은 캔버스에 겹쳐 그려져 있다.
 * 본체 불투명 영역 원본 px 70~452, 18~482, 렌즈 중심 288, 331.
 * 위치(anchor)는 장비 아래 끝 가운데이며 오른쪽을 볼 때 기준이고, 화면 오른쪽 좌석(왼쪽을 봄)은 좌우를 뒤집는다.
 */
export const ENGINEER_DEVICE = {
  mount: 'stump' as DeviceMount,
  scale: 0.095,
  origin: { x: 261 / 576, y: 482 / 576 },
  /** 렌즈 중심 (원본 px). 불빛을 렌즈에 맞춰 키운다. */
  lens: { x: 288, y: 331 },
  /** 그루터기 원점 기준. 득표 수·이름표를 가리지 않도록 오른쪽 아래 옆면에 반쯤 걸친다. */
  stumpAnchor: { x: STUMP_BOUNDS.right - 8, y: STUMP_BOUNDS.bottom },
  /** 캐릭터 발 기준. 바라보는 쪽 발치 옆. */
  avatarAnchor: { x: CHARACTER_BOUNDS.right + 6, y: 2 },
  /** 좌석 번호별 추가 오프셋 (월드 px, 뒤집지 않음). */
  seatAnchors: {} as Partial<Record<number, { x: number; y: number }>>,
  /** 불빛 크기 (본체 대비 배율)와 밝기. */
  glowScale: 1.3,
  glowAlpha: 0.9,
  /** 파란 불빛이 깜빡이는 반주기와 가장 어두울 때의 램프 밝기. */
  blinkMs: 520,
  blinkMinAlpha: 0.25,
  /** 위에서 떨어지는 높이(월드 px)와 시간. */
  dropHeight: 36,
  dropMs: 480,
  fadeOutMs: 350,
};
/**
 * 밤 연출. 낮 배경 위에 달빛 막을 덮고, 가로등(배경 이미지 속 위치)에 빛을 더한다.
 * 빛은 반투명 타원을 겹쳐 그린 가산 합성으로 방사형 그라데이션을 흉내 낸다.
 */
export const NIGHT = {
  shadeAlpha: 0.62,
  fadeMs: 900,
  lantern: { x: 591, y: 72, width: 220, height: 220, alpha: 0.07 },
  glowSteps: 8,
};
/** 캐릭터와 그루터기(이름표 포함) 사이 최소 간격. */
export const SEAT_GAP = 16;
/** 그루터기 윗부분과 이름표 사이 간격. */
export const NAME_PLATE_GAP = 4;
export const NAME_PLATE_SHADOW = 3;
/** 시장 이름표에서 이름 오른쪽에 붙는 별. radius는 꼭짓점까지, gap은 이름과의 간격. */
export const MAYOR_STAR = { radius: 11, innerRatio: 0.45, gap: 5, outline: 2 };
/**
 * 화면 오른쪽 위의 페이즈 남은 시간. 시계 아이콘과 m:ss를 보여 준다.
 * 크기는 월드 px이며, top·right는 화면에 보이는 영역의 위·오른쪽 끝 기준이다.
 */
export const PHASE_CLOCK = {
  top: 16,
  right: 16,
  paddingX: 18,
  paddingY: 6,
  radius: 14,
  shadow: 4,
  outline: 3,
  fontSize: 30,
  iconRadius: 12,
  iconGap: 10,
  /** 숫자 폭이 달라도 판 크기가 흔들리지 않도록 이 문자열 폭만큼 자리를 잡는다. */
  sampleText: '00:00',
  /** 이 값(초) 이하로 남으면 위험 색으로 바뀐다. */
  urgentAt: 10,
  /** 시계 왼쪽에 적는 페이즈 이름의 글자 크기와 시계 아이콘과의 간격. */
  phaseFontSize: 24,
  phaseGap: 14,
};
/** 타이머 판에 적는 페이즈 이름. */
export const PHASE_NAMES: Record<Phase, string> = {
  LOBBY: '대기',
  ROLE_REVEAL: '직업 확인',
  MAYOR_ELECTION: '시장 선거',
  MAYOR_RESULT: '시장 발표',
  MAYOR_SUCCESSION: '시장 승계',
  MAYOR_SUCCESSION_RESULT: '시장 승계',
  WOLF_VOTE: '늑대 투표',
  NIGHT_ABILITY: '능력 사용',
  NIGHT_RESULT: '밤 결과',
  HUNTER: '사냥꾼',
  HUNTER_RESULT: '사냥꾼 결과',
  DICTATOR: '독재자',
  DICTATOR_RESULT: '독재자 결과',
  DAY_ANNOUNCE: '아침 소식',
  DAY: '낮',
  VOTE_RESULT: '투표 결과',
  GAME_OVER: '게임 종료',
};
/** 결과를 보여 주는 페이즈. 연출이 끝난 뒤에도 페이즈가 끝날 때까지 타이머를 숨긴다. */
export const CLOCK_HIDDEN_PHASES: ReadonlySet<Phase> = new Set([
  'MAYOR_RESULT',
  'MAYOR_SUCCESSION_RESULT',
  'NIGHT_RESULT',
  'HUNTER_RESULT',
  'DICTATOR_RESULT',
  'VOTE_RESULT',
]);
/** 페이즈가 시작될 때 알림창으로 띄우는 문구. */
export const PHASE_START_TITLES: Partial<Record<Phase, string>> = {
  MAYOR_ELECTION: '시장 선거',
  MAYOR_SUCCESSION: '시장 승계',
  DAY: '낮 투표 시작',
  WOLF_VOTE: '늑대인간 투표',
  NIGHT_ABILITY: '능력 사용',
  HUNTER: '사냥꾼 사격',
  DICTATOR: '독재자 사격',
};
/** 페이즈 시작 알림창은 다른 알림보다 짧게 띄운다. */
export const PHASE_START_AUTO_CLOSE_MS = 2000;
/**
 * 화면 오른쪽 위 끝, 타이머 오른쪽에 놓는 설정(톱니바퀴) 버튼. 판 모양은 타이머(PHASE_CLOCK)를 따르며
 * 타이머와 높이가 같은 정사각형이다. gap은 타이머와의 간격이며, 타이머가 숨어 있어도 같은 자리를 지킨다.
 */
export const SETTINGS_BUTTON = {
  gap: 12,
  /** 톱니바퀴 바깥 지름(월드 px). */
  iconSize: 28,
  /** 톱니 수와, 바깥 지름 대비 톱니 뿌리·가운데 구멍의 지름 비율. */
  teeth: 8,
  rootRatio: 0.74,
  holeRatio: 0.3,
  /** 누르는 동안의 크기 배율. */
  pressedScale: 0.94,
};
/**
 * 중앙 알림창. 크기는 월드 px이며 높이는 내용에 맞춰 늘어난다.
 * 기본적으로 autoCloseMs 뒤에 닫히고, 그 전에 화면을 누르면 바로 닫힌다.
 */
export const ANNOUNCEMENT = {
  width: 620,
  minHeight: 280,
  padding: 48,
  radius: 28,
  shadow: 10,
  outline: 4,
  /** 제목·캐릭터·강조 문구 사이 간격. */
  gap: 28,
  backdropAlpha: 0.35,
  characterScale: 0.9,
  /** 캐릭터 발밑 그림자 타원. */
  characterShadow: { width: 120, height: 26, alpha: 0.18 },
  iconSize: 68,
  iconGap: 16,
  titleFontSize: 40,
  messageFontSize: 26,
  labelFontSize: 52,
  autoCloseMs: 3000,
  showMs: 320,
  hideMs: 200,
};
/**
 * NIGHT_RESULT·VOTE_RESULT 사망 연출. 사망자에게 카메라를 당겨 원인별 효과를 보여 주고,
 * 캐릭터가 쓰러지면 카메라를 되돌린 뒤 진영 알림창을 띄운다.
 * 치료 연출도 같은 카메라 움직임을 쓴다.
 */
export const DEATH_SCENE = {
  /** 기본 zoom 대비 확대 배율. */
  zoom: 1.8,
  focusMs: 700,
  returnMs: 600,
  /** 쓰러진 뒤 카메라를 되돌리기 전까지 머무는 시간. */
  holdMs: 500,
  /** 기울어지며 넘어지는 시간과 바닥에 닿은 뒤 출렁이는 시간. */
  tipMs: 200,
  settleMs: 260,
  tipAngle: 24,
};
/**
 * 사격 결과 연출. 카메라를 당기지 않고 제자리에서 사격 → 피격 → 쓰러짐을 보여 준 뒤,
 * 사격자가 총을 내려놓고 (이미 죽은 사냥꾼이면) 쓰러진다.
 * 독재자가 시민을 쐈으면 총을 내려놓는 대신 손에서 총이 터지고 쓰러진다.
 */
export const SHOT_SCENE = {
  /** 대상을 겨눈 채 쏘기 전까지 머무는 시간. */
  aimHoldMs: 700,
  /** 반동으로 총구가 들리는 각도(라디안)와 뒤로 밀리는 거리(월드 px). */
  recoilAngle: 0.35,
  recoilKickback: 6,
  recoilMs: 90,
  recoilReturnMs: 280,
  /** 총이 나타나거나 사라지는 시간. */
  weaponFadeMs: 200,
  /** 쓰러진 뒤 다음 동작까지 머무는 시간. */
  holdMs: 400,
};
/**
 * 독재자 시장 취임: 사격을 마치고 잠시 뒤 독재자 주위에 금빛이 차오르고 별가루가 솟으며,
 * 빛이 다 차오르면 이름표에 시장 별이 튀어나오듯 뜬다. 크기는 월드 px.
 */
export const MAYOR_INAUGURATION = {
  /** 사격 연출을 마친 뒤 효과를 시작하기까지 더 기다리는 시간. */
  delayMs: 500,
  glow: { width: 170, height: 210, alpha: 0.09, steps: 8 },
  glowInMs: 400,
  /** 빛이 밝아졌다 어두워지기를 반복하는 주기와 최저 밝기. */
  pulseMs: 500,
  pulseAlpha: 0.65,
  /** 효과를 시작하고 이름표에 별을 띄우기까지의 시간. */
  starAtMs: 900,
  durationMs: 1500,
  glowOutMs: 400,
  /** 별 텍스처 한 변 (원본 px). 확대해도 흐려지지 않도록 크게 그리고 줄여서 쓴다. */
  textureSize: 64,
  frequency: 60,
  lifespan: { min: 700, max: 1100 },
  scale: { start: 0.32, end: 0.1 },
  speedY: { min: -120, max: -50 },
  speedX: { min: -20, max: 20 },
  /** 캐릭터 몸통 기준 별가루가 생기는 영역. */
  zone: { width: 90, height: 100 },
  /** 이름표 별이 뜰 때 커졌다 돌아오는 배율과 시간. */
  starPopScale: 1.8,
  starPopMs: 400,
};
/** 총상: 몸에 번쩍이는 피격 자국이 터지고 핏방울이 튀며 화면이 흔들린다. */
export const GUNSHOT = {
  /** 별 모양 피격 자국의 꼭짓점 수와 바깥·안쪽 반지름. */
  burst: { points: 8, outer: 30, inner: 13, outline: 3 },
  burstMs: 110,
  burstHoldMs: 120,
  burstFadeMs: 220,
  /** 핏방울. */
  particles: {
    count: 14,
    speed: { min: 120, max: 260 },
    scale: { start: 0.22, end: 0.08 },
    alpha: { start: 1, end: 1 },
    lifespan: { min: 350, max: 600 },
    gravityY: 700,
  },
  shakeMs: 260,
  shakeIntensity: 0.008,
};
/** 독재자 역효과: 시민을 쏘거나 시간 내 쏘지 않으면 손에 든 권총이 터지며 화약 연기가 피어오른다. */
export const BACKFIRE = {
  burst: { points: 10, outer: 36, inner: 17, outline: 3 },
  burstMs: 120,
  burstHoldMs: 160,
  burstFadeMs: 260,
  /** 화약 연기. 위로 떠오르며 퍼지다 흐려진다. */
  particles: {
    count: 12,
    speed: { min: 30, max: 100 },
    scale: { start: 0.3, end: 0.65 },
    alpha: { start: 0.9, end: 0 },
    lifespan: { min: 500, max: 800 },
    gravityY: -140,
  },
  shakeMs: 320,
  shakeIntensity: 0.012,
};
/** 늑대 발톱: 캐릭터를 대각선으로 가르는 자국. 하얀 늑대는 흰 자국을 남긴다. */
export const CLAW = {
  count: 3,
  length: 80,
  width: 8,
  /** 자국 사이 간격. */
  spacing: 18,
  outline: 2.5,
  slashMs: 110,
  staggerMs: 70,
  holdMs: 300,
  fadeMs: 300,
};
/**
 * 암살자 단검: 회색 칼날 자국 하나가 캐릭터를 길고 가늘게 빠르게 가르고, 잿빛 파편이 흩날린다.
 * 크기는 월드 px.
 */
export const DAGGER = {
  length: 120,
  width: 6,
  outline: 2.5,
  slashMs: 90,
  shakeIntensity: 0.003,
  particles: {
    count: 14,
    speed: { min: 60, max: 180 },
    scale: { start: 0.16, end: 0.04 },
    alpha: { start: 1, end: 0 },
    lifespan: { min: 300, max: 550 },
    gravityY: 220,
  },
  holdMs: 350,
  fadeMs: 300,
};
/** 죽음의 물약: 캐릭터 몸에서 독 거품이 피어오른다. */
export const BUBBLES = {
  /** 거품 텍스처 반지름 (원본 px). 확대해도 흐려지지 않도록 크게 그리고 줄여서 쓴다. */
  textureRadius: 32,
  durationMs: 1300,
  frequency: 30,
  lifespan: { min: 600, max: 1000 },
  scale: { start: 0.18, end: 0.42 },
  speedY: { min: -150, max: -60 },
  speedX: { min: -24, max: 24 },
  /** 캐릭터 몸통 기준 거품이 생기는 영역. */
  zone: { width: 70, height: 80 },
};
/**
 * 치료(의사 치료·회복의 물약): 캐릭터가 초록빛에 감싸이고 십자 빛 조각이 피어오른다.
 * 빛은 밤 가로등처럼 반투명 타원을 가산 합성으로 겹쳐 그린다.
 */
export const HEAL = {
  glow: { width: 150, height: 190, alpha: 0.09, steps: 8 },
  glowInMs: 350,
  /** 빛이 밝아졌다 어두워지기를 반복하는 주기와 최저 밝기. */
  pulseMs: 450,
  pulseAlpha: 0.6,
  glowOutMs: 400,
  /** 십자 텍스처 한 변 (원본 px). 확대해도 흐려지지 않도록 크게 그리고 줄여서 쓴다. */
  textureSize: 64,
  durationMs: 1400,
  frequency: 70,
  lifespan: { min: 700, max: 1100 },
  scale: { start: 0.32, end: 0.12 },
  speedY: { min: -110, max: -50 },
  speedX: { min: -16, max: 16 },
  /** 캐릭터 몸통 기준 빛 조각이 생기는 영역. */
  zone: { width: 80, height: 90 },
};
/**
 * 낮 투표 처형: 사방에서 X 표시 투표용지가 날아와 몸에 모이고, 붉은 X 낙인이 내리찍힌다.
 * 크기는 월드 px.
 */
export const VERDICT = {
  ballotCount: 7,
  /** 투표용지가 날아오기 시작하는 거리. */
  ballotDistance: 230,
  ballot: { width: 26, height: 32, radius: 4, outline: 2.5, markWidth: 3.5 },
  /** 투표용지 텍스처 배율. 확대해도 흐려지지 않도록 크게 그리고 줄여서 쓴다. */
  textureScale: 4,
  /** 투표용지가 모이는 몸통 영역. */
  pile: { width: 44, height: 56 },
  flyMs: 380,
  staggerMs: 70,
  stamp: { size: 76, width: 14, outline: 4 },
  /** 낙인이 내려찍히기 전 시작 배율. */
  stampFromScale: 2.6,
  stampMs: 200,
  shakeMs: 220,
  shakeIntensity: 0.007,
  holdMs: 450,
  fadeMs: 300,
};
/** 마법사 번개:하늘에서 머리 위로 내리치는 지그재그 번개가 몇 번 깜빡인다. */
export const LIGHTNING = {
  height: 420,
  segments: 9,
  jitter: 26,
  flickers: 3,
  flickerMs: 70,
  gapMs: 50,
  glowWidth: 22,
  outlineWidth: 11,
  coreWidth: 5,
  shakeMs: 260,
  shakeIntensity: 0.008,
  flashMs: 160,
};
/**
 * 마법사 보호 공지: 누구인지 밝히지 않도록 마을 전체에서 연출한다.
 * 공격 종류가 드러나지 않게 붉은 섬광으로만 공격을 보여 주고, 섬광이 부딪힌 자리에서 파란 결계가 물결처럼 퍼진 뒤
 * 별가루로 부서진다. 크기는 월드 px.
 */
export const WIZARD_SHIELD = {
  flash: { alpha: 0.45, inMs: 150, outMs: 350 },
  shakeIntensity: 0.006,
  /** 섬광이 부딪히는 자리. 월드 가운데에서 이만큼 안쪽으로 흩는다. */
  impactJitter: { x: 160, y: 80 },
  shadeAlpha: 0.14,
  /** 결계 육각형 한 변 길이와 선 두께(바깥 번짐·가운데 선). */
  hex: {
    radius: 46,
    glowWidth: 8,
    glowAlpha: 0.14,
    lineWidth: 2,
    lineAlpha: 0.55,
  },
  /** 충돌 지점에서 퍼지는 물결 고리. */
  ripple: { lineWidth: 28, alpha: 0.6 },
  spreadMs: 450,
  /** 결계가 밝아졌다 어두워지기를 반복하는 주기와 최저 밝기. */
  pulseMs: 250,
  pulseAlpha: 0.6,
  holdMs: 500,
  /** 별가루 텍스처 한 변 (원본 px). */
  textureSize: 48,
  shatterMs: 300,
  particles: {
    count: 90,
    speed: { min: 30, max: 120 },
    scale: { start: 0.45, end: 0.1 },
    lifespan: { min: 500, max: 900 },
    gravityY: -40,
  },
};
/**
 * 검은 늑대 감염 공지: 누구인지 밝히지 않도록 마을 전체에 붉은 안개가 깔렸다가 걷힌다.
 * 안개 덩어리는 반투명 타원을 겹쳐 그리고, 공터 높이 띠 안에 흩어 놓아 천천히 옆으로 흐르게 한다. 크기는 월드 px.
 */
export const INFECTION = {
  shadeAlpha: 0.28,
  puffCount: 9,
  puff: { width: 420, height: 150, alpha: 0.07, steps: 6 },
  /** 안개 덩어리가 놓이는 세로 범위. */
  band: { top: 260, bottom: 860 },
  /** 안개 덩어리가 연출 동안 옆으로 흐르는 최대 거리. */
  drift: 80,
  fadeInMs: 600,
  holdMs: 800,
  fadeOutMs: 600,
};
/**
 * 밀고자 공개: 하늘에서 대상에게 가로등빛 기둥이 내리쬐고 발밑에 빛 웅덩이가 생긴다.
 * 빛이 다 밝아지면 대상 머리 위에 직업 표시를 띄운다. 크기는 월드 px.
 */
export const REVEAL = {
  /** 빛기둥 윗변·아랫변 너비와 캐릭터 머리 위로 뻗는 높이. */
  beam: { topWidth: 40, bottomWidth: 130, height: 320, alpha: 0.07, steps: 6 },
  pool: { width: 150, height: 40, alpha: 0.12, steps: 5 },
  inMs: 350,
  /** 빛이 밝아졌다 어두워지기를 반복하는 주기와 최저 밝기. */
  pulseMs: 500,
  pulseAlpha: 0.7,
  holdMs: 1000,
  outMs: 350,
};
/** 엔지니어 감지 결과: 대상에게 카메라를 당긴 채 장비가 떨어진 뒤, 불빛을 볼 수 있도록 머무는 시간. */
export const ENGINEER_SCENE = {
  holdMs: 1500,
};
/**
 * 탐정 공개: 탐정에게 카메라를 당겨 머리 위에 돋보기를 띄운 뒤, 용의자에게 한 명씩 카메라를 옮기며 팻말을 붙인다.
 * 알림창은 띄우지 않는다.
 */
export const DETECTIVE_SCENE = {
  /** 돋보기가 다 뜬 뒤 첫 용의자로 넘어가기 전까지 머무는 시간. */
  markHoldMs: 600,
  /** 확대한 채로 다음 용의자에게 카메라를 옮기는 시간. */
  panMs: 550,
  /** 카메라가 용의자에게 닿은 뒤 팻말이 날아오기 전까지 기다리는 시간. */
  signDelayMs: 60,
  /** 팻말이 붙은 뒤 다음으로 넘어가기 전까지 머무는 시간. */
  signHoldMs: 600,
};

/** 별 모양 자국 + 파티클 효과(총상·역효과)가 끝날 때까지 걸리는 시간. */
function impactMs({
  burstMs,
  burstHoldMs,
  burstFadeMs,
  particles,
}: typeof GUNSHOT | typeof BACKFIRE) {
  return burstMs + burstHoldMs + burstFadeMs + particles.lifespan.max;
}

/** 사망 원인별 효과(playDeathEffect)가 끝날 때까지 걸리는 시간. 효과가 없는 원인은 0. */
export function deathEffectMs(cause: DeathCause) {
  switch (cause) {
    case 'WOLF_ATTACK':
    case 'WHITE_WOLF_ATTACK':
      return (
        CLAW.slashMs +
        CLAW.staggerMs * (CLAW.count - 1) +
        CLAW.holdMs +
        CLAW.fadeMs
      );
    case 'ASSASSIN_ATTACK':
      return DAGGER.slashMs + DAGGER.holdMs + DAGGER.fadeMs;
    case 'DEATH_POTION':
      return BUBBLES.durationMs + BUBBLES.lifespan.max;
    case 'DAY_VOTE':
      return (
        VERDICT.staggerMs * (VERDICT.ballotCount - 1) +
        VERDICT.flyMs +
        VERDICT.stampMs +
        VERDICT.holdMs +
        VERDICT.fadeMs
      );
    case 'HUNTER_SHOT':
    case 'DICTATOR_SHOT':
      return impactMs(GUNSHOT);
    case 'DICTATOR_BACKFIRE':
      return impactMs(BACKFIRE);
    case 'WIZARD_GUESS':
    case 'WIZARD_BACKFIRE':
      return LIGHTNING.flickers * (LIGHTNING.flickerMs + LIGHTNING.gapMs);
    default:
      return 0;
  }
}

/** 알림창이 떠서 자동으로 닫힐 때까지 걸리는 시간. 닫히는 연출까지 포함한다. */
export const ANNOUNCEMENT_TOTAL_MS =
  ANNOUNCEMENT.autoCloseMs + ANNOUNCEMENT.hideMs;

/** 카메라를 당겨 보여 주는 연출의 확대·머무름·복귀 시간. */
const FOCUS_FRAME_MS =
  DEATH_SCENE.focusMs + DEATH_SCENE.holdMs + DEATH_SCENE.returnMs;

/** 치료 1명의 연출 시간(playHeal). */
export const HEAL_SCENE_MS =
  FOCUS_FRAME_MS + HEAL.durationMs + HEAL.lifespan.max;

/**
 * 사망 1명의 연출 시간(playDeath). 사냥꾼은 쓰러지는 대신 총을 들고 진영 알림도 없다.
 * 블라인드 모드(team이 null)면 진영 알림이 없다.
 * reducedMotion이면 카메라·효과를 건너뛰므로 이보다 짧다.
 */
export function deathSceneMs({ cause, team, isHunter }: PublicDeath) {
  const pose = isHunter
    ? SHOT_SCENE.weaponFadeMs
    : DEATH_SCENE.tipMs + DEATH_SCENE.settleMs;
  const announce = !isHunter && team ? ANNOUNCEMENT_TOTAL_MS : 0;
  return FOCUS_FRAME_MS + deathEffectMs(cause) + pose + announce;
}

/**
 * NIGHT_RESULT 연출 전체 시간. 치료(고유 인원)와 사망을 모두 차례로 보여 준다.
 * 사용자가 알림창을 눌러 일찍 닫으면 이보다 짧아질 수 있으므로 상한으로 쓴다.
 */
export function nightResultSceneMs({
  lastNightDeaths,
  protectedId,
  healedIds,
}: PublicNightResult) {
  const savedCount = new Set(
    protectedId ? [protectedId, ...healedIds] : healedIds,
  ).size;
  const deathsMs = lastNightDeaths.reduce(
    (sum, death) => sum + deathSceneMs(death),
    0,
  );
  return savedCount * HEAL_SCENE_MS + deathsMs;
}

/**
 * VOTE_RESULT 연출 전체 시간. 처형자가 있으면 사망 연출, 없으면 "아무도 처형되지 않았습니다" 알림창이 뜬다.
 * 사용자가 알림창을 눌러 일찍 닫으면 이보다 짧아질 수 있으므로 상한으로 쓴다.
 */
export function voteResultSceneMs({ killed }: PublicVoteResult) {
  return killed ? deathSceneMs(killed) : ANNOUNCEMENT_TOTAL_MS;
}

/** 독재자 시장 취임 연출 시간. 잠시 기다린 뒤 금빛 효과(도중에 이름표 별이 뜬다)가 끝나고 머문다. */
export const MAYOR_INAUGURATION_SCENE_MS =
  MAYOR_INAUGURATION.delayMs +
  MAYOR_INAUGURATION.durationMs +
  Math.max(MAYOR_INAUGURATION.lifespan.max, MAYOR_INAUGURATION.glowOutMs) +
  SHOT_SCENE.holdMs;

/**
 * HUNTER_RESULT / DICTATOR_RESULT 연출 전체 시간(playShotResult).
 * 겨눔 → 발사와 피격(동시) → 머무름 → 사격자 정리 → 머무름 → (독재자 사격 성공 시) 시장 취임 → 사망자 진영 알림 순서다.
 * 사격하지 않았으면 발사와 피격은 없다.
 * 사격자 정리는 역효과면 총이 터지고 쓰러지며, 아니면 총을 내려놓고 사냥꾼만 쓰러진다(독재자는 살아 있다).
 * 진영 알림은 블라인드 모드(team이 null)와 사격자 본인(역효과), 독재자에게 맞은 사냥꾼에게는 없다.
 * reducedMotion이면 사격 연출을 건너뛰므로 이보다 짧다.
 */
export function shotResultSceneMs(
  { shooterId, targetId, deaths }: PublicShotResult,
  phase: Phase,
) {
  const backfire = deaths.find(({ playerId }) => playerId === shooterId);
  const hits = deaths.filter(({ playerId }) => playerId !== shooterId);
  const collapseMs = DEATH_SCENE.tipMs + DEATH_SCENE.settleMs;

  // 발사 반동과 피격자의 효과·쓰러짐은 동시에 진행되므로 가장 긴 쪽만 센다.
  // 독재자에게 맞은 사냥꾼은 쓰러지는 대신 장총을 든다.
  const fireMs = targetId
    ? Math.max(
        SHOT_SCENE.recoilMs + SHOT_SCENE.recoilReturnMs,
        ...hits.map(
          ({ cause, isHunter }) =>
            deathEffectMs(cause) +
            (isHunter ? SHOT_SCENE.weaponFadeMs : collapseMs),
        ),
      )
    : 0;
  const shooterMs = backfire
    ? deathEffectMs(backfire.cause) + collapseMs
    : SHOT_SCENE.weaponFadeMs +
      (SHOT_RESULT_WEAPONS[phase] === 'hunterGun' ? collapseMs : 0);
  // 독재자가 시민이 아닌 대상을 쏘면(역효과 없음) 시장이 된다.
  const inaugurationMs =
    phase === 'DICTATOR_RESULT' && targetId && !backfire
      ? MAYOR_INAUGURATION_SCENE_MS
      : 0;
  const announceMs =
    hits.filter(({ team, isHunter }) => team && !isHunter).length *
    ANNOUNCEMENT_TOTAL_MS;

  return (
    SHOT_SCENE.aimHoldMs +
    fireMs +
    SHOT_SCENE.holdMs +
    shooterMs +
    SHOT_SCENE.holdMs +
    inaugurationMs +
    announceMs
  );
}

/** 마법사 보호 공지 연출 시간. 섬광 → 결계 퍼짐 → 머무름 → 별가루로 부서진 뒤 알림창이 뜬다. */
export const WIZARD_SHIELD_SCENE_MS =
  WIZARD_SHIELD.flash.inMs +
  WIZARD_SHIELD.spreadMs +
  WIZARD_SHIELD.holdMs +
  Math.max(WIZARD_SHIELD.shatterMs, WIZARD_SHIELD.particles.lifespan.max) +
  ANNOUNCEMENT_TOTAL_MS;

/** 감염 공지 연출 시간. 안개가 깔렸다 걷힌 뒤 알림창이 뜬다. */
export const INFECTION_SCENE_MS =
  INFECTION.fadeInMs +
  INFECTION.holdMs +
  INFECTION.fadeOutMs +
  ANNOUNCEMENT_TOTAL_MS;

/** 밀고자 공개 1건의 연출 시간. 카메라를 당겨 빛기둥을 보여 주고, 되돌린 뒤 진영·직업 알림창이 뜬다. */
export const INFORMANT_SCENE_MS =
  FOCUS_FRAME_MS +
  REVEAL.inMs +
  REVEAL.holdMs +
  REVEAL.outMs +
  ANNOUNCEMENT_TOTAL_MS;

/** 엔지니어 감지 결과 연출 시간. 카메라를 당겨 장비가 떨어지는 모습을 보여 주고 되돌린다. 알림창은 띄우지 않는다. */
export const ENGINEER_SCENE_MS =
  DEATH_SCENE.focusMs +
  ENGINEER_DEVICE.dropMs +
  ENGINEER_SCENE.holdMs +
  DEATH_SCENE.returnMs;

/** 용의자 1명의 연출 시간. 카메라를 옮기고 팻말이 날아와 붙은 뒤 머문다. */
const SUSPECT_SCENE_MS =
  DETECTIVE_SCENE.panMs +
  DETECTIVE_SCENE.signDelayMs +
  SUSPECT_SIGN.slapInMs +
  SUSPECT_SIGN.squashMs * 2 +
  DETECTIVE_SCENE.signHoldMs;

/**
 * 탐정 공개 1건의 연출 시간. 탐정에게 카메라를 당겨 돋보기를 띄우고, 용의자에게 차례로 팻말을 붙인 뒤 카메라를 되돌린다.
 * 용의자가 2명이면 5,460ms, 1명이면 3,930ms다. 서버는 용의자 수와 관계없이 1건당 5,500ms를 잡는다.
 */
export function detectiveSceneMs({ suspectIds }: DetectiveReveal) {
  return (
    DEATH_SCENE.focusMs +
    DETECTIVE_MARK.popMs +
    DETECTIVE_SCENE.markHoldMs +
    suspectIds.length * SUSPECT_SCENE_MS +
    DEATH_SCENE.returnMs
  );
}

/**
 * DAY_ANNOUNCE 연출 전체 시간. 마법사 보호 → 감염 공지 → 밀고자 공개(차례로) → 엔지니어 감지 결과 → 탐정 공개(차례로) 순서다.
 * 엔지니어 장비는 게임당 하나뿐이다.
 * 사용자가 알림창을 눌러 일찍 닫으면 이보다 짧아질 수 있으므로 상한으로 쓴다.
 * reducedMotion이면 카메라·효과를 건너뛰므로 이보다 짧다.
 */
export function dayAnnounceSceneMs({
  wizardShieldNotice,
  infectionNotice,
  informantReveals,
  engineerDetections,
  detectiveReveals,
}: {
  wizardShieldNotice: boolean;
  infectionNotice: boolean;
  informantReveals: InformantReveal[];
  engineerDetections: EngineerDetection[];
  detectiveReveals: DetectiveReveal[];
}) {
  return (
    (wizardShieldNotice ? WIZARD_SHIELD_SCENE_MS : 0) +
    (infectionNotice ? INFECTION_SCENE_MS : 0) +
    informantReveals.length * INFORMANT_SCENE_MS +
    (engineerDetections.length > 0 ? ENGINEER_SCENE_MS : 0) +
    detectiveReveals.reduce((sum, reveal) => sum + detectiveSceneMs(reveal), 0)
  );
}

/** 배경음 음량 (0~1). 효과음(1)이 묻히지 않도록 낮춘다. */
export const BGM_VOLUME = 0.35;
