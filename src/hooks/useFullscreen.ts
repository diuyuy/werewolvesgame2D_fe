import { enterFullscreen, exitFullscreen } from '@/lib/display-mode';
import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
}

const getSnapshot = () => document.fullscreenElement !== null;

/** 전체화면 여부. 뒤로가기 제스처 등으로 브라우저가 전체화면을 풀어도 따라간다. */
export function useFullscreen() {
  const isFullscreen = useSyncExternalStore(subscribe, getSnapshot);

  const toggle = () => {
    if (isFullscreen) exitFullscreen();
    else enterFullscreen();
  };

  return { isFullscreen, toggle };
}
