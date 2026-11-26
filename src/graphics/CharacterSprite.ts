import type { Skin } from '../data/Skin';
import { css, type Argb } from '../util/color';

/** Draws the player character (body + eyes + accessories) into a w×h box; shared by game and shop. */
export const CharacterSprite = {
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, skin: Skin): void {
    ctx.fillStyle = css(skin.color);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.12);
    ctx.fill();

    drawHair(ctx, x, y, w, h, skin);

    const eyeR = w * 0.12;
    const eyeY = y + h * 0.3;
    const lx = x + w * 0.35;
    const rx = x + w * 0.65;
    circle(ctx, lx, eyeY, eyeR, 0xffffffff);
    circle(ctx, rx, eyeY, eyeR, 0xffffffff);
    circle(ctx, lx, eyeY, eyeR * 0.5, 0xff000000);
    circle(ctx, rx, eyeY, eyeR * 0.5, 0xff000000);

    if (skin.glasses) drawGlasses(ctx, lx, rx, eyeY, eyeR, skin.accent);
    if (skin.moustache) drawMoustache(ctx, x, y, w, h, skin.accent);
  },
};

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: Argb): void {
  ctx.fillStyle = css(c);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawHair(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, skin: Skin): void {
  ctx.fillStyle = css(skin.accent);
  switch (skin.hair) {
    case 'none':
      return;
    case 'short':
      ctx.beginPath();
      ctx.roundRect(x, y - h * 0.06, w, h * 0.24, w * 0.12);
      ctx.fill();
      return;
    case 'spiky': {
      const spikes = 4;
      const baseY = y + h * 0.04;
      const tipY = y - h * 0.22;
      const step = w / spikes;
      ctx.beginPath();
      for (let i = 0; i < spikes; i++) {
        const left = x + i * step;
        ctx.moveTo(left, baseY);
        ctx.lineTo(left + step * 0.5, tipY);
        ctx.lineTo(left + step, baseY);
      }
      ctx.fill();
      return;
    }
    case 'tuft': {
      const r = w * 0.17;
      circle(ctx, x + w * 0.5, y - r * 0.4, r, skin.accent);
      circle(ctx, x + w * 0.68, y + h * 0.02, r * 0.7, skin.accent);
      return;
    }
  }
}

function drawGlasses(ctx: CanvasRenderingContext2D, lx: number, rx: number, eyeY: number, eyeR: number, color: Argb): void {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = eyeR * 0.38;
  const gr = eyeR * 1.5;
  ctx.beginPath();
  ctx.arc(lx, eyeY, gr, 0, Math.PI * 2);
  ctx.moveTo(rx + gr, eyeY);
  ctx.arc(rx, eyeY, gr, 0, Math.PI * 2);
  ctx.moveTo(lx + gr, eyeY);
  ctx.lineTo(rx - gr, eyeY);
  ctx.stroke();
}

function drawMoustache(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: Argb): void {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = h * 0.1;
  ctx.lineCap = 'round';
  const mW = w * 0.5;
  const cx = x + w * 0.5;
  const mY = y + h * 0.6;
  // Android drawArc(rect, 20°, 140°) on rect (cx±mW/2, mY-0.08h … mY+0.16h).
  const rx = mW * 0.5;
  const ry = h * 0.12;
  const cy = mY + h * 0.04;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, (20 * Math.PI) / 180, (160 * Math.PI) / 180);
  ctx.stroke();
  ctx.lineCap = 'butt';
}
