/** Logical screen height; width follows the window aspect ratio. */
export const LOGICAL_HEIGHT = 1920;

/**
 * Keeps the canvas backing store in sync with the window size and devicePixelRatio,
 * and maps CSS pixels to logical game units (height = [LOGICAL_HEIGHT]).
 */
export class Screen {
  width = 1080;
  height = LOGICAL_HEIGHT;
  /** Backing-store pixels per logical unit. */
  pixelScale = 1;
  /** Logical units per CSS pixel. */
  private cssToLogical = 1;
  private readonly listeners: Array<(w: number, h: number) => void> = [];

  constructor(readonly canvas: HTMLCanvasElement) {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
  }

  onResize(cb: (w: number, h: number) => void): void {
    this.listeners.push(cb);
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width);
    const cssH = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const pxW = Math.round(cssW * dpr);
    const pxH = Math.round(cssH * dpr);
    const newW = (LOGICAL_HEIGHT * cssW) / cssH;
    const changed = Math.abs(newW - this.width) > 0.5 || this.canvas.width !== pxW || this.canvas.height !== pxH;
    this.canvas.width = pxW;
    this.canvas.height = pxH;
    this.width = newW;
    this.height = LOGICAL_HEIGHT;
    this.pixelScale = pxH / LOGICAL_HEIGHT;
    this.cssToLogical = LOGICAL_HEIGHT / cssH;
    if (changed) for (const cb of this.listeners) cb(this.width, this.height);
  }

  /** Prepares the context so drawing uses logical units. */
  beginFrame(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(this.pixelScale, 0, 0, this.pixelScale, 0, 0);
  }

  /** Converts a client (CSS) point to logical coordinates. */
  toLogical(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * this.cssToLogical,
      y: (clientY - rect.top) * this.cssToLogical,
    };
  }
}
