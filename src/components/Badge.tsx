import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

type BadgeTone = 'citizen' | 'werewolf' | 'independent' | 'mayor' | 'neutral';

interface BadgeProps extends ComponentProps<'span'> {
  tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  citizen: 'bg-team-citizen text-parchment',
  werewolf: 'bg-team-werewolf text-parchment',
  independent: 'bg-team-independent text-parchment',
  mayor: 'bg-lantern text-ink',
  neutral: 'bg-surface-sunken text-text',
};

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border-2 border-line px-2.5 py-0.5 font-display text-caption shadow-chunky-sm',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
