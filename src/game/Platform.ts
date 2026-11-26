import { CollisionDetector } from '../physics/CollisionDetector';
import { PhysicsBody } from '../physics/PhysicsBody';
import { type Argb, css, darken, tintRed } from '../util/color';
import { Constants } from '../util/Constants';
import { clamp } from '../util/math';
import type { CollectibleType } from './CollectibleType';

export type PickupConsumeResult = 'none' | 'fruit' | 'mushroom';

export class Platform {
  readonly body = new PhysicsBody();
  isActive = false;
  collectible: CollectibleType | null = null;
  flyAgaric = false;
  coin = false;

  // Horizontal oscillation
  private _moving = false;
  private moveCenterX = 0;
  private moveRange = 0;
  private moveOmega = 0;
  private movePhase = 0;
  /** Horizontal displacement applied on the last update (carries a standing player). */
  private _lastDeltaX = 0;

  // Crumbling
  private _crumbling = false;
  /** -1 = not triggered yet; >= 0 = seconds left before the island falls away. */
  private crumbleTimer = -1;

  get moving(): boolean {
    return this._moving;
  }
  get crumbling(): boolean {
    return this._crumbling;
  }
  get lastDeltaX(): number {
    return this._lastDeltaX;
  }

  init(x: number, y: number, width: number, height: number): void {
    this.body.position.set(x, y);
    this.body.width = width;
    this.body.height = height;
    this.body.velocity.set(0, 0);
    this.body.isGrounded = true;
    this.isActive = true;
    this.collectible = null;
    this.flyAgaric = false;
    this.coin = false;
    this._moving = false;
    this.moveCenterX = x;
    this.moveRange = 0;
    this.moveOmega = 0;
    this.movePhase = 0;
    this._lastDeltaX = 0;
    this._crumbling = false;
    this.crumbleTimer = -1;
  }

  /** Horizontally oscillating island (centre = current left X). */
  makeMoving(range: number, omega: number, phase: number): void {
    this._moving = true;
    this.moveCenterX = this.body.position.x;
    this.moveRange = range;
    this.moveOmega = omega;
    this.movePhase = phase;
  }

  makeCrumbling(): void {
    this._crumbling = true;
    this.crumbleTimer = -1;
  }

  /** Strips special behaviours so a pickup sits on a stable island. */
  makeStatic(): void {
    this._moving = false;
    this._crumbling = false;
    this.crumbleTimer = -1;
    this.moveCenterX = this.body.position.x;
  }

  /** Starts the crumble countdown once the player has landed. */
  startCrumble(): void {
    if (this._crumbling && this.crumbleTimer < 0) this.crumbleTimer = Constants.PLATFORM_CRUMBLE_DELAY;
  }

  /** 0..1 progress of the crumble countdown. */
  get crumbleProgress(): number {
    if (!this._crumbling || this.crumbleTimer < 0) return 0;
    return clamp(1 - this.crumbleTimer / Constants.PLATFORM_CRUMBLE_DELAY, 0, 1);
  }

  /** Advances movement/crumble; returns true if the island fell away this frame. */
  update(dt: number): boolean {
    this._lastDeltaX = 0;
    if (!this.isActive) return false;
    if (this._moving) {
      this.movePhase += this.moveOmega * dt;
      const newX = this.moveCenterX + Math.sin(this.movePhase) * this.moveRange;
      this._lastDeltaX = newX - this.body.position.x;
      this.body.position.x = newX;
    }
    if (this._crumbling && this.crumbleTimer >= 0) {
      this.crumbleTimer -= dt;
      if (this.crumbleTimer <= 0) {
        this.isActive = false;
        return true;
      }
    }
    return false;
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, mainColor: Argb, topColor: Argb, radius: number): void {
    if (!this.isActive) return;
    const x = this.body.position.x - camX;
    const cp = this.crumbleProgress;
    const shakeY = cp > 0 ? Math.sin(this.movePhase * 7 + cp * 40) * Constants.PLATFORM_CRUMBLE_SHAKE * cp : 0;
    const y = this.body.position.y - camY + shakeY;
    const main = this._crumbling ? tintRed(mainColor, 0.55) : mainColor;
    const top = this._crumbling ? tintRed(topColor, 0.65) : topColor;
    const w = this.body.width;
    ctx.fillStyle = css(cp > 0 ? darken(main, cp * 0.45) : main);
    ctx.beginPath();
    ctx.roundRect(x, y, w, this.body.height, radius);
    ctx.fill();
    const grassH = Math.min(12, this.body.height * 0.35);
    ctx.fillStyle = css(cp > 0 ? darken(top, cp * 0.45) : top);
    ctx.beginPath();
    ctx.roundRect(x, y, w, grassH, Math.min(radius, grassH / 2));
    ctx.fill();
  }

  renderCollectible(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    const type = this.collectible;
    if (!type) return;
    const cx = this.body.position.x + this.body.width * 0.5 - camX;
    const cy = this.body.position.y - camY - Constants.FRUIT_FLOAT_ABOVE_PLATFORM;
    const r = Constants.FRUIT_RADIUS;
    switch (type.id) {
      case 'apple':
        fillCircle(ctx, cx, cy, r, type.mainColor);
        ctx.fillStyle = css(type.accentColor);
        ctx.fillRect(cx - 6, cy - r - 12, 12, 12);
        break;
      case 'strawberry':
        fillCircle(ctx, cx, cy - r * 0.85, r * 0.35, type.accentColor);
        fillCircle(ctx, cx, cy + r * 0.08, r * 0.92, type.mainColor);
        fillCircle(ctx, cx - r * 0.35, cy + r * 0.15, 4, 0xff000000);
        fillCircle(ctx, cx + r * 0.35, cy + r * 0.15, 4, 0xff000000);
        break;
      case 'carrot':
        ctx.fillStyle = css(type.accentColor);
        ctx.fillRect(cx - 4, cy - r - 16, 8, 20);
        ctx.fillStyle = css(type.mainColor);
        ctx.beginPath();
        ctx.ellipse(cx, cy + r * 0.45, r * 0.45, r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
    }
  }

  renderCoin(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    if (!this.coin) return;
    const cx = this.body.position.x + this.body.width * 0.5 - camX;
    const cy = this.body.position.y - camY - Constants.COIN_FLOAT_ABOVE_PLATFORM;
    const r = Constants.COIN_RADIUS;
    fillCircle(ctx, cx, cy, r, 0xffffc107);
    fillCircle(ctx, cx, cy, r * 0.62, 0xffffe082);
  }

  renderFlyAgaric(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    if (!this.flyAgaric) return;
    const cx = this.body.position.x + this.body.width * 0.5 - camX;
    const stemTop = this.body.position.y - camY - Constants.MUSHROOM_FLOAT_ABOVE_PLATFORM * 0.35;
    const r = Constants.MUSHROOM_RADIUS;
    ctx.fillStyle = css(0xfff5f5f5);
    ctx.fillRect(cx - r * 0.2, stemTop, r * 0.4, r * 0.85);
    ctx.fillStyle = css(0xffe53935);
    ctx.beginPath();
    // Oval from (cx-0.95r, stemTop-1.15r) to (cx+0.95r, stemTop+0.35r).
    ctx.ellipse(cx, stemTop - r * 0.4, r * 0.95, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    const dr = r * 0.14;
    fillCircle(ctx, cx - r * 0.45, stemTop - r * 0.75, dr, 0xffffffff);
    fillCircle(ctx, cx + r * 0.35, stemTop - r * 0.55, dr, 0xffffffff);
    fillCircle(ctx, cx - r * 0.15, stemTop - r * 0.35, dr, 0xffffffff);
    fillCircle(ctx, cx + r * 0.5, stemTop - r * 0.85, dr, 0xffffffff);
  }

  /** Collects the coin if the player's hitbox overlaps it. */
  consumeCoinIfOverlaps(player: PhysicsBody): boolean {
    if (!this.coin) return false;
    const cx = this.body.position.x + this.body.width * 0.5;
    const cy = this.body.position.y - Constants.COIN_FLOAT_ABOVE_PLATFORM;
    const r = Constants.COIN_RADIUS * Constants.COIN_PICKUP_RADIUS_MULT;
    if (CollisionDetector.circleOverlapsBody(cx, cy, r, player)) {
      this.coin = false;
      return true;
    }
    return false;
  }

  /** Eats the fruit or fly agaric only if the player's hitbox overlaps it. */
  consumePickupIfPlayerOverlaps(player: PhysicsBody): PickupConsumeResult {
    const cx = this.body.position.x + this.body.width * 0.5;
    if (this.collectible) {
      const cy = this.body.position.y - Constants.FRUIT_FLOAT_ABOVE_PLATFORM;
      const r = Constants.FRUIT_RADIUS * Constants.FRUIT_PICKUP_RADIUS_MULT;
      if (CollisionDetector.circleOverlapsBody(cx, cy, r, player)) {
        this.collectible = null;
        return 'fruit';
      }
    }
    if (this.flyAgaric) {
      const stemTop = this.body.position.y - Constants.MUSHROOM_FLOAT_ABOVE_PLATFORM * 0.35;
      const capCy = stemTop - Constants.MUSHROOM_RADIUS * 0.45;
      const r = Constants.MUSHROOM_RADIUS * Constants.MUSHROOM_PICKUP_RADIUS_MULT;
      if (CollisionDetector.circleOverlapsBody(cx, capCy, r, player)) {
        this.flyAgaric = false;
        return 'mushroom';
      }
    }
    return 'none';
  }

  reset(): void {
    this.isActive = false;
    this.collectible = null;
    this.flyAgaric = false;
    this.coin = false;
    this._moving = false;
    this._crumbling = false;
    this.crumbleTimer = -1;
    this._lastDeltaX = 0;
  }
}

function fillCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: Argb): void {
  ctx.fillStyle = css(c);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
