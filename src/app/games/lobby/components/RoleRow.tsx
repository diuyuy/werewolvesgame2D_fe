import { cn } from '@/lib/cn';
import { ROLE_DESCRIPTIONS, ROLE_ICON_URLS, ROLE_LABELS } from '@/lib/roles';
import type { RoleId } from '@/types/types';
import type { ComponentProps, ReactNode } from 'react';

interface RoleRowProps extends Omit<ComponentProps<'button'>, 'children'> {
  role: RoleId;
  /** 구분별 배경색 클래스 (ROLE_GROUP_TONES[...].row). */
  tone: string;
  /** 오른쪽 끝에 붙는 상태 아이콘. */
  trailing?: ReactNode;
}

/** 아이콘 타일 + 직업 이름으로 된 한 줄짜리 직업 버튼. */
export function RoleRow({
  role,
  tone,
  trailing,
  className,
  ...props
}: RoleRowProps) {
  return (
    <button
      type="button"
      title={ROLE_DESCRIPTIONS[role]}
      className={cn(
        'flex w-full cursor-pointer items-center gap-2 rounded-control border-3 border-line p-1 pr-2 text-parchment shadow-chunky-sm',
        'transition-[translate,box-shadow,opacity] duration-100 enabled:active:translate-y-0.5 enabled:active:shadow-none',
        'disabled:cursor-default',
        tone,
        className,
      )}
      {...props}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-[0.5rem] border-2 border-line bg-white short:size-8">
        <img
          src={ROLE_ICON_URLS[role]}
          alt=""
          className="size-6 short:size-5"
        />
      </span>
      <span className="min-w-0 flex-1 truncate text-center font-display text-lead short:text-body">
        {ROLE_LABELS[role]}
      </span>
      {trailing && <span className="grid size-5 shrink-0">{trailing}</span>}
    </button>
  );
}
