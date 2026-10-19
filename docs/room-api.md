# 방 REST API 연동 가이드

현재 `src/http/room.route.ts`와 실제 서비스 구현을 기준으로 작성한 문서입니다.

## 1. 공통 사항

- 개발 서버: `http://localhost:3000`
- 기본 경로: `/rooms`
- 요청/응답 형식: JSON (`POST` 요청에는 `Content-Type: application/json` 필수)
- 세 API 모두 사전 인증 없이 호출합니다. 방 생성·입장 시 새 플레이어와 세션이 생성됩니다.
- 응답에는 `Cache-Control: no-store`가 설정됩니다.
- 다른 출처의 프론트엔드에서 호출하려면 서버 환경변수 `CORS_ORIGIN`에 프론트엔드 origin이 등록되어 있어야 합니다. 여러 값은 쉼표로 구분합니다.

| 메서드 | 경로          | 기능                 | 성공 상태 |
| ------ | ------------- | -------------------- | --------- |
| GET    | `/rooms`      | 공개 방 목록 조회    | 200       |
| POST   | `/rooms`      | 방 생성 및 방장 입장 | 201       |
| POST   | `/rooms/join` | 방 코드로 입장       | 200       |

## 2. 공개 방 목록 조회

### `GET /rooms`

요청 본문과 쿼리 파라미터는 없습니다. 페이지네이션·검색·정렬 옵션은 지원하지 않습니다.

**응답: `200 OK`**

```json
{
  "rooms": [
    {
      "roomId": "c592ee4f-0749-4ee0-9fd6-d26088f1e5fa",
      "roomCode": "A1B2C3",
      "title": "함께 늑대인간 게임해요",
      "maxPlayers": 10,
      "playerCount": 3,
      "isPrivate": false,
      "status": "LOBBY"
    }
  ]
}
```

| 필드                  | 타입                   | 설명                                                          |
| --------------------- | ---------------------- | ------------------------------------------------------------- |
| `rooms`               | 배열                   | 공개 방 목록. 없으면 `[]`                                     |
| `rooms[].roomId`      | string                 | 방 내부 식별자(UUID). 입장 코드가 아님                        |
| `rooms[].roomCode`    | string                 | 입장용 6자리 영문 대문자·숫자 코드. `/rooms/join` 요청에 사용 |
| `rooms[].title`       | string                 | 방 제목                                                       |
| `rooms[].maxPlayers`  | number                 | 최대 인원                                                     |
| `rooms[].playerCount` | number                 | 등록된 플레이어 수. 소켓 연결 여부와 무관하게 집계            |
| `rooms[].isPrivate`   | boolean                | 이 API에서는 항상 `false`                                     |
| `rooms[].status`      | `"LOBBY" \| "IN_GAME"` | 로비이면 `LOBBY`, 그 외 모든 단계는 `IN_GAME`                 |

**연동 주의 사항**

- 비공개 방만 제외하며, 정원이 찼거나 게임 중인 공개 방도 목록에 포함됩니다.
- 현재 응답에는 `hostNickname`이 없습니다. `src/types/socket.ts`의 `RoomSummary` 타입에는 `hostNickname`이 있지만 실제 REST 응답과 다르므로 아래의 전용 타입을 사용하세요.
- 목록에서 선택한 방의 `roomCode`와 사용자 닉네임으로 `/rooms/join`을 호출하면 별도의 코드 입력 없이 바로 입장할 수 있습니다.
- 게임 중이거나 정원이 찬 방은 입장 버튼을 비활성화하는 것을 권장합니다. 목록 조회 이후 상태가 바뀔 수 있으므로 입장 API의 오류도 처리해야 합니다.

## 3. 방 생성

### `POST /rooms`

**요청 본문**

```json
{
  "nickname": "늑대탐정",
  "title": "함께 늑대인간 게임해요",
  "maxPlayers": 10,
  "isPrivate": false
}
```

모든 필드는 필수이며 기본값은 없습니다.

| 필드         | 타입    | 검증 및 처리                                                                                     |
| ------------ | ------- | ------------------------------------------------------------------------------------------------ |
| `nickname`   | string  | 앞뒤 공백 제거 후 1~20자. 유니코드 문자·숫자·밑줄(`_`)만 허용. 내부 공백·하이픈·이모지 등은 불가 |
| `title`      | string  | 앞뒤 공백 제거 후 1~100자                                                                        |
| `maxPlayers` | number  | 2~20 사이 정수. 숫자 문자열은 불가                                                               |
| `isPrivate`  | boolean | `true`: 목록에서 숨김, `false`: 공개. 문자열은 불가                                              |

비공개 방도 코드로 입장하며, 현재 비밀번호 기능은 없습니다.

**응답: `201 Created`**

```json
{
  "roomCode": "A1B2C3",
  "playerId": "1ada824c-dd24-49fe-9c71-cad82ff81bd1",
  "sessionToken": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
}
```

- 생성자는 자동으로 방장이 되며 로비에 등록됩니다.
- 방은 `LOBBY` 상태로 생성됩니다.
- 플레이어는 준비 완료(`ready: true`), 소켓 미연결(`connected: false`) 상태로 등록됩니다.
- 응답 필드 설명은 아래 공통 세션 응답을 참고하세요.

## 4. 방 입장

### `POST /rooms/join`

**요청 본문**

```json
{
  "nickname": "시민탐정",
  "roomCode": "A1B2C3"
}
```

| 필드       | 타입   | 검증 및 처리                                                                                |
| ---------- | ------ | ------------------------------------------------------------------------------------------- |
| `nickname` | string | 필수. 방 생성과 동일한 규칙. 같은 방에 동일 닉네임이 있으면 거절                            |
| `roomCode` | string | 필수. 앞뒤 공백 제거 및 대문자 변환 후 영문 대문자·숫자로 된 정확히 6자리 (`^[A-Z0-9]{6}$`) |

예를 들어 `" a1b2c3 "`는 `"A1B2C3"`로 정규화됩니다. 닉네임 중복은 앞뒤 공백 제거 후 **대소문자를 구분**하여 비교합니다.

**응답: `200 OK`**

```json
{
  "roomCode": "A1B2C3",
  "playerId": "206dd58b-66af-4d78-a64b-109e90286ce6",
  "sessionToken": "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789"
}
```

- 공개·비공개 여부와 무관하게 코드를 알고 있으면 입장을 시도할 수 있습니다.
- 로비 상태이며 정원에 여유가 있어야 입장할 수 있습니다.
- 성공 즉시 방 인원에 포함되며, 준비 완료·소켓 미연결 상태로 등록됩니다.
- 이 API는 기존 세션 복구용이 아닙니다. 재호출 시 새로운 플레이어와 세션을 생성하므로 재접속에는 기존 `sessionToken`을 사용하세요.

## 5. 생성·입장 공통 세션 응답

| 필드           | 타입   | 설명                                             |
| -------------- | ------ | ------------------------------------------------ |
| `roomCode`     | string | 공유 및 입장용 6자리 영문 대문자·숫자 코드       |
| `playerId`     | string | 플레이어 식별자(UUID)                            |
| `sessionToken` | string | Socket.IO 인증용 토큰. 현재 64자리 16진수 문자열 |

`roomId`와 전체 로비 상태는 이 응답에 포함되지 않습니다. 생성·입장 이후 응답 토큰으로 Socket.IO에 연결하면 `room:state` 이벤트로 로비 상태를 받습니다.

토큰은 인증 정보이므로 URL이나 로그에 노출하지 마세요. 방과 세션은 서버 메모리에 저장되므로 서버 재시작 시 유지되지 않습니다.

## 6. 에러 처리

HTTP 상태 코드와 `error.code`로 분기하세요. `message`는 사용자 표시용 한국어 문구로 프론트엔드에서 매핑할 수 있습니다.

**일반 에러 응답**

```json
{
  "error": {
    "code": "ROOM_FULL",
    "message": "Room is full"
  }
}
```

| HTTP 상태 | `error.code`     | 메시지 / 발생 조건                                                                        |
| --------- | ---------------- | ----------------------------------------------------------------------------------------- |
| 400       | `BAD_REQUEST`    | `Invalid request`: 요청 스키마 검증 실패. `error.issues` 포함                             |
| 400       | `BAD_REQUEST`    | 잘못된 JSON 등 HTTP 요청 처리 오류. 메시지는 오류에 따라 달라지며 `issues`가 없을 수 있음 |
| 404       | `ROOM_NOT_FOUND` | `Room not found`: 해당 코드의 방이 없음                                                   |
| 409       | `ROOM_IN_GAME`   | `Cannot join a running game`: 로비가 아닌 방에 입장 시도                                  |
| 409       | `NICKNAME_TAKEN` | `Nickname is already used in this room`: 방 내 닉네임 중복                                |
| 409       | `ROOM_FULL`      | `Room is full`: 정원 초과                                                                 |
| 500       | `INTERNAL`       | `Internal server error`: 예상하지 못한 서버 오류                                          |

내부 입장 로직에는 `ALREADY_IN_ROOM`(409, `Player is already in room`) 검사도 있지만, 현재 REST 입장은 매번 새 플레이어 ID를 생성하므로 일반적인 호출에서는 발생하지 않습니다.

입장 시에는 방 존재 → 로비 여부 → 플레이어 ID 중복 → 닉네임 중복 → 정원 순서로 검사하므로, 여러 조건이 동시에 위반되면 먼저 검사한 오류를 받습니다.

### 입력 검증 오류 상세

`error.issues`는 Zod 검증 오류 배열입니다. 각 항목의 `path`로 입력 필드를 식별하고 `message`로 상세 원인을 확인할 수 있습니다. 오류 종류에 따라 추가 필드가 달라집니다.

```ts
type ValidationIssue = {
  path: PropertyKey[];
  code: string;
  message: string;
  [key: string]: unknown;
};

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
    issues?: ValidationIssue[];
  };
};
```

## 7. 프론트엔드 연동 예시 (TypeScript)

### REST 타입 및 호출

```ts
const API_BASE_URL = "http://localhost:3000";

type RoomListItem = {
  roomId: string;
  roomCode: string;
  title: string;
  maxPlayers: number;
  playerCount: number;
  isPrivate: boolean;
  status: "LOBBY" | "IN_GAME";
};

type RoomSession = {
  roomCode: string;
  playerId: string;
  sessionToken: string;
};

type CreateRoomInput = {
  nickname: string;
  title: string;
  maxPlayers: number;
  isPrivate: boolean;
};

type JoinRoomInput = {
  nickname: string;
  roomCode: string;
};

class RoomApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: ApiErrorResponse["error"],
  ) {
    super(detail.message);
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: body === undefined ? "GET" : "POST",
    cache: "no-store",
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new RoomApiError(response.status, (data as ApiErrorResponse).error);
  }
  return data as T;
}

const listRooms = () => request<{ rooms: RoomListItem[] }>("/rooms");
const createRoom = (input: CreateRoomInput) =>
  request<RoomSession>("/rooms", input);
const joinRoom = (input: JoinRoomInput) =>
  request<RoomSession>("/rooms/join", input);

// 목록에서 선택한 방에 입장 (닉네임은 사용자 입력값)
const joinSelectedRoom = (room: RoomListItem, nickname: string) =>
  joinRoom({ nickname, roomCode: room.roomCode });
```

`ApiErrorResponse`는 앞 절의 타입을 함께 사용합니다. 네트워크 오류나 JSON이 아닌 프록시 응답 등은 위 API 에러와 별도로 처리해야 합니다.

### 생성·입장 후 Socket.IO 연결

`socket.io-client`를 사용하는 예시입니다. HTTP 성공만으로 소켓이 연결되지는 않습니다.

```ts
import { io } from "socket.io-client";

const session = await joinRoom({
  nickname: "시민탐정",
  roomCode: "A1B2C3",
});
// 방 생성 시에는 createRoom(...)의 결과를 동일하게 사용합니다.

const socket = io(API_BASE_URL, {
  autoConnect: false,
  auth: { sessionToken: session.sessionToken },
});

// 초기 상태를 놓치지 않도록 연결 전에 리스너를 등록합니다.
socket.on("room:state", (state) => {
  console.log("로비 상태", state);
});
socket.on("connect_error", (error) => {
  // 유효하지 않은 토큰이면 error.data.code === "INVALID_SESSION"
  console.error("소켓 연결 실패", error.message);
});
socket.on("server:error", (error) => {
  console.error(error.code, error.message);
});

socket.connect();
```

재접속은 기존 토큰으로 소켓을 다시 연결하세요. 생성·입장 요청은 서버 상태를 변경하며 중복 요청 방지 기능이 없으므로, 제출 중 버튼을 비활성화하고 무조건적인 자동 재시도는 피하는 것을 권장합니다.
