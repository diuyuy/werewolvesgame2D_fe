import { Button } from '@/components/Button';
import { cn } from '@/lib/cn';
import type { PlayerId, VoteChoice } from '@/types/types';
import { Flag, SkipForward, Vote } from 'lucide-react';
import { useKeyShortcut, useSpaceShortcut } from '../hooks/useKeyShortcut';
import {
  BOTTOM_ACTION_BUTTON,
  BOTTOM_ACTION_ICON,
  BOTTOM_ACTION_ROW,
} from './bottomAction';
import { KeyHint, SpaceHint } from './KeyHint';

interface VoteControlsProps {
  hidden: boolean;
  canSkip: boolean;
  skipCount: number;
  myVote: VoteChoice | null;
  selectedTargetId: PlayerId | null;
  /** 제출한 투표의 응답을 기다리는 중. 버튼 모습은 그대로 두고 누르지 못하게 한다. */
  pending: boolean;
  /** 확인 창이 떠 있는 동안 등 스페이스바로 투표하지 않아야 할 때. */
  shortcutDisabled?: boolean;
  onVote: (vote: VoteChoice) => void;
  /** 늑대 투표에서 고른 대상을 다른 늑대에게 제안한다. 없으면 제안하기 버튼을 숨긴다. */
  onPropose?: (targetId: PlayerId) => void;
}

/** 건너뛰기(또는 제안하기)·투표하기 버튼. 높이가 낮으면 세로로 두고 투표하기를 위에 둔다. */
export function VoteControls({
  hidden,
  canSkip,
  skipCount,
  myVote,
  selectedTargetId,
  pending,
  shortcutDisabled = false,
  onVote,
  onPropose,
}: VoteControlsProps) {
  // 스페이스바로도 투표하기를 누를 수 있다.
  useSpaceShortcut(
    hidden || shortcutDisabled || pending || selectedTargetId === null
      ? null
      : () => onVote(selectedTargetId),
  );
  // E 키로 제안하기를 누를 수 있다.
  useKeyShortcut(
    'KeyE',
    hidden ||
      shortcutDisabled ||
      pending ||
      selectedTargetId === null ||
      !onPropose
      ? null
      : () => onPropose(selectedTargetId),
  );

  return (
    <div className={BOTTOM_ACTION_ROW} hidden={hidden}>
      <Button
        variant="light"
        size="sm"
        className={cn('relative', BOTTOM_ACTION_BUTTON)}
        hidden={!canSkip}
        aria-pressed={myVote === 'SKIP'}
        pending={pending}
        onClick={() => onVote('SKIP')}
      >
        <SkipForward className={BOTTOM_ACTION_ICON} aria-hidden />
        건너뛰기
        <span
          className="absolute -top-2.5 -right-2.5 inline-flex min-w-6 items-center justify-center rounded-full border-2 border-line bg-blood px-1 font-display text-caption text-parchment shadow-chunky-sm roomy:-top-3 roomy:-right-3 roomy:min-w-7 roomy:px-1.5"
          aria-label={`건너뛰기 ${skipCount}표`}
        >
          {skipCount}
        </span>
      </Button>
      <Button
        variant="light"
        size="sm"
        className={cn('relative', BOTTOM_ACTION_BUTTON)}
        hidden={!onPropose}
        disabled={selectedTargetId === null}
        pending={pending}
        aria-keyshortcuts="E"
        onClick={() => selectedTargetId && onPropose?.(selectedTargetId)}
      >
        <Flag className={BOTTOM_ACTION_ICON} aria-hidden />
        제안하기
        <KeyHint label="E" />
      </Button>
      <Button
        variant="primary"
        size="sm"
        className={cn('relative', BOTTOM_ACTION_BUTTON)}
        disabled={selectedTargetId === null}
        pending={pending}
        aria-keyshortcuts="Space"
        onClick={() => selectedTargetId && onVote(selectedTargetId)}
      >
        <Vote className={BOTTOM_ACTION_ICON} aria-hidden />
        투표하기
        <SpaceHint />
      </Button>
    </div>
  );
}
