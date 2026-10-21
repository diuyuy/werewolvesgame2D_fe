import {
  RoomApiError,
  createRoom,
  joinRoom,
  listRooms,
  type RoomSession,
} from '@/apis/room.api';
import { enterFullscreen, isTouchDevice } from '@/lib/display-mode';
import { useSessionStore } from '@/stores/session.store';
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

  const setSession = useSessionStore((state) => state.setSession);

  // 세션은 sessionStorage에 남아 새로고침해도 같은 방에 다시 접속한다.
  // 모바일은 주소창을 숨기려고 전체화면으로 바꾼다. 입장 버튼을 누른 직후라 브라우저가 허용한다.
  return (session: RoomSession) => {
    if (isTouchDevice()) enterFullscreen();
    void queryClient.invalidateQueries({ queryKey: roomKeys.list });
    setSession(session);
    navigate('/games');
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
