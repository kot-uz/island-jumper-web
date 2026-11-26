import { AudioEngine } from './audio/AudioEngine';
import { browserHaptics } from './audio/BrowserHaptics';
import { SaveManager, browserStorage } from './data/SaveManager';
import { GameLoop } from './engine/GameLoop';
import { Screen } from './engine/Screen';
import { GameManager } from './game/GameManager';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d', { alpha: false })!;
const screen = new Screen(canvas);
const audio = new AudioEngine(import.meta.env.BASE_URL);
const game = new GameManager({
  save: new SaveManager(browserStorage()),
  assetBase: import.meta.env.BASE_URL,
  sfx: audio.sfx,
  music: audio.music,
  haptics: browserHaptics(),
});

// Browsers only allow audio after a user gesture.
const unlockAudio = () => audio.unlock();
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });
document.addEventListener('visibilitychange', () => audio.setHidden(document.hidden));

// Safe-area insets (notches) measured via a probe element using env(), converted to logical units.
const probe = document.createElement('div');
probe.style.cssText =
  'position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;padding-top:env(safe-area-inset-top);padding-left:env(safe-area-inset-left)';
document.body.appendChild(probe);
function applyLayout(): void {
  game.setPixelScale(screen.pixelScale);
  const cs = getComputedStyle(probe);
  const k = screen.height / Math.max(1, canvas.getBoundingClientRect().height);
  game.setInsets((parseFloat(cs.paddingTop) || 0) * k, (parseFloat(cs.paddingLeft) || 0) * k);
  game.onResize(screen.width, screen.height);
}
applyLayout();
screen.onResize(applyLayout);

// iOS Safari: block pinch / double-tap zoom gestures that touch-action alone doesn't stop.
for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) {
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
}

if (import.meta.env.DEV) (window as unknown as { __game: GameManager }).__game = game;

let activePointer: number | null = null;
canvas.addEventListener('pointerdown', (e) => {
  if (activePointer !== null) return;
  activePointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  const p = screen.toLogical(e.clientX, e.clientY);
  game.onTouchDown(p.x, p.y);
});
const release = (e: PointerEvent) => {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  const p = screen.toLogical(e.clientX, e.clientY);
  game.onTouchUp(p.x, p.y);
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

const isJumpKey = (e: KeyboardEvent) => e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter';
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    e.preventDefault();
    if (!e.repeat) game.onEscape();
    return;
  }
  if (!isJumpKey(e)) return;
  e.preventDefault();
  if (!e.repeat) game.onJumpKeyDown();
});
window.addEventListener('keyup', (e) => {
  if (!isJumpKey(e)) return;
  e.preventDefault();
  game.onJumpKeyUp();
});
window.addEventListener('blur', () => {
  activePointer = null;
  game.onFocusLost();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    activePointer = null;
    game.onFocusLost();
  }
});

new GameLoop(
  (dt) => game.update(dt),
  () => {
    screen.beginFrame(ctx);
    game.render(ctx);
  },
).start();
