import { cn } from '@/lib/cn';
import { Minus, Plus } from 'lucide-react';
import { useId, type ComponentProps } from 'react';

interface NumberStepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  /** 화면에 보이는 값 형식. 기본은 숫자 그대로. */
  format?: (value: number) => string;
  onChange: (value: number) => void;
}

/** 인원 수·제한 시간처럼 범위 안에서 한 칸씩 올리고 내리는 값. */
export function NumberStepper({
  label,
  value,
  min,
  max,
  step = 1,
  disabled,
  format = String,
  onChange,
}: NumberStepperProps) {
  const labelId = useId();

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
    >
      <span id={labelId} className="font-display text-body">
        {label}
      </span>
      <div className="ml-auto flex items-center gap-1.5">
        <StepButton
          aria-label={`${label} 줄이기`}
          disabled={disabled || value <= min}
          onClick={() => onChange(Math.max(min, value - step))}
        >
          <Minus className="size-4" strokeWidth={3} aria-hidden />
        </StepButton>
        <output
          aria-live="polite"
          className="min-w-12 text-center font-display text-lead tabular-nums short:min-w-10 short:text-body"
        >
          {format(value)}
        </output>
        <StepButton
          aria-label={`${label} 늘리기`}
          disabled={disabled || value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
        >
          <Plus className="size-4" strokeWidth={3} aria-hidden />
        </StepButton>
      </div>
    </div>
  );
}

interface StepButtonProps extends ComponentProps<'button'> {
  /** sm: 진영 머리줄처럼 좁은 곳에 넣는 작은 버튼. */
  size?: 'md' | 'sm';
}

export function StepButton({
  size = 'md',
  className,
  ...props
}: StepButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'grid shrink-0 cursor-pointer place-items-center rounded-control border-3 border-line bg-surface text-text shadow-chunky-sm',
        size === 'md' ? 'size-9 short:size-7' : 'size-7 short:size-6',
        'transition-[translate,box-shadow] duration-100 active:translate-y-0.5 active:shadow-none',
        'disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none',
        className,
      )}
      {...props}
    />
  );
}
