import { describe, expect, it } from 'vitest';
import { CollisionDetector } from '../src/physics/CollisionDetector';
import { PhysicsBody } from '../src/physics/PhysicsBody';

function body(x: number, y: number, w: number, h: number, vy = 0): PhysicsBody {
  const b = new PhysicsBody();
  b.position.set(x, y);
  b.width = w;
  b.height = h;
  b.velocity.set(0, vy);
  return b;
}

describe('CollisionDetector', () => {
  it('checkLanding false when moving up', () => {
    expect(CollisionDetector.checkLanding(body(0, 90, 80, 80, -100), body(0, 170, 200, 40))).toBe(false);
  });
  it('checkLanding false without horizontal overlap', () => {
    expect(CollisionDetector.checkLanding(body(300, 80, 80, 80, 50), body(0, 160, 200, 40))).toBe(false);
  });
  it('checkLanding true on downward hit', () => {
    expect(CollisionDetector.checkLanding(body(50, 80, 80, 80, 200), body(0, 160, 200, 40))).toBe(true);
  });
  it('circleOverlapsBody', () => {
    const b = body(0, 0, 100, 100);
    expect(CollisionDetector.circleOverlapsBody(50, 50, 10, b)).toBe(true);
    expect(CollisionDetector.circleOverlapsBody(300, 300, 10, b)).toBe(false);
    expect(CollisionDetector.circleOverlapsBody(122, 100, 23, b)).toBe(true);
  });
  it('findLandingPlatform returns null for empty list', () => {
    expect(CollisionDetector.findLandingPlatform(body(50, 80, 80, 80, 200), [])).toBeNull();
  });
  it('findLandingPlatform picks the uppermost overlapping platform and skips inactive', () => {
    const player = body(50, 90, 80, 80, 200);
    const higher = { body: body(0, 140, 200, 40), isActive: true };
    const lower = { body: body(0, 160, 200, 40), isActive: true };
    expect(CollisionDetector.findLandingPlatform(player, [lower, higher])).toBe(higher);
    higher.isActive = false;
    expect(CollisionDetector.findLandingPlatform(player, [lower, higher])).toBe(lower);
  });
});
