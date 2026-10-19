import { Button } from '@/components/Button';
import { Crosshair } from 'lucide-react';
import {
  BOTTOM_ACTION_BUTTON,
  BOTTOM_ACTION_ICON,
  BOTTOM_ACTION_POSITION,
} from './bottomAction';

interface ShootControlProps {
  hidden: boolean;
  disabled: boolean;
  /** 제출한 사격의 응답을 기다리는 중. 버튼 모습은 그대로 두고 누르지 못하게 한다. */
  pending: boolean;
  onShoot: () => void;
}

/** 사냥꾼·독재자 페이즈에 사격자 본인에게만 보이는 사격 버튼. 위치·크기는 투표 버튼과 같다. */
export function ShootControl({
  hidden,
  disabled,
  pending,
  onShoot,
}: ShootControlProps) {
  return (
    <div className={BOTTOM_ACTION_POSITION} hidden={hidden}>
      <Button
        variant="danger"
        size="sm"
        className={BOTTOM_ACTION_BUTTON}
        disabled={disabled}
        pending={pending}
        onClick={onShoot}
      >
        <Crosshair className={BOTTOM_ACTION_ICON} aria-hidden />
        사격하기
      </Button>
    </div>
  );
}
