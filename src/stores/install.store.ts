import { isIOS, isStandalone, isTouchDevice } from '@/lib/display-mode';
import { create } from 'zustand';

/** Chrome 계열이 앱 설치가 가능해지면 보내는 이벤트. 표준 타입에 없어 직접 정의한다. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * prompt: 설치 창을 띄울 수 있음(Android 등), ios: 홈 화면 추가 방법을 안내해야 함,
 * null: 이미 설치한 앱으로 실행 중이거나 설치할 수 없음.
 */
export type InstallMethod = 'prompt' | 'ios' | null;

interface InstallStore {
  method: InstallMethod;
  dismissed: boolean;
  install: () => Promise<void>;
  dismiss: () => void;
}

const DISMISSED_KEY = 'install-banner-dismissed';

function readDismissed() {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;

export const useInstallStore = create<InstallStore>()((set) => ({
  // iOS는 설치 이벤트가 없어 처음부터 안내 대상이다.
  method: !isStandalone() && isIOS() ? 'ios' : null,
  dismissed: readDismissed(),

  install: async () => {
    if (!deferredPrompt) return;
    const event = deferredPrompt;
    // 설치 창은 이벤트당 한 번만 띄울 수 있다.
    deferredPrompt = null;
    set({ method: null });
    await event.prompt();
  },

  dismiss: () => {
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // 저장하지 못하면 이번 방문 동안만 숨긴다.
    }
    set({ dismissed: true });
  },
}));

// 설치 이벤트는 화면이 그려지기 전에 올 수 있어 모듈을 불러올 때 바로 듣는다.
// 데스크톱은 주소창 때문에 화면이 좁아지지 않으므로 안내하지 않고 브라우저 기본 설치 버튼에 맡긴다.
window.addEventListener('beforeinstallprompt', (event) => {
  if (!isTouchDevice()) return;
  // 브라우저 기본 설치 안내 대신 배너의 버튼으로 띄운다.
  event.preventDefault();
  deferredPrompt = event as BeforeInstallPromptEvent;
  useInstallStore.setState({ method: 'prompt' });
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  useInstallStore.setState({ method: null });
});
