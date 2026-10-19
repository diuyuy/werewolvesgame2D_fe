import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

type ButtonVariant =
  'primary' | 'secondary' | 'light' | 'danger' | 'success' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ComponentProps<'button'> {
  /** primary는 화면당 하나만 — 가로등 불빛처럼 눈에 띄는 단 하나의 행동 */
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** 요청 처리 중. 누를 수 없지만 disabled처럼 흐리게 바꾸지 않고 모습을 그대로 둔다. */
  pending?: boolean;
}

// 누르면 그림자만큼 내려앉는 스티커 버튼
const raisedClasses =
  'border-line shadow-chunky active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--line)] disabled:shadow-none';

const variantClasses: Record<ButtonVariant, string> = {
  primary: cn(raisedClasses, 'bg-lantern text-ink hover:bg-[#f7c552]'),
  secondary: cn(raisedClasses, 'bg-bark text-parchment hover:bg-bark-light'),
  light: cn(raisedClasses, 'bg-white text-ink hover:bg-cloak-white'),
  danger: cn(raisedClasses, 'bg-blood text-parchment hover:bg-[#c93a31]'),
  success: cn(raisedClasses, 'bg-moss text-parchment hover:bg-[#5fae4b]'),
  ghost: 'border-transparent text-text hover:bg-surface-sunken',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-body',
  md: 'min-h-11 px-5 text-lead',
  lg: 'min-h-14 px-7 text-title',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  pending = false,
  type = 'button',
  className,
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border-3 font-display',
        'transition-[translate,box-shadow,background-color] duration-100 ease-out',
        'disabled:pointer-events-none disabled:opacity-45',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        // 키보드로 눌러도 click이 오므로 onClick도 막는다.
        pending && 'pointer-events-none',
        className,
      )}
      aria-disabled={pending || undefined}
      aria-busy={pending || undefined}
      onClick={pending ? undefined : onClick}
      {...props}
    />
  );
}
