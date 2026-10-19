import { Button } from '@/components/Button';
import type { Phase } from '@/types/types';
import { PHASE_BUTTON } from '../phases';

interface PhaseButtonProps {
  phase: Phase;
  onClick: () => void;
}

/** 화면 확인용으로 다음 페이즈로 넘기는 버튼. 넘길 페이즈가 없으면 그리지 않는다. */
export function PhaseButton({ phase, onClick }: PhaseButtonProps) {
  const config = PHASE_BUTTON[phase];
  if (!config) return null;

  return (
    <Button
      variant="secondary"
      size="sm"
      className="absolute top-4 left-4 sm:top-6 sm:left-6"
      onClick={onClick}
    >
      <config.Icon className="size-4" aria-hidden />
      {config.label}
    </Button>
  );
}
