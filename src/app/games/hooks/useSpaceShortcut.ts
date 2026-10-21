import { useEffect } from 'react';

/**
 * 데스크톱에서 스페이스바를 누르면 onPress를 부른다. null이면 스페이스바를 듣지 않는다.
 * 버튼에 포커스가 있으면 스페이스바가 그 버튼을 누르고, 입력란에서는 글자를 입력하므로 가로채지 않는다.
 */
export function useSpaceShortcut(onPress: (() => void) | null) {
  useEffect(() => {
    if (!onPress) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          'button, input, textarea, select, [contenteditable]',
        )
      ) {
        return;
      }
      event.preventDefault();
      onPress();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onPress]);
}
