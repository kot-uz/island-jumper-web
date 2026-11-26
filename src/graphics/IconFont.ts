import { css, type Argb } from '../util/color';

const FAMILY = 'IslandJumperMaterialIcons';

/** Material Icons glyph codepoints (fonts/material_icons.ttf, Apache-2.0). */
export const MaterialIcons = {
  SETTINGS: '',
  SHOPPING_BAG: '',
  TROPHY: '',
  PAUSE: '',
} as const;

/** Draws Material Icons glyphs; [isAvailable] stays false until the font has loaded. */
export class IconFont {
  isAvailable = false;

  constructor(baseUrl: string) {
    if (typeof FontFace === 'undefined') return;
    const face = new FontFace(FAMILY, `url(${baseUrl}fonts/material_icons.ttf)`);
    face
      .load()
      .then((f) => {
        document.fonts.add(f);
        this.isAvailable = true;
      })
      .catch(() => {
        /* fall back to hand-drawn shapes */
      });
  }

  draw(ctx: CanvasRenderingContext2D, glyph: string, cx: number, cy: number, size: number, color: Argb): void {
    if (!this.isAvailable) return;
    ctx.font = `${size}px ${FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = css(color);
    ctx.fillText(glyph, cx, cy);
    ctx.textBaseline = 'alphabetic';
  }
}
