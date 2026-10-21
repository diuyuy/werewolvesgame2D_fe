import { cn } from '@/lib/cn';
import { useId, type ReactNode } from 'react';

interface LobbyColumnProps {
  title: string;
  /** 제목 오른쪽에 붙는 숫자 등. */
  count?: ReactNode;
  /** 머리줄 오른쪽 끝에 두는 버튼·배지. */
  actions?: ReactNode;
  /** 본문 아래에 고정되는 영역. */
  footer?: ReactNode;
  /** 머리줄 배경색 클래스. 기본은 나무 표지판색. */
  headerTone?: string;
  className?: string;
  children: ReactNode;
}

/**
 * 로비의 한 열: 색 머리줄 + 종이 본문.
 * 패널을 나란히 놓는 화면(panels)에서는 화면 높이에 맞추고 본문만 스크롤한다.
 */
export function LobbyColumn({
  title,
  count,
  actions,
  footer,
  headerTone = 'bg-bark',
  className,
  children,
}: LobbyColumnProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn('flex min-h-0 min-w-0 flex-col gap-2', className)}
    >
      <header
        className={cn(
          'flex min-h-12 items-center gap-2 rounded-panel border-3 border-line px-4 text-parchment shadow-chunky short:min-h-9 short:px-3',
          headerTone,
        )}
      >
        <h2
          id={titleId}
          className="min-w-0 flex-1 truncate text-title short:text-lead"
        >
          {title}
        </h2>
        {count !== undefined && (
          <span className="font-display text-title tabular-nums short:text-lead">
            {count}
          </span>
        )}
        {actions}
      </header>
      <div className="flex flex-col gap-2 rounded-panel border-3 border-line bg-surface p-2 shadow-chunky-lg panels:min-h-0 panels:flex-1 scrollbar-chunky panels:overflow-y-auto short:p-1.5">
        {children}
      </div>
      {footer}
    </section>
  );
}
