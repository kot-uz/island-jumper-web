import { Constants } from '../util/Constants';
import { clamp } from '../util/math';

export class ScreenShake {
  private timer = 0;
  private totalDuration = 1;
  private intensity = 0;
  offsetX = 0;
  offsetY = 0;

  trigger(intensity: number = Constants.SCREEN_SHAKE_INTENSITY, duration: number = Constants.SCREEN_SHAKE_DURATION): void {
    this.intensity = intensity;
    this.timer = duration;
    this.totalDuration = Math.max(duration, 0.0001);
  }

  update(dt: number): void {
    if (this.timer <= 0) {
      this.offsetX = 0;
      this.offsetY = 0;
      return;
    }
    this.timer -= dt;
    const p = clamp(this.timer / this.totalDuration, 0, 1);
    this.offsetX = (Math.random() - 0.5) * 2 * this.intensity * p;
    this.offsetY = (Math.random() - 0.5) * 2 * this.intensity * p;
  }
}
