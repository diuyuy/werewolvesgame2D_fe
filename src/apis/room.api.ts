const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export type RoomListItem = {
  roomId: string;
  roomCode: string;
  title: string;
  maxPlayers: number;
  playerCount: number;
  isPrivate: boolean;
  status: 'LOBBY' | 'IN_GAME';
};

export type RoomSession = {
  roomCode: string;
  playerId: string;
  sessionToken: string;
};

export type CreateRoomInput = {
  nickname: string;
  title: string;
  maxPlayers: number;
  isPrivate: boolean;
};

export type JoinRoomInput = {
  nickname: string;
  roomCode: string;
};

export type ValidationIssue = {
  path: PropertyKey[];
  code: string;
  message: string;
  [key: string]: unknown;
};

export type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
    issues?: ValidationIssue[];
  };
};

export class RoomApiError extends Error {
  readonly status: number;
  readonly detail: ApiErrorResponse['error'];

  constructor(status: number, detail: ApiErrorResponse['error']) {
    super(detail.message);
    this.name = 'RoomApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    cache: 'no-store',
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new RoomApiError(response.status, (data as ApiErrorResponse).error);
  }
  return data as T;
}

export const listRooms = () => request<{ rooms: RoomListItem[] }>('/rooms');

export const createRoom = (input: CreateRoomInput) =>
  request<RoomSession>('/rooms', input);

export const joinRoom = (input: JoinRoomInput) =>
  request<RoomSession>('/rooms/join', input);
