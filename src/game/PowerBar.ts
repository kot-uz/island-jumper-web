import { Constants } from '../util/Constants';

export class PowerBar {
  chargePercent = 0;
  isVisible = false;

  update(percent: number, visible: boolean): void {
    this.chargePercent = percent;
    this.isVisible = visible;
  }

  render(ctx: CanvasRenderingContext2D, playerScreenX: number, playerScreenY: number, playerWidth: number): void {
    if (!this.isVisible) return;
    const w = Constants.POWER_BAR_WIDTH;
    const h = Constants.POWER_BAR_HEIGHT;
    const x = playerScreenX + playerWidth / 2 - w / 2;
    const y = playerScreenY - h - Constants.POWER_BAR_OFFSET_ABOVE_PLAYER;

    ctx.fillStyle = 'rgba(0,0,0,0.267)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();

    const c = this.chargePercent;
    const fillH = h * c;
    if (fillH > 1) {
      ctx.fillStyle = c < 0.5 ? '#00ff00' : c < 0.8 ? '#ffff00' : '#ff0000';
      const top = y + h - fillH;
      ctx.beginPath();
      ctx.roundRect(x + 4, top, w - 8, Math.max(0, y + h - 4 - top), 6);
      ctx.fill();
    }

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.stroke();
  }
}
