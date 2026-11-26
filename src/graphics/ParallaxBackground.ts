import { Constants } from '../util/Constants';
import type { Theme } from './Theme';
import { css } from '../util/color';

export function levelIndexForScore(score: number): number {
  if (score < Constants.PARALLAX_SCORE_TIER_2) return 0;
  if (score < Constants.PARALLAX_SCORE_TIER_3) return 1;
  if (score < Constants.PARALLAX_SCORE_TIER_4) return 2;
  return 3;
}

interface LayerSpec {
  file: string;
  speed: number;
}

/** Layer composition per level (back → front); speeds rise toward the foreground. */
const MANIFESTS: readonly LayerSpec[][] = [
  [
    { file: 'sky.png', speed: 0 },
    { file: 'clouds_2.png', speed: 0.04 },
    { file: 'rocks_2.png', speed: 0.08 },
    { file: 'rocks_1.png', speed: 0.15 },
  ],
  [
    { file: 'sky.png', speed: 0 },
    { file: 'clouds_2.png', speed: 0.04 },
    { file: 'rocks_2.png', speed: 0.08 },
    { file: 'pines.png', speed: 0.15 },
  ],
  [
    { file: 'sky.png', speed: 0 },
    { file: 'clouds_1.png', speed: 0.04 },
    { file: 'rocks.png', speed: 0.08 },
    { file: 'ground_1.png', speed: 0.15 },
  ],
  [
    { file: 'sky.png', speed: 0 },
    { file: 'clouds_1.png', speed: 0.04 },
    { file: 'rocks.png', speed: 0.08 },
    { file: 'ground.png', speed: 0.15 },
  ],
];

interface ScaledLayer {
  image: CanvasImageSource;
  speed: number;
  /** On-screen tile width in logical units. */
  drawW: number;
}

/**
 * Layered parallax background. Source images for all levels are fetched up front; the current
 * level is pre-scaled to the backing-store resolution so per-frame drawing is a 1:1 blit.
 * Until images arrive, a theme gradient is drawn instead.
 */
export class ParallaxBackground {
  private readonly images: (HTMLImageElement | null)[][] = MANIFESTS.map((m) => m.map(() => null));
  private cachedLevel = -1;
  private cachedH = 0;
  private cachedScale = 0;
  private layers: ScaledLayer[] = [];

  constructor(baseUrl: string) {
    MANIFESTS.forEach((manifest, level) => {
      manifest.forEach((spec, i) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          this.images[level][i] = img;
          if (level === this.cachedLevel) this.cachedLevel = -1; // rebuild with the new layer
        };
        img.src = `${baseUrl}parallax/bg${level + 1}/layers/${spec.file}`;
      });
    });
  }

  draw(ctx: CanvasRenderingContext2D, screenW: number, screenH: number, pixelScale: number, viewOriginX: number, level: number, theme: Theme): void {
    const lvl = Math.max(0, Math.min(3, level));
    if (lvl !== this.cachedLevel || screenH !== this.cachedH || pixelScale !== this.cachedScale) {
      this.rebuild(lvl, screenH, pixelScale);
    }
    if (this.layers.length === 0 || this.layers[0].speed !== 0) {
      const g = ctx.createLinearGradient(0, 0, 0, screenH);
      g.addColorStop(0, css(theme.skyColorTop));
      g.addColorStop(1, css(theme.skyColorBottom));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, screenW, screenH);
    }
    for (const layer of this.layers) this.drawTiled(ctx, layer, screenW, screenH, viewOriginX);
  }

  private rebuild(level: number, screenH: number, pixelScale: number): void {
    this.cachedLevel = level;
    this.cachedH = screenH;
    this.cachedScale = pixelScale;
    this.layers = [];
    const manifest = MANIFESTS[level];
    manifest.slice(0, Constants.PARALLAX_MAX_LAYERS).forEach((spec, i) => {
      const img = this.images[level][i];
      if (!img || img.naturalHeight <= 0) return;
      const drawW = img.naturalWidth * (screenH / img.naturalHeight);
      const pxW = Math.max(1, Math.round(drawW * pixelScale));
      const pxH = Math.max(1, Math.round(screenH * pixelScale));
      const c = document.createElement('canvas');
      c.width = pxW;
      c.height = pxH;
      const cctx = c.getContext('2d');
      if (!cctx) return;
      cctx.imageSmoothingQuality = 'high';
      cctx.drawImage(img, 0, 0, pxW, pxH);
      this.layers.push({ image: c, speed: spec.speed, drawW });
    });
  }

  private drawTiled(ctx: CanvasRenderingContext2D, layer: ScaledLayer, screenW: number, screenH: number, viewOriginX: number): void {
    const drawW = layer.drawW;
    if (drawW < 1) return;
    let x = posMod(-(viewOriginX * layer.speed), drawW);
    if (x > 0) x -= drawW;
    // Snap to whole device pixels to avoid seams between tiles.
    const snap = this.cachedScale > 0 ? 1 / this.cachedScale : 1;
    let guard = 0;
    while (x < screenW && guard++ < 16) {
      const sx = Math.round(x / snap) * snap;
      ctx.drawImage(layer.image, sx, 0, drawW + snap, screenH);
      x += drawW;
    }
  }
}

function posMod(a: number, m: number): number {
  if (m <= 0) return 0;
  const r = a % m;
  return r < 0 ? r + m : r;
}
