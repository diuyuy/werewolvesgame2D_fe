import { Button } from '@/components/Button';
import { cn } from '@/lib/cn';
import { Crown } from 'lucide-react';
import { useSpaceShortcut } from '../hooks/useSpaceShortcut';
import {
  BOTTOM_ACTION_BUTTON,
  BOTTOM_ACTION_ICON,
  BOTTOM_ACTION_POSITION,
} from './bottomAction';
import { SpaceHint } from './SpaceHint';

interface NominateControlProps {
  hidden: boolean;
  disabled: boolean;
  /** 제출한 지명의 응답을 기다리는 중. 버튼 모습은 그대로 두고 누르지 못하게 한다. */
  pending: boolean;
  /** 확인 창이 떠 있는 동안 등 스페이스바로 지명하지 않아야 할 때. */
  shortcutDisabled?: boolean;
  onNominate: () => void;
}

/** 시장 승계 페이즈에 지명 권한자(사망한 이전 시장)에게만 보이는 지명 버튼. 위치·크기는 투표 버튼과 같다. */
export function NominateControl({
  hidden,
  disabled,
  pending,
  shortcutDisabled = false,
  onNominate,
}: NominateControlProps) {
  // 스페이스바로도 지명하기를 누를 수 있다.
  useSpaceShortcut(
    hidden || disabled || pending || shortcutDisabled ? null : onNominate,
  );

  return (
    <div className={BOTTOM_ACTION_POSITION} hidden={hidden}>
      <Button
        variant="primary"
        size="sm"
        className={cn('relative', BOTTOM_ACTION_BUTTON)}
        disabled={disabled}
        pending={pending}
        aria-keyshortcuts="Space"
        onClick={onNominate}
      >
        <Crown className={BOTTOM_ACTION_ICON} aria-hidden />
        지명하기
        <SpaceHint />
      </Button>
    </div>
  );
}
