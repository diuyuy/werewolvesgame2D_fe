/** 초를 m:ss 형식으로 바꾼다. 소수는 올리고 음수는 0으로 본다. */
export function formatSeconds(seconds: number) {
  const safe = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
