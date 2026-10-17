import { cn } from '@/lib/cn';

interface PhaseTimerProps {
  /** 남은 시간 (초) */
  remaining: number;
  /** 페이즈 전체 시간 (초) */
  total: number;
  label: string;
  /** 이 값 이하로 남으면 위험 색으로 바뀐다 (기본 10초) */
  urgentAt?: number;
  className?: string;
}

function formatSeconds(seconds: number) {
  const safe = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** 타들어가는 심지처럼 줄어드는 페이즈 제한 시간 표시 */
export function PhaseTimer({
  remaining,
  total,
  label,
  urgentAt = 10,
  className,
}: PhaseTimerProps) {
  const ratio = total > 0 ? Math.min(1, Math.max(0, remaining / total)) : 0;
  const urgent = remaining <= urgentAt;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-display text-body">{label}</span>
        <span
          className={cn(
            'font-display text-title tabular-nums',
            urgent && 'text-blood',
          )}
        >
          {formatSeconds(remaining)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} 남은 시간`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.max(0, Math.ceil(remaining))}
        aria-valuetext={`${formatSeconds(remaining)} 남음`}
        className="h-4 overflow-hidden rounded-full border-3 border-line bg-surface-sunken"
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-1000 ease-linear',
            urgent ? 'bg-blood' : 'bg-lantern',
          )}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
