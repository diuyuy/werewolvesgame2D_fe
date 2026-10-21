export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

let probe: HTMLDivElement | null = null;

/**
 * 노치·홈 인디케이터에 가려지는 화면 가장자리 폭 (CSS px).
 * env()는 JS에서 바로 읽을 수 없으므로 --safe-* 를 padding으로 받은 숨은 요소의 계산값을 읽는다.
 */
export function readSafeAreaInsets(): SafeAreaInsets {
  if (!probe) {
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;' +
      'padding:var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left);';
    document.body.appendChild(probe);
  }
  const style = getComputedStyle(probe);
  return {
    top: parseFloat(style.paddingTop) || 0,
    right: parseFloat(style.paddingRight) || 0,
    bottom: parseFloat(style.paddingBottom) || 0,
    left: parseFloat(style.paddingLeft) || 0,
  };
}
