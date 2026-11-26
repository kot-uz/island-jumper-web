import { describe, expect, it } from 'vitest';
import { Vec2 } from '../src/util/Vec2';

describe('Vec2', () => {
  it('plus adds components', () => {
    const r = new Vec2(1, 2).plus(new Vec2(3, 4));
    expect([r.x, r.y]).toEqual([4, 6]);
  });
  it('minus subtracts components', () => {
    const r = new Vec2(5, 3).minus(new Vec2(2, 1));
    expect([r.x, r.y]).toEqual([3, 2]);
  });
  it('times scales components', () => {
    const r = new Vec2(3, 4).times(2);
    expect([r.x, r.y]).toEqual([6, 8]);
  });
  it('length of 3-4 vector is 5', () => {
    expect(new Vec2(3, 4).length()).toBeCloseTo(5);
  });
  it('set and copyFrom', () => {
    const v = new Vec2();
    v.set(7, 9);
    expect([v.x, v.y]).toEqual([7, 9]);
    const d = new Vec2();
    d.copyFrom(new Vec2(2, 5));
    expect([d.x, d.y]).toEqual([2, 5]);
  });
});
