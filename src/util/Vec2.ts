export class Vec2 {
  constructor(
    public x = 0,
    public y = 0,
  ) {}

  plus(o: Vec2): Vec2 {
    return new Vec2(this.x + o.x, this.y + o.y);
  }

  minus(o: Vec2): Vec2 {
    return new Vec2(this.x - o.x, this.y - o.y);
  }

  times(s: number): Vec2 {
    return new Vec2(this.x * s, this.y * s);
  }

  length(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  set(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  copyFrom(o: Vec2): void {
    this.x = o.x;
    this.y = o.y;
  }
}
