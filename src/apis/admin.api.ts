import { API_BASE_URL } from '@/constants/app-constants';
import { RoomApiError, type ApiErrorResponse } from './room.api';

export type DeleteRoomsResponse = {
  deletedCount: number;
};

/** 로비·게임 중인 방을 모두 지운다. 관리자 키는 요청 본문에만 싣고 어디에도 남기지 않는다. */
export async function deleteAllRooms(adminKey: string) {
  const response = await fetch(`${API_BASE_URL}/admin/rooms`, {
    method: 'DELETE',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminKey }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new RoomApiError(response.status, (data as ApiErrorResponse).error);
  }
  return data as DeleteRoomsResponse;
}
