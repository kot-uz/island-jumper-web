/** Sound effects the game triggers; implementations are no-ops when disabled or not loaded. */
export interface Sfx {
  enabled: boolean;
  playJump(): void;
  playLand(): void;
  playFail(): void;
  playLevelUp(): void;
  playSizeIncrease(): void;
  playSizeDecrease(): void;
  playPerfect(): void;
  playCoin(): void;
}

export interface Music {
  setEnabled(enabled: boolean): void;
  start(): void;
  pause(): void;
  resume(): void;
}

export interface Haptics {
  enabled: boolean;
  light(): void;
  medium(): void;
  heavy(): void;
}

const noop = () => {};

export function silentSfx(): Sfx {
  return {
    enabled: true,
    playJump: noop,
    playLand: noop,
    playFail: noop,
    playLevelUp: noop,
    playSizeIncrease: noop,
    playSizeDecrease: noop,
    playPerfect: noop,
    playCoin: noop,
  };
}

export function silentMusic(): Music {
  return { setEnabled: noop, start: noop, pause: noop, resume: noop };
}

export function noHaptics(): Haptics {
  return { enabled: true, light: noop, medium: noop, heavy: noop };
}
