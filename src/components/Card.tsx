import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

type CardVariant = 'surface' | 'wood' | 'notice';

interface CardProps extends ComponentProps<'section'> {
  /**
   * surface: 낮엔 게시판 종이, 밤엔 달빛 패널 (기본)
   * wood: 나무 표지판 — 페이즈 안내 등 고정 정보
   * notice: 붉은 테두리 공고문 — 사망·처형 같은 중대한 알림
   */
  variant?: CardVariant;
}

const variantClasses: Record<CardVariant, string> = {
  surface: 'bg-surface text-text',
  wood: 'bg-bark text-parchment',
  notice: 'bg-parchment text-ink outline-3 outline-blood -outline-offset-8',
};

export function Card({ variant = 'surface', className, ...props }: CardProps) {
  return (
    <section
      className={cn(
        'rounded-panel border-3 border-line p-5 shadow-chunky-lg sm:p-6',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<'header'>) {
  return (
    <header className={cn('mb-4 flex flex-col gap-1', className)} {...props} />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('text-title', className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-body opacity-80', className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-4', className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<'footer'>) {
  return (
    <footer
      className={cn(
        'mt-5 flex flex-wrap items-center justify-end gap-3',
        className,
      )}
      {...props}
    />
  );
}
