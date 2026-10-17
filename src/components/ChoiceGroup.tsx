import { createContext, use, type ChangeEvent, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ChoiceGroupContextValue {
  name: string;
  value: string | null;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const ChoiceGroupContext = createContext<ChoiceGroupContextValue | null>(null);

interface ChoiceGroupProps extends ChoiceGroupContextValue {
  legend: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

/**
 * 투표·능력 대상 선택처럼 여러 선택지 중 하나를 고르는 그룹.
 * 네이티브 radio를 사용하므로 방향키·Tab 키보드 조작이 그대로 동작한다.
 */
export function ChoiceGroup({
  legend,
  description,
  children,
  className,
  ...context
}: ChoiceGroupProps) {
  return (
    <fieldset className={cn('flex min-w-0 flex-col gap-3', className)}>
      <legend className="mb-1 font-display text-lead">{legend}</legend>
      {description && (
        <p className="-mt-2 text-caption text-text-muted">{description}</p>
      )}
      <ChoiceGroupContext value={context}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3">
          {children}
        </div>
      </ChoiceGroupContext>
    </fieldset>
  );
}

interface ChoiceOptionProps {
  value: string;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** 선택되면 카드가 들리고 도장이 찍힌다 — 색에만 의존하지 않도록 체크 표식을 함께 쓴다. */
export function ChoiceOption({
  value,
  children,
  disabled,
  className,
}: ChoiceOptionProps) {
  const context = use(ChoiceGroupContext);
  if (!context) {
    throw new Error('ChoiceOption은 ChoiceGroup 안에서 사용해야 합니다.');
  }

  const selected = context.value === value;
  const isDisabled = disabled || context.disabled;

  return (
    <label
      className={cn(
        'relative flex cursor-pointer flex-col items-center gap-2 rounded-panel border-3 border-line p-3 text-center',
        'transition-[translate,box-shadow,background-color] duration-150 ease-pop',
        'has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus has-focus-visible:outline-dashed',
        selected
          ? '-translate-y-1.5 bg-lantern text-ink shadow-chunky-lg'
          : 'bg-surface text-text shadow-chunky hover:bg-surface-sunken',
        isDisabled && 'pointer-events-none opacity-45 shadow-none',
        className,
      )}
    >
      <input
        type="radio"
        name={context.name}
        value={value}
        checked={selected}
        disabled={isDisabled}
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          context.onChange(event.target.value)
        }
        className="sr-only"
      />
      {selected && (
        <span
          aria-hidden="true"
          className="absolute -top-3 -right-3 grid size-8 animate-stamp place-items-center rounded-full border-3 border-line bg-blood text-parchment"
        >
          <Check className="size-4" strokeWidth={4} />
        </span>
      )}
      {children}
    </label>
  );
}
