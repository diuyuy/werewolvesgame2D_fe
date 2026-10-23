/**
 * 버튼 우측 상단 모서리에 붙는 단축키 안내. 마우스처럼 정밀한 포인터가 있는 데스크톱에서만 보인다.
 * 버튼에 `relative`와 `aria-keyshortcuts`를 함께 준다. 화면 낭독기는 aria-keyshortcuts로 읽으므로 안내는 숨긴다.
 */
export function KeyHint({ label }: { label: string }) {
  return (
    <kbd
      aria-hidden
      className="pointer-events-none absolute -top-4 -right-4 hidden rounded-sm border-2 border-line bg-parchment px-1.5 py-0.5 font-display text-caption leading-none text-ink shadow-chunky-sm pointer-fine:block"
    >
      {label}
    </kbd>
  );
}

/** 스페이스바 단축키 안내. 버튼에 `relative`와 `aria-keyshortcuts="Space"`를 함께 준다. */
export function SpaceHint() {
  return <KeyHint label="Space" />;
}
