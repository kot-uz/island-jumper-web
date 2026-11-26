import { clamp } from './math';

/** Colors are stored as unsigned 0xAARRGGBB numbers, like Android color ints. */
export type Argb = number;

export function css(c: Argb): string {
  const a = (c >>> 24) & 0xff;
  const r = (c >>> 16) & 0xff;
  const g = (c >>> 8) & 0xff;
  const b = c & 0xff;
  return a === 0xff ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${(a / 255).toFixed(3)})`;
}

export function argb(a: number, r: number, g: number, b: number): Argb {
  return (((a & 0xff) << 24) | ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff)) >>> 0;
}

export function withAlpha(c: Argb, alpha: number): Argb {
  return ((c & 0xffffff) | ((clamp(Math.round(alpha), 0, 255) & 0xff) << 24)) >>> 0;
}

/** Blends RGB toward a vivid red by [amount] (0..1), keeping alpha. */
export function tintRed(c: Argb, amount: number): Argb {
  const k = clamp(amount, 0, 1);
  const a = (c >>> 24) & 0xff;
  const r = clamp(Math.trunc(((c >>> 16) & 0xff) * (1 - k) + 220 * k), 0, 255);
  const g = clamp(Math.trunc(((c >>> 8) & 0xff) * (1 - k * 0.78)), 0, 255);
  const b = clamp(Math.trunc((c & 0xff) * (1 - k * 0.78)), 0, 255);
  return argb(a, r, g, b);
}

/** Multiplies RGB toward black by [amount] (0..1), keeping alpha. */
export function darken(c: Argb, amount: number): Argb {
  const k = clamp(1 - amount, 0, 1);
  const a = (c >>> 24) & 0xff;
  return argb(a, Math.trunc(((c >>> 16) & 0xff) * k), Math.trunc(((c >>> 8) & 0xff) * k), Math.trunc((c & 0xff) * k));
}
