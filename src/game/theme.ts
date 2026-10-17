import Phaser from 'phaser';

/**
 * CSS 변수 값은 런타임에 바뀌지 않으므로 한 번 읽은 값을 재사용한다.
 * getComputedStyle은 스타일 재계산을 일으킬 수 있어 매 프레임·매 갱신마다 부르지 않는다.
 */
const varCache = new Map<string, string>();
const colorCache = new Map<string, number>();

export function cssVar(name: string): string {
  const cached = varCache.get(name);
  if (cached !== undefined) return cached;

  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  // 스타일시트가 아직 적용되지 않아 빈 값이면 다음 호출에서 다시 읽는다.
  if (value) varCache.set(name, value);
  return value;
}

export function cssColor(name: string): number {
  const cached = colorCache.get(name);
  if (cached !== undefined) return cached;

  const value = cssVar(name);
  const color = Phaser.Display.Color.ValueToColor(value).color;
  if (value) colorCache.set(name, color);
  return color;
}
