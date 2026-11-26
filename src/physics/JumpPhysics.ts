import { Constants } from '../util/Constants';
import { clamp } from '../util/math';

/** Pure jump-physics helpers shared by the game, trajectory preview and tests. */
export const JumpPhysics = {
  /** Horizontal velocity for a jump with [charge] in [0, 1]. */
  horizontalForce(charge: number): number {
    const t = clamp(charge, 0, 1);
    return Constants.MIN_JUMP_FORCE + (Constants.MAX_JUMP_FORCE - Constants.MIN_JUMP_FORCE) * t;
  },

  /** Landing accuracy in [0, 1]: 1 = dead centre, 0 = edge. */
  landingAccuracy(playerCenterX: number, platCenterX: number, platHalfWidth: number): number {
    if (platHalfWidth <= 0) return 0;
    return 1 - clamp(Math.abs(playerCenterX - platCenterX) / platHalfWidth, 0, 1);
  },
};
