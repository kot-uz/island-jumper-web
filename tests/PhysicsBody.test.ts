import { describe, expect, it } from 'vitest';
import { PhysicsBody } from '../src/physics/PhysicsBody';

describe('PhysicsBody', () => {
  it('gravity accumulates vy when not grounded', () => {
    const b = new PhysicsBody();
    b.update(1 / 60, 2800);
    expect(b.velocity.y).toBeCloseTo(2800 / 60);
  });
  it('gravity does not change vy when grounded', () => {
    const b = new PhysicsBody();
    b.isGrounded = true;
    b.update(1 / 60, 2800);
    expect(b.velocity.y).toBe(0);
  });
  it('position integrates velocity', () => {
    const b = new PhysicsBody();
    b.isGrounded = true;
    b.velocity.set(300, 0);
    b.update(1 / 60, 0);
    expect(b.position.x).toBeCloseTo(5);
  });
});
