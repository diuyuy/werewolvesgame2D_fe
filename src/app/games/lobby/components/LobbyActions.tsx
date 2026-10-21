import { Button } from '@/components/Button';
import { cn } from '@/lib/cn';
import { Check, Play, X } from 'lucide-react';
import { SpaceHint } from '../../controls/SpaceHint';
import { useSpaceShortcut } from '../../hooks/useSpaceShortcut';

interface LobbyActionsProps {
  isHost: boolean;
  canStart: boolean;
  /** 방장이 저장하지 않은 설정 변경이 있는지. */
  unsaved: boolean;
  /** 접속이 끊긴 플레이어 수. */
  waitingCount: number;
  /** 준비하지 않은 참가자 수 (방장 제외). */
  notReadyCount: number;
  issueCount: number;
  /** 내가 준비했는지. 방장은 쓰지 않는다. */
  ready: boolean;
  /** 대화상자가 떠 있는 동안 등 스페이스바로 누르지 않아야 할 때. */
  shortcutDisabled?: boolean;
  onStart: () => void;
  onToggleReady: () => void;
  className?: string;
}

/**
 * 화면 아래에 붙어 있는 로비의 단 하나의 주요 행동: 방장은 시작, 참가자는 준비.
 * 준비하면 이름·색을 바꿀 수 없고, 방장이 설정을 바꿔도 준비는 풀리지 않는다.
 */
export function LobbyActions({
  isHost,
  canStart,
  unsaved,
  waitingCount,
  notReadyCount,
  issueCount,
  ready,
  shortcutDisabled = false,
  onStart,
  onToggleReady,
  className,
}: LobbyActionsProps) {
  // 스페이스바로도 시작·준비 버튼을 누를 수 있다.
  useSpaceShortcut(
    shortcutDisabled || (isHost && !canStart)
      ? null
      : isHost
        ? onStart
        : onToggleReady,
  );

  const status = isHost
    ? unsaved
      ? '바꾼 설정을 먼저 저장해 주세요'
      : issueCount > 0
        ? '게임 설정을 먼저 맞춰 주세요'
        : waitingCount > 0
          ? `${waitingCount}명이 아직 접속하지 않았어요`
          : notReadyCount > 0
            ? `${notReadyCount}명이 아직 준비하지 않았어요`
            : '모두 준비됐어요! 게임을 시작해 보세요'
    : ready
      ? '방장이 게임을 시작하길 기다리는 중이에요'
      : '준비가 되면 준비 버튼을 눌러 주세요';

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
          className="relative"
          disabled={!canStart}
          aria-keyshortcuts="Space"
          onClick={onStart}
        >
          <Play className="size-5" aria-hidden />
          게임 시작
          <SpaceHint />
        </Button>
      ) : (
        <Button
          variant={ready ? 'light' : 'primary'}
          fullWidth
          className="relative"
          aria-pressed={ready}
          aria-keyshortcuts="Space"
          onClick={onToggleReady}
        >
          {ready ? (
            <X className="size-5" aria-hidden />
          ) : (
            <Check className="size-5" aria-hidden />
          )}
          {ready ? '준비 취소' : '준비'}
          <SpaceHint />
        </Button>
      )}
    </section>
  );
}
