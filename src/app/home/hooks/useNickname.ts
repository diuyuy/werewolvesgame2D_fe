import { useRef, useState } from 'react';
import { nicknameSchema } from '../schemas';

/** 방 생성·입장 폼이 닉네임을 검증하고 오류를 되돌려 주는 통로 */
export interface NicknameControl {
  /** 유효하면 다듬은 닉네임을, 아니면 오류를 표시하고 null을 돌려준다. */
  ensure: () => string | null;
  reject: (message: string) => void;
}

export function useNickname() {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);

  const change = (next: string) => {
    setValue(next);
    setError(undefined);
  };

  const reject = (message: string) => {
    setError(message);
    inputRef.current?.focus();
  };

  const ensure = () => {
    const result = nicknameSchema.safeParse(value);
    if (!result.success) {
      reject(result.error.issues[0].message);
      return null;
    }
    return result.data;
  };

  const control: NicknameControl = { ensure, reject };
  return { value, error, inputRef, change, control };
}
