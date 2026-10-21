/** 홈 화면에 설치한 앱(PWA)으로 실행 중인지. iOS는 display-mode 대신 navigator.standalone으로 알린다. */
export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone·iPad. iPadOS는 Mac처럼 보고하므로 터치 지원 여부로 가려낸다. */
export function isIOS() {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
  );
}

/** 휴대폰·태블릿처럼 손가락으로 조작하는 기기. 데스크톱에서는 전체화면을 자동으로 켜지 않는다. */
export function isTouchDevice() {
  return window.matchMedia('(pointer: coarse)').matches;
}

/** 요소 전체화면을 지원하는지. iPhone Safari는 지원하지 않는다. */
export function isFullscreenSupported() {
  return document.fullscreenEnabled === true;
}

/**
 * 모바일에서 주소창을 숨기려고 전체화면으로 바꾼다. 사용자 입력(클릭) 직후에만 허용된다.
 * 이미 설치한 앱으로 실행 중이거나 지원하지 않으면 아무것도 하지 않는다.
 */
export function enterFullscreen() {
  if (
    isStandalone() ||
    !isFullscreenSupported() ||
    document.fullscreenElement
  ) {
    return;
  }
  // 사용자 입력 없이 불렸거나 거부되면 그냥 일반 화면으로 둔다.
  document.documentElement
    .requestFullscreen({ navigationUI: 'hide' })
    .catch(() => {});
}

export function exitFullscreen() {
  if (!document.fullscreenElement) return;
  document.exitFullscreen().catch(() => {});
}
