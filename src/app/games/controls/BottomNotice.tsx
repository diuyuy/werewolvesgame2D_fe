import { cn } from '@/lib/cn';
import { BOTTOM_ACTION_POSITION } from './bottomAction';

/** 버튼 줄과 같은 자리(하단 가운데, 높이가 낮으면 우측 하단)에 띄우는 안내 문구. */
export function BottomNotice({ children }: { children: string }) {
  return (
    <p
      className={cn(
        BOTTOM_ACTION_POSITION,
        'w-max max-w-[calc(100%-2rem)] rounded-control border-3 border-line bg-surface px-4 py-2 text-center font-display text-body text-text shadow-chunky roomy:px-5 roomy:text-lead',
      )}
    >
      {children}
    </p>
  );
}
