import { useId, type ComponentProps } from 'react';
import { cn } from '@/lib/cn';

interface TextFieldProps extends ComponentProps<'input'> {
  /** 플레이스홀더만으로 기대값을 설명하지 않도록 레이블은 필수 */
  label: string;
  hint?: string;
  /** 마을 말투의 오류 문구 (예: "이미 마을에 같은 이름이 있어요") */
  error?: string;
}

export function TextField({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="font-display text-lead">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          'min-h-12 w-full rounded-control border-3 border-line bg-surface-sunken px-4 text-body text-text shadow-sunken',
          'caret-blood placeholder:text-text-muted',
          'focus-visible:bg-surface',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-blood',
        )}
        {...props}
      />
      {message && (
        <p
          id={messageId}
          className={cn(
            'flex items-center gap-1.5 text-caption',
            error ? 'font-medium text-blood' : 'text-text-muted',
          )}
        >
          {error && <span aria-hidden="true">✕</span>}
          {message}
        </p>
      )}
    </div>
  );
}
