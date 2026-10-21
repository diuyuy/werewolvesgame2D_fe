import { cn } from '@/lib/cn';
import {
  useToastStore,
  type ToastItem,
  type ToastTone,
} from '@/stores/toast.store';
import { CircleAlert, Info, X } from 'lucide-react';
import { useEffect } from 'react';

/** 읽을 시간을 주되 화면에 오래 남지 않도록 몇 초 뒤 스스로 닫는다. */
const TOAST_DURATION_MS = 4_000;

const toneClasses: Record<ToastTone, string> = {
  error: 'bg-blood text-parchment',
  info: 'bg-bark text-parchment',
};

const toneIcons: Record<ToastTone, typeof Info> = {
  error: CircleAlert,
  info: Info,
};

/**
 * 앱 전체에 하나만 두는 알림 영역. 화면 위쪽 가운데에 쌓인다.
 * 로비의 시작 버튼처럼 아래에 붙은 요소를 가리지 않도록 위에 둔다.
 */
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-safe-3 z-50 flex flex-col items-center gap-2 px-safe-4 short:top-safe-2"
    >
      {toasts.map((item) => (
        <Toast key={item.id} toast={item} />
      ))}
    </div>
  );
}

interface ToastProps {
  toast: ToastItem;
}

function Toast({ toast }: ToastProps) {
  const dismiss = useToastStore((state) => state.dismiss);
  const Icon = toneIcons[toast.tone];

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [dismiss, toast.id]);

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-panel border-3 border-line px-3 py-2.5 shadow-chunky',
        'transition-[opacity,translate] duration-200 ease-out starting:-translate-y-2 starting:opacity-0',
        toneClasses[toast.tone],
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 font-display text-body break-keep">
        {toast.message}
      </p>
      <button
        type="button"
        aria-label="알림 닫기"
        onClick={() => dismiss(toast.id)}
        className="-m-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-control opacity-80 hover:opacity-100"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
