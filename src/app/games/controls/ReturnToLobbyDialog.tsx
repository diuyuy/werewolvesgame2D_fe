import { Button } from '@/components/Button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/Card';
import { Undo2 } from 'lucide-react';
import { useEffect } from 'react';

interface ReturnToLobbyDialogProps {
  onCancel: () => void;
  onConfirm: () => void;
}

/** 방장이 "로비로" 버튼을 눌렀을 때 게임을 끝낼지 한 번 더 묻는다. Esc나 바깥을 누르면 닫는다. */
export function ReturnToLobbyDialog({
  onCancel,
  onConfirm,
}: ReturnToLobbyDialogProps) {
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
      className="absolute inset-0 grid place-items-center bg-ink/40 p-4"
      onClick={onCancel}
    >
      <Card
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="return-to-lobby-title"
        aria-describedby="return-to-lobby-description"
        className="w-full max-w-sm p-4 sm:p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <CardHeader>
          <CardTitle id="return-to-lobby-title">로비로 돌아갈까요?</CardTitle>
          <CardDescription id="return-to-lobby-description">
            진행 중인 게임이 종료되고 모든 플레이어가 로비로 이동합니다.
          </CardDescription>
        </CardHeader>
        <CardFooter className="mt-4">
          <Button variant="light" size="sm" autoFocus onClick={onCancel}>
            취소
          </Button>
          <Button variant="danger" size="sm" onClick={onConfirm}>
            <Undo2 className="size-4" aria-hidden />
            로비로 돌아가기
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
