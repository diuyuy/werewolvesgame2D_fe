# 회색 늑대 프론트엔드 연동 가이드

현재 백엔드 구현 기준 문서다. 블라인드 모드는 유지하며 기존 `null` 공개 규칙을 우선한다.

## 1. 능력 규칙

| 항목                   | 규칙                                                            |
| ---------------------- | --------------------------------------------------------------- |
| 직업 ID / 표시명       | `GRAY_WOLF` / 회색 늑대                                         |
| 진영                   | `WEREWOLF`                                                      |
| 입력 페이즈            | `NIGHT_ABILITY`                                                 |
| 입력 방식              | 대상 없이 사용 / 미사용 선택                                    |
| 시작 시점              | 1일차 밤부터                                                    |
| 쿨다운                 | N일차 밤 사용 → N+1일차 밤 사용 불가 → N+2일차 밤 재사용 가능   |
| 효과                   | 이어지는 낮 투표 사망자의 전체 공개 진영을 `"unknown"`으로 표시 |
| 적용 제외              | 밤 사망자, 사냥꾼·독재자 사격 사망자                            |
| 같은 밤 사용자 사망    | 예약한 효과 유지                                                |
| 낮 투표 사망자 없음    | 효과 소멸, 이미 소모한 쿨다운 유지                              |
| 마취 / 미사용 / 미제출 | 능력 미사용, 새 쿨다운 소모 없음                                |

현재 서버의 day 기준으로 N일차 밤 능력은 뒤이어 진행되는 N일차 DAY의 투표 결과에 적용된다. 프론트엔드에서 날짜를 별도로 보정하지 않는다.

회색 늑대는 기존 늑대와 동일하게 늑대 투표·제안·채팅에 참여한다. 새 페이즈나 이벤트는 없다.

## 2. 타입과 직업 메타데이터

프론트엔드의 공유 타입 또는 별도 API 타입에 아래 변경을 반영한다.

```ts
type WerewolfRole = 'BLACK_WOLF' | 'GRAY_WOLF';
type Team = 'CITIZEN' | 'WEREWOLF' | 'INDEPENDENT';
type PublicTeam = Team | 'unknown';

// 기존 NightAction 유니온에 추가
// { type: "GRAY_WOLF_HIDE" }

// 기존 공개 타입의 필드 변경
// PublicDeath.team: PublicTeam | null
// PublicPlayer.revealedTeam: PublicTeam | null
```

- `"unknown"`은 공개 표시값이지 새 진영이 아니다. 실제 `Team` 유니온에는 추가하지 않는다.
- 직업 이름·설명·아이콘·직업 선택 목록에 `GRAY_WOLF`를 추가한다.
- 마법사의 직업 추측 선택지에도 `GRAY_WOLF`를 추가한다.
- 색상 ID `gray`와 직업 ID `GRAY_WOLF`는 별개다.

## 3. 로비 설정

`settings.roles.werewolf`에 `GRAY_WOLF: boolean`을 추가한다. 기본값은 `false`다.

`room:updateSettings`는 부분 패치가 아니라 **전체 settings**를 받으며, 엄격한 스키마로 검증한다. 기존 설정을 유지한 채 새 필드를 포함해 보낸다.

```ts
socket.emit(
  'room:updateSettings',
  {
    settings: {
      ...settings,
      roles: {
        ...settings.roles,
        werewolf: {
          ...settings.roles.werewolf,
          GRAY_WOLF: enabled,
        },
      },
    },
  },
  handleSettingsAck,
);
```

- 방장만 로비에서 변경할 수 있다.
- 새 서버에서는 `GRAY_WOLF` 필드를 생략한 설정 요청이 `BAD_REQUEST`로 거부된다.
- 모든 직업은 게임당 최대 1명이다.
- 검은 늑대와 회색 늑대를 모두 활성화하려면 늑대 진영 인원이 최소 2명이어야 한다.
- 직업 수가 진영 자리를 초과하면 `SETTINGS_INVALID`와 `issues`를 처리한다.

## 4. 밤 능력 UI

개인 상태는 기존 `game:private`로 받는다. 관련 데이터 예시는 다음과 같다.

```ts
{
  role: "GRAY_WOLF",
  ability: {
    role: "GRAY_WOLF",
    availableTonight: true,
    remainingUses: null,
    blockedTargetIds: [],
  },
  night: {
    ready: false,
    submittedAction: null,
    // 기존 늑대 투표·채팅 필드 등은 생략
  },
  sedated: false,
}
```

### 표시 및 활성화 조건

- `NIGHT_ABILITY`에서 회색 늑대 본인에게 사용 / 미사용 버튼을 표시한다.
- 대상 선택 UI나 플레이어 대상 하이라이트는 필요하지 않다.
- 제출 가능 조건은 다음을 모두 만족해야 한다.
  - 본인이 생존 상태
  - `me.role === "GRAY_WOLF"`
  - `me.ability?.availableTonight === true`
  - `me.night !== null && !me.night.ready`
  - 요청 전송 중이 아님
- `remainingUses: null`은 횟수 제한 없음이지, 매일 사용할 수 있다는 뜻이 아니다.
- 사용 가능 여부는 서버의 `availableTonight`을 따른다. `lastUsedDay`나 다음 사용 가능 날짜는 클라이언트에 제공되지 않는다.
- 마취 상태는 `me.sedated`로 구분한다. 생존한 회색 늑대가 입력 전 사용 불가이면 마취 여부를 먼저 표시하고, 그 외에는 쿨다운 대기로 안내할 수 있다.
- 쿨다운·마취 상태에서도 기존 밤 대기 화면과 서버 타이머를 유지한다.

### 제출

```ts
// 사용
socket.emit(
  'night:submitAction',
  {
    action: { type: 'GRAY_WOLF_HIDE' },
  },
  handleNightAck,
);

// 명시적 미사용
socket.emit(
  'night:submitAction',
  {
    action: null,
  },
  handleNightAck,
);
```

`targetId`, `roomId`, `playerId`는 이 요청에 필요하지 않다.

- 성공 ack는 `{ ok: true }`이며 별도 결과 data가 없다.
- 성공한 첫 제출로 확정되며 변경·취소할 수 없다.
- `night.ready === true`이면 입력을 잠근다.
- `submittedAction === null`만으로 미제출 여부를 판단하지 않는다. **명시적 미사용도 null**이며, 완료 여부는 `ready`로 구분한다.
- 미제출 상태로 시간이 만료되면 미사용 처리된다. 미사용 시에도 버튼으로 제출하면 조기 종료 대기 완료에 반영된다.
- 쿨다운·마취 중에는 미사용 요청도 자동 전송하지 않는다.

### 오류 처리

| 코드                         | 처리                                       |
| ---------------------------- | ------------------------------------------ |
| `ABILITY_UNAVAILABLE`        | 사용 불가 안내, 서버 상태 재확인           |
| `SEDATED`                    | 이번 밤 마취로 사용 불가 안내              |
| `ALREADY_VOTED`              | 이미 제출됨 안내, 입력 잠금 및 상태 재확인 |
| `WRONG_PHASE`, `PHASE_ENDED` | 입력 종료, 현재 페이즈와 상태 재확인       |
| `NOT_ALIVE`, `NO_ABILITY`    | 입력 비활성화 및 상태 재확인               |
| `BAD_REQUEST`                | 요청 형식 점검                             |

ack 지연·연결 끊김 시 제출 실패로 단정하거나 무조건 재전송하지 말고, `game:sync`로 완료 여부를 확인한다.

## 5. 낮 투표 결과와 사망자 표시

### 서버가 전송하는 필드

숨김이 적용된 투표 사망자는 다음처럼 전송된다.

```ts
// game:state.lastVoteResult.killed의 주요 필드
{
  playerId: "player-123",
  cause: "DAY_VOTE",
  isHunter: false,
  team: "unknown",
  independentRole: null,
}

// 같은 플레이어의 game:state.players 항목
{
  id: "player-123",
  alive: false,
  revealedTeam: "unknown",
  // 나머지 필드는 생략
}
```

실제 사망자가 독립 진영이어도 숨김 대상이면 `independentRole`은 `null`이다. 실제 사냥꾼이면 기존대로 `isHunter: true`가 전달되며 사냥꾼 페이즈도 정상 진행한다.

### 렌더링 규칙

| 공개 진영 값                           | 표시                                                    |
| -------------------------------------- | ------------------------------------------------------- |
| `CITIZEN` / `WEREWOLF` / `INDEPENDENT` | 기존 진영 표시                                          |
| `"unknown"`                            | **알 수 없음**. 전용 물음표 등 중립 아이콘 사용 가능    |
| `null`                                 | 기존 비공개 처리 유지. 회색 늑대 사용으로 단정하지 않음 |

- VOTE_RESULT의 결과창뿐 아니라 좌석·사망자 목록·시장 승계 관련 표시 등 `revealedTeam`을 사용하는 모든 UI에서 `"unknown"`을 지원한다.
- 블라인드 모드에서는 `"unknown"` 대신 기존 `null`이 전송된다. 클라이언트에서 이를 `"unknown"`으로 바꾸지 않는다.
- 같은 낮에 이어지는 사냥꾼 사격 사망자의 진영은 정상 공개된다. 해당 사망자까지 일괄 마스킹하지 않는다.
- 숨김은 다음 밤과 재접속 이후에도 유지된다. 로컬 타이머나 페이즈 전환으로 진영 표시를 복구하지 않는다.
- 서버는 회색 늑대 사용 예약 여부를 `game:state`에 제공하지 않는다. DAY 시작 알림이나 DAY_ANNOUNCE 연출을 추가하지 않는다.
- 회색 늑대의 신원, 사용 여부, 사용자가 같은 밤 사망했다는 정보를 공개 안내로 만들지 않는다.

## 6. 다른 공개 정보와의 관계

- 조사 결과와 밀고자 공개는 실제 진영·직업을 그대로 제공한다.
- 이 정보를 사망자의 `revealedTeam`에 덮어쓰지 않는다. 각 정보 출처의 표시를 분리한다.
- 엔지니어는 회색 늑대가 유효하게 사용한 경우 기존 `engineerDetections[].usedAbility: true`로 감지한다. 별도 연동은 필요하지 않다.
- 승패와 시장 승계는 서버가 실제 상태로 판정한다. 프론트엔드에서 `"unknown"`을 기준으로 재계산하지 않는다.
- GAME_OVER에서는 기존 `gameOver.reveals`의 실제 진영·직업으로 최종 공개한다. 이 공개에 회색 늑대 마스킹을 적용하지 않는다.
- 기존 공개 상태의 진영별 인원 필드는 서버 제공값을 그대로 사용하며 `"unknown"` 사망자를 추정해 재집계하지 않는다.

## 7. 재접속 복원

기존 `game:sync`의 ack에서 `data.game`, `data.me`를 사용해 복원한다.

- 밤: `me.night.ready`, `submittedAction`, `ability.availableTonight`, `sedated`로 입력 상태 복원
- 결과창: `game.lastVoteResult.killed`로 복원
- 좌석·사망자 목록: `game.players[].revealedTeam`으로 복원
- 종료 화면: `game.gameOver.reveals`로 복원

서버의 밤 능력 예약이나 사망 기록 내부 필드를 프론트엔드에 추가로 요청·저장할 필요는 없다.
