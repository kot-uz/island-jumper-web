import { Constants } from '../util/Constants';
import { clamp } from '../util/math';

/** Press-and-hold charge tracking; the clock is injectable for tests. */
export class InputHandler {
  isTouching = false;
  private touchStartMs = 0;
  private pendingJumpCharge = -1;

  constructor(private readonly now: () => number = () => performance.now()) {}

  onTouchDown(): void {
    if (this.isTouching) return;
    this.touchStartMs = this.now();
    this.isTouching = true;
  }

  onTouchUp(): void {
    if (this.isTouching) {
      const elapsed = (this.now() - this.touchStartMs) / 1000;
      this.pendingJumpCharge = clamp(elapsed / Constants.MAX_CHARGE_TIME, 0, 1);
    }
    this.isTouching = false;
  }

  getChargePercent(): number {
    if (!this.isTouching) return 0;
    const elapsed = (this.now() - this.touchStartMs) / 1000;
    return clamp(elapsed / Constants.MAX_CHARGE_TIME, 0, 1);
  }

  consumePendingJump(): number {
    const c = this.pendingJumpCharge;
    this.pendingJumpCharge = -1;
    return c;
  }

  reset(): void {
    this.isTouching = false;
    this.pendingJumpCharge = -1;
  }

  /** Drop a queued release so air-taps do not fire a jump after landing. */
  discardPendingJump(): void {
    this.pendingJumpCharge = -1;
  }
}
