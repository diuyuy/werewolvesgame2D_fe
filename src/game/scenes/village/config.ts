import type { CloakColor } from '@/components/PlayerAvatar';
import type { Phase, RoleId, Team } from '@/types/types';
import Phaser from 'phaser';
import type { Rect } from './layout';

/** 좌석 번호별 망토 색. */
export const SEAT_CLOAKS: CloakColor[] = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
  'orange',
  'pink',
  'sky',
  'teal',
  'lime',
  'brown',
  'gray',
  'black',
  'white',
];

/** 공터(흙바닥) 중심과 캐릭터가 놓이는 타원 반지름 (월드 좌표). */
export const CLEARING = { x: 830, y: 500 };
export const CHARACTER_RING = { rx: 440, ry: 165 };

export const CHARACTER_SCALE = 0.5;
export const STUMP_SCALE = 0.6;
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
/** 선택된 그루터기 바닥에 깔리는 불빛 타원 (월드 px). */
export const SELECTION_RING = { width: 120, height: 36 };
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
} as const satisfies Partial<Record<RoleId, string>>;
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
 * 왼쪽에 2열 격자로 놓이는 진영·직업 아이콘 목록과, 아이콘을 누르면 오른쪽에 뜨는 설명 팝오버 (월드 px).
 * 열마다 위에서 아래로 최대 rows개씩 채운다.
 */
export const ROLE_LIST = {
  left: 16,
  size: 52,
  iconSize: 32,
  gap: 8,
  rows: 8,
  /** 진영 아이콘 오른쪽 위 인원 수 뱃지. notch는 아이콘과 뱃지 사이를 파낸 테두리 두께. */
  countBadge: { radius: 12, notch: 3, fontSize: 18 },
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
  stumpAnchor: { x: STUMP_BOUNDS.right - 10, y: STUMP_BOUNDS.bottom },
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
export const SEAT_GAP = 10;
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
};
/**
 * 방장에게만 타이머 왼쪽에 보이는 "로비로" 버튼. 판 모양·글자 크기는 타이머(PHASE_CLOCK)를 따른다.
 * gap은 타이머 자리와의 간격이며, 타이머가 숨어 있어도 같은 자리를 지킨다.
 */
export const LOBBY_BUTTON = {
  gap: 12,
  label: '로비로',
  /** 되돌아가기 화살표 아이콘 한 변(월드 px). */
  iconSize: 24,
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
/** 독재자 역효과: 시민을 쏘면 손에 든 권총이 터지며 화약 연기가 피어오른다. */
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
