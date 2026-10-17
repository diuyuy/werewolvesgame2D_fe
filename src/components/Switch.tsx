import { useId } from 'react';
import { cn } from '@/lib/cn';

interface SwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  className,
}: SwitchProps) {
  const labelId = useId();
  const descriptionId = useId();

  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="flex flex-col">
        <span id={labelId} className="font-display text-lead">
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="text-caption text-text-muted">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-9 w-16 shrink-0 cursor-pointer items-center rounded-full border-3 border-line shadow-chunky-sm transition-colors',
          'disabled:cursor-not-allowed disabled:opacity-45',
          checked ? 'bg-moss' : 'bg-surface-sunken',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-1/2 size-6 -translate-y-1/2 rounded-full border-3 border-line transition-[left,background-color] duration-150 ease-pop',
            checked
              ? 'left-[calc(100%-1.75rem)] bg-lantern'
              : 'left-0.5 bg-parchment',
          )}
        />
        <span className="sr-only">{checked ? '켜짐' : '꺼짐'}</span>
      </button>
    </div>
  );
}
