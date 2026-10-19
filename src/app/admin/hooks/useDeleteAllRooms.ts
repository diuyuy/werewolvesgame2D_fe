import { deleteAllRooms } from '@/apis/admin.api';
import { RoomApiError } from '@/apis/room.api';
import { roomKeys } from '@/app/home/hooks/useRooms';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export function useDeleteAllRooms() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAllRooms,
    // 서버 내부 오류여도 일부 방은 이미 지워졌을 수 있으니 결과와 상관없이 목록을 다시 받는다.
    onSettled: () => queryClient.invalidateQueries({ queryKey: roomKeys.list }),
  });
}

export function adminErrorMessage(error: unknown) {
  if (!(error instanceof RoomApiError)) {
    return '서버와 연결되지 않았어요. 네트워크 상태를 확인해 주세요';
  }

  switch (error.detail.code) {
    case 'BAD_REQUEST':
      return '관리자 키를 다시 확인해 주세요';
    case 'UNAUTHORIZED':
      return '관리자 키가 올바르지 않아요';
    case 'ADMIN_UNAVAILABLE':
      return '서버에 관리자 키가 설정되지 않아 사용할 수 없어요';
    case 'INTERNAL':
      return '서버 오류로 일부 방만 삭제되었을 수 있어요. 방 목록을 확인해 주세요';
    default:
      return error.message;
  }
}
