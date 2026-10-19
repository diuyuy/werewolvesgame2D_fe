import { RoomApiError, type RoomSession } from '@/apis/room.api';
// TODO: 서버 연동 시 '@/apis/room.api'로 교체
import { createRoom, joinRoom, listRooms } from '@/apis/room.mock';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

export const roomKeys = { list: ['rooms'] as const };

export function useRoomsQuery() {
  return useQuery({
    queryKey: roomKeys.list,
    queryFn: listRooms,
    select: (data) => data.rooms,
    refetchInterval: 5_000,
  });
}

/** 방 생성·입장 성공 시 공통 처리 */
function useEnterRoom() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // TODO: 세션을 sessionStorage에 저장하고 로비 라우트(/rooms/:roomCode)로 이동
  return (session: RoomSession) => {
    void queryClient.invalidateQueries({ queryKey: roomKeys.list });
    navigate('/games', { state: session });
  };
}

export function useCreateRoom() {
  const onSuccess = useEnterRoom();
  return useMutation({ mutationFn: createRoom, onSuccess });
}

export function useJoinRoom() {
  const onSuccess = useEnterRoom();
  return useMutation({ mutationFn: joinRoom, onSuccess });
}

export function apiErrorMessage(error: unknown) {
  return error instanceof RoomApiError
    ? error.message
    : '마을과 연락이 닿지 않아요. 잠시 후 다시 시도해 주세요';
}

/** 서버 검증 오류 중 특정 필드에 해당하는 메시지 */
export function issueMessage(error: unknown, field: string) {
  if (!(error instanceof RoomApiError)) return undefined;
  return error.detail.issues?.find((issue) => issue.path[0] === field)?.message;
}
