export class Rect {
  constructor(
    public left: number,
    public top: number,
    public right: number,
    public bottom: number,
  ) {}
  get width(): number {
    return this.right - this.left;
  }
  get height(): number {
    return this.bottom - this.top;
  }
  get centerX(): number {
    return (this.left + this.right) * 0.5;
  }
  get centerY(): number {
    return (this.top + this.bottom) * 0.5;
  }
  contains(x: number, y: number): boolean {
    return x >= this.left && x < this.right && y >= this.top && y < this.bottom;
  }
}

/** Panels are sized against a phone-width column so they don't stretch across wide screens. */
export function uiColumnWidth(w: number): number {
  return Math.min(w, 1080);
}

export function roundRect(ctx: CanvasRenderingContext2D, r: Rect, radius: number): void {
  ctx.beginPath();
  ctx.roundRect(r.left, r.top, r.width, r.height, radius);
}

export function dimScreen(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.69): void {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillRect(0, 0, w, h);
}
