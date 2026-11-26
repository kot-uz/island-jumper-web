import { Constants } from '../util/Constants';
import { clamp } from '../util/math';
import { ScreenShake } from './ScreenShake';

export class Camera {
  x = 0;
  y = 0;
  private targetX = 0;
  private targetY = 0;
  private readonly shake = new ScreenShake();

  constructor(private offsetX: number = Constants.CAMERA_OFFSET_X) {}

  /** Horizontal player offset from the left screen edge (negative = player right of edge). */
  setOffsetX(offsetX: number): void {
    this.offsetX = offsetX;
  }

  resetToPlayer(playerX: number, playerCenterY: number, groundY: number, screenH: number, followVertical: boolean): void {
    this.targetX = playerX + this.offsetX;
    this.x = this.targetX;
    this.targetY = this.computeY(playerCenterY, groundY, screenH, followVertical);
    this.y = this.targetY;
  }

  setTarget(playerX: number, playerCenterY: number, groundY: number, screenH: number, followVertical: boolean): void {
    this.targetX = Math.max(this.targetX, playerX + this.offsetX);
    this.targetY = this.computeY(playerCenterY, groundY, screenH, followVertical);
  }

  private computeY(playerCenterY: number, groundY: number, screenH: number, followVertical: boolean): number {
    if (!followVertical) return groundY - screenH * Constants.CAMERA_GROUND_SCREEN_FRACTION;
    const desired = playerCenterY - screenH * Constants.CAMERA_GROUND_SCREEN_FRACTION;
    return clamp(desired, groundY - screenH * 0.78, groundY - screenH * 0.38);
  }

  update(dt: number): void {
    this.shake.update(dt);
    const k = Constants.CAMERA_SMOOTH_SPEED * dt;
    this.x += (this.targetX - this.x) * k;
    this.y += (this.targetY - this.y) * k;
  }

  /** World-space left of the view, including shake. */
  viewOriginX(): number {
    return this.x - this.shake.offsetX;
  }

  viewOriginY(): number {
    return this.y - this.shake.offsetY;
  }

  triggerShake(): void {
    this.shake.trigger();
  }
}
