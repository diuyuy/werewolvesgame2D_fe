import { Button } from '@/components/Button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/Card';
import { Trash2 } from 'lucide-react';
import { useEffect } from 'react';

interface DeleteAllRoomsDialogProps {
  roomCount?: number;
  inGameCount?: number;
  onCancel: () => void;
  onConfirm: () => void;
}

/** 되돌릴 수 없는 전체 삭제 전에 진행 중인 게임까지 지워진다는 걸 한 번 더 확인받는다. */
export function DeleteAllRoomsDialog({
  roomCount,
  inGameCount,
  onCancel,
  onConfirm,
}: DeleteAllRoomsDialogProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4"
      onClick={onCancel}
    >
      <Card
        variant="notice"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-rooms-title"
        aria-describedby="delete-rooms-description"
        className="w-full max-w-sm p-5 sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <CardHeader>
          <CardTitle id="delete-rooms-title">모든 방을 삭제할까요?</CardTitle>
          <CardDescription id="delete-rooms-description">
            <strong>진행 중인 게임을 포함한 모든 방</strong>이 삭제되며 되돌릴
            수 없어요.
            {roomCount !== undefined && (
              <>
                {' '}
                현재 {roomCount}개의 방
                {!!inGameCount && ` (게임 중 ${inGameCount}개)`}이 있어요.
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardFooter className="mt-4">
          <Button variant="light" size="sm" autoFocus onClick={onCancel}>
            취소
          </Button>
          <Button variant="danger" size="sm" onClick={onConfirm}>
            <Trash2 className="size-4" aria-hidden />
            모두 삭제
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
