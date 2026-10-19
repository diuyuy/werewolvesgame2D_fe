import {
  RoomApiError,
  type CreateRoomInput,
  type JoinRoomInput,
  type RoomListItem,
  type RoomSession,
} from './room.api';

/** 서버 연동 전까지 room.api와 같은 시그니처로 동작하는 메모리 mock. */
let rooms: RoomListItem[] = [
  {
    roomId: 'room-1',
    roomCode: 'MOON42',
    title: '보름달 뜨는 밤',
    maxPlayers: 12,
    playerCount: 7,
    isPrivate: false,
    status: 'LOBBY',
  },
  {
    roomId: 'room-2',
    roomCode: 'ACORN7',
    title: '도토리 마을 초보 환영',
    maxPlayers: 8,
    playerCount: 3,
    isPrivate: false,
    status: 'LOBBY',
  },
  {
    roomId: 'room-3',
    roomCode: 'HOWL99',
    title: '늑대 울음소리',
    maxPlayers: 14,
    playerCount: 14,
    isPrivate: false,
    status: 'IN_GAME',
  },
  {
    roomId: 'room-4',
    roomCode: 'FULL08',
    title: '자리 꽉 찬 공터',
    maxPlayers: 8,
    playerCount: 8,
    isPrivate: false,
    status: 'LOBBY',
  },
  {
    roomId: 'room-5',
    roomCode: 'MILL55',
    title: '물방앗간 뒤편',
    maxPlayers: 10,
    playerCount: 9,
    isPrivate: false,
    status: 'IN_GAME',
  },
  {
    roomId: 'room-6',
    roomCode: 'SECRET',
    title: '친구끼리만',
    maxPlayers: 6,
    playerCount: 2,
    isPrivate: true,
    status: 'LOBBY',
  },
];

const delay = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

const randomCode = () =>
  Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');

const sessionFor = (roomCode: string): RoomSession => ({
  roomCode,
  playerId: crypto.randomUUID(),
  sessionToken: crypto.randomUUID(),
});

/** 비공개 방은 목록에 노출하지 않고 방 코드로만 입장한다. */
export async function listRooms() {
  await delay();
  return { rooms: rooms.filter((room) => !room.isPrivate) };
}

export async function createRoom(input: CreateRoomInput) {
  await delay();
  const roomCode = randomCode();
  rooms = [
    {
      roomId: crypto.randomUUID(),
      roomCode,
      title: input.title,
      maxPlayers: input.maxPlayers,
      playerCount: 1,
      isPrivate: input.isPrivate,
      status: 'LOBBY',
    },
    ...rooms,
  ];
  return sessionFor(roomCode);
}

export async function joinRoom(input: JoinRoomInput) {
  await delay();
  const room = rooms.find(
    (candidate) => candidate.roomCode === input.roomCode.toUpperCase(),
  );
  if (!room) {
    throw new RoomApiError(404, {
      code: 'ROOM_NOT_FOUND',
      message: '그런 마을을 찾을 수 없어요',
    });
  }
  if (room.status === 'IN_GAME') {
    throw new RoomApiError(409, {
      code: 'ROOM_IN_GAME',
      message: '이미 게임이 진행 중인 마을이에요',
    });
  }
  if (room.playerCount >= room.maxPlayers) {
    throw new RoomApiError(409, {
      code: 'ROOM_FULL',
      message: '마을에 빈자리가 없어요',
    });
  }
  room.playerCount += 1;
  return sessionFor(room.roomCode);
}
