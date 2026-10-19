import { Button } from '@/components/Button';
import { cn } from '@/lib/cn';
import { Check, Play, Undo2 } from 'lucide-react';

interface LobbyActionsProps {
  isHost: boolean;
  ready: boolean;
  canStart: boolean;
  /** 방장이 저장하지 않은 설정 변경이 있는지. */
  unsaved: boolean;
  /** 방장을 뺀 아직 준비하지 않은 사람 수. */
  waitingCount: number;
  issueCount: number;
  onReadyChange: (ready: boolean) => void;
  onStart: () => void;
  className?: string;
}

/** 화면 아래에 붙어 있는 로비의 단 하나의 주요 행동: 방장은 시작, 참가자는 준비. */
export function LobbyActions({
  isHost,
  ready,
  canStart,
  unsaved,
  waitingCount,
  issueCount,
  onReadyChange,
  onStart,
  className,
}: LobbyActionsProps) {
  const status = isHost
    ? unsaved
      ? '바꾼 설정을 먼저 저장해 주세요'
      : issueCount > 0
        ? '게임 설정을 먼저 맞춰 주세요'
        : waitingCount > 0
          ? `${waitingCount}명이 아직 준비 중이에요`
          : '모두 준비됐어요! 게임을 시작해 보세요'
    : ready
      ? '방장이 게임을 시작하길 기다리는 중이에요'
      : '준비가 되면 버튼을 눌러 주세요';

  // 좁은 설정 열 아래에도 들어가도록 상태 문구와 버튼을 위아래로 쌓는다.
  return (
    <section
      className={cn(
        'flex flex-col gap-2 rounded-panel border-3 border-line bg-bark p-3 text-parchment shadow-chunky-lg short:p-2',
        className,
      )}
    >
      <p aria-live="polite" className="font-display text-body">
        {status}
      </p>
      {isHost ? (
        <Button
          variant="primary"
          fullWidth
          disabled={!canStart}
          onClick={onStart}
        >
          <Play className="size-5" aria-hidden />
          게임 시작
        </Button>
      ) : (
        <Button
          variant={ready ? 'light' : 'primary'}
          fullWidth
          onClick={() => onReadyChange(!ready)}
        >
          {ready ? (
            <Undo2 className="size-5" aria-hidden />
          ) : (
            <Check className="size-5" aria-hidden />
          )}
          {ready ? '준비 취소' : '준비 완료'}
        </Button>
      )}
    </section>
  );
}
