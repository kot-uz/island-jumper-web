import type { Haptics } from './Feedback';

/** navigator.vibrate wrapper (Android browsers); silently no-op where unsupported (iOS, desktop). */
export function browserHaptics(): Haptics {
  const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const h: Haptics = {
    enabled: true,
    light: () => vibrate(22),
    medium: () => vibrate(45),
    heavy: () => vibrate(80),
  };
  function vibrate(ms: number): void {
    if (!h.enabled || !canVibrate) return;
    try {
      navigator.vibrate(ms);
    } catch {
      /* ignore */
    }
  }
  return h;
}
