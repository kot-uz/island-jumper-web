import { describe, expect, it } from 'vitest';
import { JumpPhysics } from '../src/physics/JumpPhysics';
import { Constants } from '../src/util/Constants';

describe('JumpPhysics', () => {
  it('horizontalForce bounds and clamping', () => {
    expect(JumpPhysics.horizontalForce(0)).toBeCloseTo(Constants.MIN_JUMP_FORCE);
    expect(JumpPhysics.horizontalForce(1)).toBeCloseTo(Constants.MAX_JUMP_FORCE);
    expect(JumpPhysics.horizontalForce(-1)).toBeCloseTo(Constants.MIN_JUMP_FORCE);
    expect(JumpPhysics.horizontalForce(2)).toBeCloseTo(Constants.MAX_JUMP_FORCE);
  });
  it('horizontalForce is monotonically increasing', () => {
    expect(JumpPhysics.horizontalForce(0)).toBeLessThan(JumpPhysics.horizontalForce(0.5));
    expect(JumpPhysics.horizontalForce(0.5)).toBeLessThan(JumpPhysics.horizontalForce(1));
  });
  it('landingAccuracy', () => {
    expect(JumpPhysics.landingAccuracy(100, 100, 50)).toBeCloseTo(1);
    expect(JumpPhysics.landingAccuracy(150, 100, 50)).toBeCloseTo(0);
    expect(JumpPhysics.landingAccuracy(125, 100, 50)).toBeCloseTo(0.5);
    expect(JumpPhysics.landingAccuracy(200, 100, 50)).toBeCloseTo(0);
    expect(JumpPhysics.landingAccuracy(100, 100, 0)).toBe(0);
  });
});
