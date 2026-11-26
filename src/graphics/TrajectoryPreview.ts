import { JumpPhysics } from '../physics/JumpPhysics';
import { Constants } from '../util/Constants';

/** Dotted arc predicting the jump; uses the same physics as the real jump. */
export const TrajectoryPreview = {
  draw(ctx: CanvasRenderingContext2D, startX: number, startY: number, charge: number, vox: number, voy: number): void {
    const vx = JumpPhysics.horizontalForce(charge);
    let vy = -Constants.JUMP_VERTICAL_FORCE;
    let wx = startX;
    let wy = startY;
    const dt = Constants.TRAJECTORY_STEP_DT;
    const total = Constants.TRAJECTORY_STEP_COUNT;
    ctx.fillStyle = '#fff';
    for (let step = 0; step < total; step++) {
      vy += Constants.GRAVITY * dt;
      wx += vx * dt;
      wy += vy * dt;
      if (step % Constants.TRAJECTORY_DOT_EVERY !== 0) continue;
      const progress = step / total;
      ctx.globalAlpha = Math.min(255, (1 - progress) * 200 + 40) / 255;
      ctx.beginPath();
      ctx.arc(wx - vox, wy - voy, Constants.TRAJECTORY_DOT_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
};
