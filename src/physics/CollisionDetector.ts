import { clamp } from '../util/math';
import type { PhysicsBody } from './PhysicsBody';

export interface Landable {
  readonly body: PhysicsBody;
  isActive: boolean;
}

export const CollisionDetector = {
  checkLanding(player: PhysicsBody, platform: PhysicsBody): boolean {
    if (player.velocity.y <= 0) return false;
    const playerBottom = player.position.y + player.height;
    const playerRight = player.position.x + player.width;
    const platformRight = platform.position.x + platform.width;
    const overlapX = player.position.x < platformRight && playerRight > platform.position.x;
    const overlapY = playerBottom >= platform.position.y && player.position.y < platform.position.y;
    return overlapX && overlapY;
  },

  /** A circle (world-space centre) intersects the body's rectangle. */
  circleOverlapsBody(cx: number, cy: number, radius: number, body: PhysicsBody): boolean {
    const closestX = clamp(cx, body.position.x, body.position.x + body.width);
    const closestY = clamp(cy, body.position.y, body.position.y + body.height);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= radius * radius;
  },

  findLandingPlatform<T extends Landable>(player: PhysicsBody, platforms: readonly T[]): T | null {
    let best: T | null = null;
    let bestTopY = Number.POSITIVE_INFINITY;
    for (const p of platforms) {
      if (!p.isActive) continue;
      if (!CollisionDetector.checkLanding(player, p.body)) continue;
      const top = p.body.position.y;
      if (top < bestTopY) {
        bestTopY = top;
        best = p;
      }
    }
    return best;
  },
};
