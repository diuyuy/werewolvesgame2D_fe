# Werewolves Game 2D — Frontend

> 웹 브라우저에서 실시간으로 즐기는 늑대인간(마피아) 게임의 클라이언트

![alt text](docs/screenshot.png)

| 항목          | 내용                                                                 |
| ------------- | -------------------------------------------------------------------- |
| 백엔드 저장소 | [werewolvesgame2D_be](https://github.com/diuyuy/werewolvesgame2D_be) |
| 개발 기간     | 2026.10~2026.11                                                      |
| 개발 인원     | 1인 개발                                                             |

<br>

## 목차

1. [프로젝트 소개](#프로젝트-소개)
2. [주요 기능](#주요-기능)
3. [기술 스택](#기술-스택)
4. [아키텍처](#아키텍처)
5. [기술적 도전과 해결](#기술적-도전과-해결)
6. [시작하기](#시작하기)

<br>

## 프로젝트 소개

여러 사람이 모여 플레이하는 실시간 멀티플레이 늑대인간 게임입니다.
플레이어는 **시민 / 늑대인간 / 독립** 진영 중 하나에 무작위로 배정되고, 밤에는 능력을 쓰고 낮에는 토론과 투표로 상대 진영을 찾아내 제거합니다.

이 저장소는 게임 클라이언트이며 아래 원칙을 따릅니다.

- 게임 규칙은 서버가 판정합니다. 클라이언트는 입력을 보내고 서버가 보낸 상태를 그리는 역할만 맡습니다.
- 로비·투표·능력 컨트롤 같은 조작 UI는 React로, 마을과 캐릭터, 밤·처형·사격 연출은 Phaser 캔버스로 나눠 그립니다.
- 같은 결과를 모든 플레이어가 같은 연출로 보도록, 화면은 서버 상태만으로 다시 그릴 수 있게 만들었습니다. 새로고침하거나 재접속해도 진행 중인 게임 화면을 그대로 복원합니다.
- PC와 모바일 모두에서 플레이할 수 있도록 반응형으로 구성했고, 홈 화면에 설치해 전체 화면으로 실행할 수 있습니다(PWA).

<br>

## 주요 기능

### 로비 / 방 관리

- 닉네임 입력 후 세션 토큰을 발급받아 접속합니다. 새로고침하거나 연결이 끊겨도 진행 중인 게임에 복귀합니다.
- 방 생성(제목, 최대 인원, 공개/비공개, 비밀번호), 방 목록 조회와 입장, 준비 상태 토글, 강퇴
- **방장 게임 설정**
  - 진영별 인원 수(시민 / 늑대인간 / 독립)
  - 사용할 직업 선택(모든 직업은 게임당 최대 1명)
  - 페이즈별 제한 시간(시장 선거, 늑대 투표, 능력 사용, 낮, 시장 승계)
  - 서버가 설정의 유효성(인원 합계, 진영 제약, 직업 수 상한)을 검증합니다.
- 게임이 끝나면 같은 방의 로비로 돌아갑니다.

### 게임 진행

- **시장 선거**: 게임 시작 시 시장을 선출합니다. 시장은 낮 투표에서 1.5표를 행사합니다.
- **밤**: 늑대인간 투표가 끝나면 모든 직업이 능력을 사용합니다.
- **밤 결과**: 보호, 치료, 감염,암살 등의 상호작용을 정해진 순서대로 판정합니다.
- **낮**: 토론과 투표를 한 페이즈에서 동시에 진행합니다. 낮 투표에서 과반수 이상 득표자는 사망합니다.
- **특수 페이즈**: 사냥꾼과 독재자의 사격, 시장이 죽었을 때 후임을 지명하는 시장 승계
- **사망 정보**: 죽은 플레이어의 진영만 공개하고 직업은 숨깁니다. 게임이 끝나면 모든 플레이어의 직업을 공개합니다.

### 직업 시스템

| 구분                 | 직업                                               |
| -------------------- | -------------------------------------------------- |
| 시민 전용            | 의사, 경비병, 사냥꾼, 독재자, 마녀, 탐정           |
| 늑대인간 전용        | 검은 늑대, 회색 늑대                               |
| 공용 (시민·늑대인간) | 마취사, 묘지기, 선동가, 밀고자, 엔지니어, 카우보이 |
| 독립 진영            | 하얀 늑대, 마법사, 암살자                          |

<details>
<summary>직업별 능력 요약</summary>

| 직업      | 능력                                                             |
| --------- | ---------------------------------------------------------------- |
| 의사      | 밤마다 1명을 치료해 공격으로부터 보호 (같은 대상 연속 불가)      |
| 경비병    | 밤마다 1명의 진영과 직업을 조사                                  |
| 사냥꾼    | 사망 시 1명을 사격                                               |
| 독재자    | 1회, 낮 직전에 1명을 사격하고 성공하면 시장에 취임               |
| 마녀      | 회복의 물약과 죽음의 물약을 각 1회 사용                          |
| 탐정      | 조사 대상이 그 밤 사망하면 다음 낮에 용의자 2명을 공개           |
| 검은 늑대 | 1회, 늑대 투표 대상을 죽이는 대신 늑대인간으로 감염              |
| 회색 늑대 | 이틀에 한 번, 다음 낮 투표 사망자의 진영을 "알 수 없음"으로 숨김 |
| 마취사    | 대상의 다음 날 밤 투표와 능력 사용을 차단                        |
| 묘지기    | 사망자 1명의 진영과 직업을 조사                                  |
| 선동가    | 다음 낮 투표에서 대상에게 1표를 미리 쌓아 둠                     |
| 밀고자    | 1회, 대상의 진영과 직업을 전체에 공개                            |
| 엔지니어  | 대상의 능력 사용 여부를 다음 낮에 전체에 공개                    |
| 카우보이  | 이틀에 한 번, 대상의 다음 낮 투표를 막음                         |
| 하얀 늑대 | 늑대 편으로 위장하며 이틀에 한 번 1명을 제거                     |
| 마법사    | 밤마다 자기 보호, 또는 대상의 진영이나 직업을 추측해 맞히면 처치 |
| 암살자    | 밤마다 1명을 암살                                                |

</details>

> 상세 규칙은 [기능 명세서](./reference/feature-spec.md)를 참고하세요.

<br>

## 기술 스택

| 분류            | 기술                                  | 사용 목적                                               |
| --------------- | ------------------------------------- | ------------------------------------------------------- |
| 언어 / 빌드     | TypeScript, Vite                      | 정적 타입, 빠른 개발 서버와 번들링                      |
| UI              | React 19, TailwindCSS 4, Lucide React | 로비·컨트롤·오버레이 등 DOM UI, 반응형 레이아웃, 아이콘 |
| 게임 렌더링     | Phaser 4                              | 마을 씬, 캐릭터·이펙트 연출, 카메라 연출, 배경음·효과음 |
| 실시간 통신     | Socket.io Client                      | 게임 상태 수신, 투표·능력 제출(ack 기반), 자동 재연결   |
| 서버 상태       | TanStack Query                        | 방 목록 조회, 방 생성/입장 등 REST 요청 캐싱과 무효화   |
| 클라이언트 상태 | Zustand                               | 소켓으로 받은 방·게임·채팅 상태, 세션, 음량, 토스트     |
| 폼 / 검증       | React Hook Form, Zod                  | 방 생성·입장·게임 설정 폼과 입력값 검증                 |
| 라우팅          | React Router                          | 홈 / 게임 방 / 관리자 페이지                            |
| 기타            | PWA(Web App Manifest)                 | 홈 화면 설치, 전체 화면 플레이                          |
| 코드 품질       | ESLint, Prettier                      | 린트와 코드 포맷                                        |

<br>

## 아키텍처

### 전체 구조

```mermaid
flowchart LR
    subgraph Client["브라우저"]
        direction TB
        UI["React UI<br/>(로비, 투표·능력 컨트롤, 채팅)"]
        Store["Zustand Store<br/>(room / game / chat / session)"]
        Scene["Phaser VillageScene<br/>(마을, 캐릭터, 연출)"]
        Query["TanStack Query"]
    end

    Server["게임 서버<br/>(Hono + Socket.io)"]

    Query -- "REST: 방 목록·생성·입장" --> Server
    Server -- "socket: room:state, game:state, game:private ..." --> Store
    UI -- "socket emit + ack: 투표, 능력, 채팅" --> Server
    Store --> UI
    UI -- "game.registry.set" --> Scene
    Scene -- "game.events (그루터기 클릭, 설정)" --> UI
```

- **서버가 유일한 진실 공급원**입니다. 클라이언트는 입력을 보내고, 서버가 보낸 상태를 그대로 그립니다. 게임 규칙 판정은 클라이언트에 두지 않습니다.
- **REST와 소켓의 역할을 나눴습니다.** 방 생성·입장처럼 일회성 요청은 REST(TanStack Query)로 처리하고 세션 토큰을 받습니다. 이후 방 안의 모든 상호작용은 이 토큰으로 인증한 소켓 연결로 주고받습니다.
- **DOM UI와 게임 화면을 분리했습니다.** 버튼·폼·다이얼로그처럼 접근성과 반응형이 중요한 UI는 React로, 캐릭터와 연출은 Phaser 캔버스로 그립니다.

### 디렉터리 구조

```
src/
├── apis/          # REST API 요청 (방 목록·생성·입장, 관리자)
├── app/           # 페이지와 화면 단위 컴포넌트
│   ├── home/      #   홈: 방 목록, 방 생성/코드로 입장 폼
│   ├── games/     #   게임 방: 로비, 게임 화면, 투표·능력 컨트롤
│   └── admin/     #   관리자 페이지
├── components/    # 공용 UI 컴포넌트 (Button, Card, Toast ...)
├── game/          # Phaser 게임
│   ├── bridge.ts  #   React ↔ Phaser 연결 규약 (registry 키, 이벤트)
│   └── scenes/village/  # 마을 씬과 게임 오브젝트·이펙트
├── socket/        # 소켓 클라이언트, 이벤트 리스너, emit 래퍼, 에러 메시지
├── stores/        # Zustand 스토어
├── router/        # 라우트 정의
├── lib/ hooks/ constants/
└── types/         # 게임 도메인 타입, 소켓 이벤트 타입
```

### 실시간 상태 흐름

```mermaid
sequenceDiagram
    participant S as 게임 서버
    participant L as socket/listeners
    participant Z as Zustand Store
    participant R as React (GameScreen)
    participant P as Phaser Scene

    S->>L: game:private (내 직업, 능력 대상 등)
    S->>L: game:state (공개 상태, 현재 페이즈)
    L->>Z: setMe / setGame
    Z->>R: 구독 컴포넌트 리렌더
    R->>P: 바뀐 registry 키만 set
    P->>P: changedata 핸들러 → 좌석 갱신, 페이즈 연출
    P-->>R: stump-click (대상 선택)
    R->>S: emitWithAck('day:vote' ...)
    S-->>R: Ack { ok, data | error }
```

- **이벤트 수신은 한 곳에서만 합니다.** `socket.on`은 `socket/listeners.ts`에서만 등록하고, 받은 데이터는 곧바로 Zustand 스토어에 넣습니다. 컴포넌트는 스토어만 구독하므로 소켓을 직접 알지 못합니다.
- **공개 상태와 비공개 상태를 나눠 받습니다.** 모두에게 같은 `game:state`와 나에게만 오는 `game:private`(직업, 조사 결과, 늑대 채팅 등)를 서로 다른 필드로 보관합니다.
- **요청은 모두 ack로 결과를 받습니다.** `socket/emitters.ts`가 타임아웃(5초)과 연결 끊김을 실패 응답으로 바꿔 주므로, 호출하는 쪽은 `{ ok, data | error }` 형태만 처리합니다.
- **소켓 이벤트를 타입으로 묶었습니다.** `ServerToClientEvents` / `ClientToServerEvents`로 이벤트 이름과 페이로드를 정의해 잘못된 emit은 컴파일 단계에서 막습니다.

### React ↔ Phaser 연결

React와 Phaser는 `game/bridge.ts`에 정의한 규약으로만 통신합니다.

| 방향           | 수단            | 내용                                                         |
| -------------- | --------------- | ------------------------------------------------------------ |
| React → Phaser | `game.registry` | 플레이어 목록, 페이즈, 투표 현황, 밤·투표·사격 결과, 음량 등 |
| Phaser → React | `game.events`   | 그루터기(플레이어) 클릭, 설정 버튼 클릭                      |

씬은 상태를 직접 갖지 않고 registry 값만 그립니다. 바뀐 키만 정해진 순서로 넣는 방식은 [기술적 도전과 해결 1](#1-react-상태와-phaser-씬의-동기화)에서 자세히 다룹니다.

### 연결과 재접속

소켓은 방 화면에 있는 동안만 연결하고, 화면을 벗어나면 연결을 끊고 방 관련 스토어를 초기화합니다. 연결될 때마다 서버에서 전체 상태를 다시 받아 복구합니다. 세션 유지와 시계 보정까지 포함한 자세한 내용은 [기술적 도전과 해결 3](#3-재접속과-새로고침-시-상태-복원)에서 다룹니다.

<br>

## 기술적 도전과 해결

### 1. React 상태와 Phaser 씬의 동기화

**문제**

게임 상태는 React 쪽(Zustand)이 갖고 있지만 마을과 캐릭터는 Phaser 캔버스가 그립니다. 두 쪽은 렌더링 방식이 달라서 상태를 그대로 넘기면 두 가지 문제가 생겼습니다.

- **불필요한 재실행**: Phaser의 `registry.set`은 값이 같아도 `changedata` 핸들러를 다시 실행합니다. React가 리렌더될 때마다 모든 값을 넣으면 좌석이 다시 만들어지거나 같은 연출이 다시 시작됩니다.
- **값을 넣는 순서**: 씬은 키마다 다르게 반응합니다. 예를 들어 `phase`가 `NIGHT_RESULT`로 바뀌면 곧바로 밤 결과 연출을 시작합니다. 이때 `lastNightResult`가 아직 들어오지 않았다면 연출이 이전 결과나 빈 값을 읽습니다.

**해결**

- React와 Phaser가 주고받는 값을 `game/bridge.ts` 한 곳에 규약으로 정의했습니다. React → Phaser는 `game.registry`, Phaser → React는 `game.events`로만 통신합니다.
- `useVillageRegistry`가 이전에 넣은 값과 `Object.is`로 비교해 **바뀐 키만** registry에 넣습니다. 비교가 제대로 되도록 배열·객체 값은 `useMemo`나 상수로 만들어 참조를 유지했습니다.
- 키를 넣는 순서를 `SYNC_ORDER`로 고정했습니다. 결과 데이터와 내 정보는 `phase`보다 먼저, 사격자 정보는 `phase`보다 뒤에 넣습니다.
- 새 키를 추가하고 순서 목록에 넣는 것을 잊지 않도록, 빠진 키가 있으면 타입 오류가 나게 만들었습니다.

```ts
/** 키를 빠짐없이 담았는지 타입으로 확인한다. 빠진 키가 있으면 인자가 never가 되어 타입 오류가 난다. */
function syncOrder<const K extends readonly (keyof VillageRegistry)[]>(
  keys: Exclude<keyof VillageRegistry, K[number]> extends never ? K : never,
) {
  return keys;
}

const SYNC_ORDER = syncOrder([
  'voteTally',
  'players',
  'lastNightResult',
  // ...결과 데이터는 phase보다 먼저
  'phase',
  'shooterId', // 사격자는 phase 뒤에
  // ...
]);

// 바뀐 키만, 정해진 순서대로 넣는다.
for (const key of SYNC_ORDER) {
  if (prev && Object.is(prev[key], state[key])) continue;
  game.registry.set(key, state[key]);
}
```

**결과**

씬은 상태를 직접 갖지 않고 registry 값만 그립니다. 서버 상태가 바뀌면 필요한 부분만 다시 그리고, 연출은 항상 필요한 데이터가 갖춰진 상태에서 시작합니다.

<br>

### 2. 재접속과 새로고침 시 상태 복원

**문제**

게임 한 판이 길고 모바일 플레이가 많아서, 네트워크 전환이나 화면 꺼짐으로 연결이 자주 끊깁니다. 끊긴 동안 놓친 이벤트를 하나씩 다시 받아 맞추는 방식은 이벤트 종류가 많아 복잡하고 오류가 나기 쉬웠습니다. 기기마다 시계가 달라서 페이즈 타이머가 플레이어마다 다르게 보이는 문제도 있었습니다.

**해결**

- **세션 유지**: 방에 입장할 때 받은 세션 토큰을 `sessionStorage`에 저장해 새로고침해도 유지합니다. 소켓 `auth`를 콜백으로 지정해 재연결할 때마다 최신 토큰을 다시 읽어 보냅니다.
- **스냅샷 복구**: 연결(재연결 포함) 직후 `game:sync`로 방·게임·채팅의 전체 상태를 받아 스토어를 덮어씁니다. 놓친 이벤트를 맞추지 않고 현재 상태 하나로 복구합니다. 씬은 registry 값만으로 다시 그려지므로 화면도 그대로 복원됩니다.
- **빠른 재연결**: polling에서 WebSocket으로 업그레이드하는 과정을 건너뛰고 처음부터 WebSocket으로 연결합니다. WebSocket이 막힌 네트워크에서만 polling을 씁니다.
- **시계 보정**: 서버가 상태와 함께 보내는 `serverNow`로 서버와 클라이언트 시계의 차이를 구하고, 페이즈 종료 시각을 클라이언트 시계 기준으로 바꿔 씁니다.

```ts
export const socket = io(API_BASE_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  tryAllTransports: true,
  // 재연결할 때마다 다시 호출되므로 항상 최신 세션 토큰을 보낸다.
  auth: (cb) =>
    cb({
      sessionToken: useSessionStore.getState().session?.sessionToken ?? '',
    }),
});

socket.on('connect', () => {
  connection.setStatus('connected');
  void syncAll(); // game:sync로 전체 상태를 받아 스토어를 덮어쓴다.
});

// 서버 시각 - 클라이언트 시각
const offsetFrom = (serverNow: Timestamp) => serverNow - Date.now();
export const selectPhaseEndsAt = (state: GameStore) =>
  state.game?.phaseEndsAt == null
    ? null
    : state.game.phaseEndsAt - state.clockOffset;
```

**결과**

새로고침하거나 연결이 끊겼다 돌아와도 진행 중인 게임 화면으로 바로 복귀합니다. 모든 플레이어의 타이머가 같은 시각에 끝납니다.

<br>

## 시작하기

### 요구 사항

- Node.js 24 이상
- pnpm
- 실행 중인 [게임 서버](https://github.com/diuyuy/werewolvesgame2D_be)

### 1. 게임 서버 실행

클라이언트는 REST와 Socket.io로 게임 서버에 연결합니다. 먼저 서버를 실행합니다. 서버는 기본으로 `http://localhost:3000`에서 실행됩니다.

```bash
git clone https://github.com/diuyuy/werewolvesgame2D_be.git
cd werewolvesgame2D_be
pnpm install
```

서버 루트에 `.env` 파일을 만들고 클라이언트 주소를 CORS 허용 목록에 넣습니다.

```bash
CORS_ORIGIN=http://localhost:5173
# 선택: 관리자 페이지(/admin)의 전체 방 삭제 기능에 쓰는 키
ADMIN_KEY=your-admin-key
```

```bash
pnpm dev
```

### 2. 클라이언트 실행

```bash
git clone https://github.com/diuyuy/werewolvesgame2D_fe.git
cd werewolvesgame2D_fe
pnpm install
```

루트에 `.env` 파일을 만들고 게임 서버 주소를 지정합니다.

```bash
VITE_API_URL=http://localhost:3000
```

```bash
pnpm dev
```

브라우저에서 `http://localhost:5173`에 접속합니다. 여러 명이 플레이하는 모습을 혼자 확인하려면 브라우저 탭을 여러 개 열어 같은 방에 입장하면 됩니다. 세션은 탭마다 따로 저장되므로 탭 하나가 플레이어 한 명입니다.

### 스크립트

| 명령어         | 설명                       |
| -------------- | -------------------------- |
| `pnpm dev`     | 개발 서버 실행             |
| `pnpm build`   | 타입 검사 후 프로덕션 빌드 |
| `pnpm preview` | 빌드 결과 미리 보기        |
| `pnpm lint`    | ESLint 검사                |
| `pnpm type`    | 타입 검사                  |
