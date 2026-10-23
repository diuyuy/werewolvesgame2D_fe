import { useEffect } from 'react';

/**
 * 데스크톱에서 code(KeyboardEvent.code) 키를 누르면 onPress를 부른다. null이면 키를 듣지 않는다.
 * 입력란에서는 글자를 입력하므로 가로채지 않는다. 한글 입력 중에도 같은 자리의 키로 동작하도록 key 대신 code로 비교하고,
 * Ctrl·Cmd 등과 함께 누른 브라우저 단축키는 건드리지 않는다.
 */
export function useKeyShortcut(code: string, onPress: (() => void) | null) {
  useEffect(() => {
    if (!onPress) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== code || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          // 버튼에 포커스가 있으면 스페이스바가 그 버튼을 누르므로 스페이스바만 가로채지 않는다.
          code === 'Space'
            ? 'button, input, textarea, select, [contenteditable]'
            : 'input, textarea, select, [contenteditable]',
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
  }, [code, onPress]);
}

/**
 * 데스크톱에서 스페이스바를 누르면 onPress를 부른다. null이면 스페이스바를 듣지 않는다.
 * 버튼에 포커스가 있으면 스페이스바가 그 버튼을 누르고, 입력란에서는 글자를 입력하므로 가로채지 않는다.
 */
export function useSpaceShortcut(onPress: (() => void) | null) {
  useKeyShortcut('Space', onPress);
}
