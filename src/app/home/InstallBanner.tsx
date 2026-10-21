import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { cn } from '@/lib/cn';
import { useInstallStore } from '@/stores/install.store';
import { Download, Share, SquarePlus, X } from 'lucide-react';

/**
 * 홈 화면에 앱으로 추가하면 주소창 없이 꽉 찬 화면으로 즐길 수 있다고 알리는 배너.
 * Android 등은 설치 창을 바로 띄우고, 설치 창이 없는 iOS는 공유 → 홈 화면에 추가 방법을 보여 준다.
 */
export function InstallBanner({ className }: { className?: string }) {
  const method = useInstallStore((state) => state.method);
  const dismissed = useInstallStore((state) => state.dismissed);
  const install = useInstallStore((state) => state.install);
  const dismiss = useInstallStore((state) => state.dismiss);

  if (!method || dismissed) return null;

  return (
    <Card
      className={cn('flex items-start gap-3', className)}
      aria-labelledby="install-banner-title"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-control border-3 border-line bg-lantern text-ink">
        <Download aria-hidden className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <p id="install-banner-title" className="font-display text-lead">
            앱으로 설치하기
          </p>
          <p className="text-caption text-text-muted">
            홈 화면에 추가하면 주소창 없이 넓은 화면으로 즐길 수 있어요.
          </p>
        </div>
        {method === 'prompt' ? (
          <Button
            variant="light"
            size="sm"
            className="self-start"
            onClick={() => void install()}
          >
            <Download aria-hidden className="size-4" />
            설치하기
          </Button>
        ) : (
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-caption">
            <li className="flex items-center gap-1">
              <Share aria-hidden className="size-4" />
              <span className="font-medium">공유</span>
            </li>
            <li aria-hidden>→</li>
            <li className="flex items-center gap-1">
              <SquarePlus aria-hidden className="size-4" />
              <span className="font-medium">홈 화면에 추가</span>
            </li>
          </ol>
        )}
      </div>
      <button
        type="button"
        aria-label="설치 안내 닫기"
        title="닫기"
        onClick={dismiss}
        className="-mt-1 -mr-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-control transition-colors hover:bg-surface-sunken"
      >
        <X aria-hidden className="size-5" />
      </button>
    </Card>
  );
}
