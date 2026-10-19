import { Button } from '@/components/Button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/Card';
import { LogOut } from 'lucide-react';
import { useEffect } from 'react';

interface CloseRoomDialogProps {
  onCancel: () => void;
  onConfirm: () => void;
}

/** 방장이 "나가기" 버튼을 눌렀을 때 방을 닫을지 한 번 더 묻는다. Esc나 바깥을 누르면 닫는다. */
export function CloseRoomDialog({ onCancel, onConfirm }: CloseRoomDialogProps) {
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
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="close-room-title"
        aria-describedby="close-room-description"
        className="w-full max-w-sm p-4 sm:p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <CardHeader>
          <CardTitle id="close-room-title">방을 닫을까요?</CardTitle>
          <CardDescription id="close-room-description">
            방장이 나가면 방이 닫히고 모든 플레이어가 마을을 떠나게 됩니다.
          </CardDescription>
        </CardHeader>
        <CardFooter className="mt-4">
          <Button variant="light" size="sm" autoFocus onClick={onCancel}>
            취소
          </Button>
          <Button variant="danger" size="sm" onClick={onConfirm}>
            <LogOut className="size-4" aria-hidden />방 닫기
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
