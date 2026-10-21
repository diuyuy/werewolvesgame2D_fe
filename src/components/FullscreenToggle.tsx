import { useFullscreen } from '@/hooks/useFullscreen';
import { cn } from '@/lib/cn';
import {
  isFullscreenSupported,
  isStandalone,
  isTouchDevice,
} from '@/lib/display-mode';
import { Maximize, Minimize } from 'lucide-react';

/**
 * 모바일 브라우저에서 주소창을 숨기는 전체화면 전환 버튼.
 * 입장할 때 자동으로 켜지지만 뒤로가기 제스처 등으로 풀리면 이 버튼으로 다시 켠다.
 * 설치한 앱으로 실행 중이거나(이미 주소창 없음) 전체화면을 지원하지 않는 iPhone, 데스크톱에서는 숨긴다.
 */
interface FullscreenToggleProps {
  /** floating: 게임 화면 위에 띄우는 스티커 버튼, plain: 패널 머리글 안의 아이콘 버튼 */
  variant?: 'floating' | 'plain';
  className?: string;
}

const variantClasses = {
  floating:
    'size-10 border-3 border-line bg-surface text-text shadow-chunky-sm active:translate-y-0.5 active:shadow-none',
  plain: 'size-9 transition-colors hover:bg-surface-sunken short:size-8',
};

export function FullscreenToggle({
  variant = 'floating',
  className,
}: FullscreenToggleProps) {
  const { isFullscreen, toggle } = useFullscreen();

  if (isStandalone() || !isFullscreenSupported() || !isTouchDevice()) {
    return null;
  }

  const label = isFullscreen ? '전체화면 끄기' : '전체화면으로 보기';
  const Icon = isFullscreen ? Minimize : Maximize;

  return (
    <button
      type="button"
      className={cn(
        'grid shrink-0 cursor-pointer place-items-center rounded-control',
        variantClasses[variant],
        className,
      )}
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <Icon aria-hidden className="size-5" />
    </button>
  );
}
