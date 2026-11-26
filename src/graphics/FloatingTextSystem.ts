import { Constants } from '../util/Constants';
import { css, type Argb } from '../util/color';
import { boldFont } from './font';

interface Item {
  text: string;
  x: number;
  y: number;
  life: number;
  color: string;
  active: boolean;
}

/** Short-lived labels ("+3", "◉+1") that rise from a world position and fade. */
export class FloatingTextSystem {
  private readonly items: Item[] = Array.from({ length: 16 }, () => ({ text: '', x: 0, y: 0, life: 0, color: '#fff', active: false }));

  emit(text: string, worldX: number, worldY: number, color: Argb): void {
    const it = this.items.find((i) => !i.active);
    if (!it) return;
    it.active = true;
    it.text = text;
    it.x = worldX;
    it.y = worldY;
    it.life = 0;
    it.color = css(color);
  }

  clear(): void {
    for (const it of this.items) it.active = false;
  }

  update(dt: number): void {
    for (const it of this.items) {
      if (!it.active) continue;
      it.y -= Constants.FLOATING_TEXT_RISE * dt;
      it.life += dt;
      if (it.life >= Constants.FLOATING_TEXT_TTL) it.active = false;
    }
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    ctx.font = boldFont(Constants.FLOATING_TEXT_SIZE);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const it of this.items) {
      if (!it.active) continue;
      const a = Math.max(0, Math.min(1, 1 - it.life / Constants.FLOATING_TEXT_TTL));
      const sx = it.x - camX;
      const sy = it.y - camY;
      ctx.globalAlpha = a * 0.7 * 0.75;
      ctx.fillStyle = '#000';
      ctx.fillText(it.text, sx + 3, sy + 3);
      ctx.globalAlpha = a;
      ctx.fillStyle = it.color;
      ctx.fillText(it.text, sx, sy);
    }
    ctx.globalAlpha = 1;
  }
}
