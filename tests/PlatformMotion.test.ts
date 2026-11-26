import { describe, expect, it } from 'vitest';
import { Platform } from '../src/game/Platform';

const at = (x: number) => {
  const p = new Platform();
  p.init(x, 1000, 200, 40);
  return p;
};

describe('Platform motion', () => {
  it('static platform does not move', () => {
    const p = at(500);
    expect(p.update(0.5)).toBe(false);
    expect(p.body.position.x).toBe(500);
    expect(p.lastDeltaX).toBe(0);
  });
  it('moving platform oscillates around centre', () => {
    const p = at(500);
    p.makeMoving(100, 1, 0);
    p.update(0.5);
    const expected = 500 + Math.sin(0.5) * 100;
    expect(p.body.position.x).toBeCloseTo(expected);
    expect(p.lastDeltaX).toBeCloseTo(expected - 500);
  });
  it('crumbling falls away after delay once started', () => {
    const p = at(500);
    p.makeCrumbling();
    expect(p.update(1)).toBe(false);
    expect(p.isActive).toBe(true);
    p.startCrumble();
    expect(p.update(0.4)).toBe(false);
    expect(p.update(0.4)).toBe(true);
    expect(p.isActive).toBe(false);
  });
  it('makeStatic clears special behaviour', () => {
    const p = at(500);
    p.makeMoving(100, 1, 0);
    p.makeCrumbling();
    p.makeStatic();
    expect(p.moving).toBe(false);
    expect(p.crumbling).toBe(false);
    p.update(0.5);
    expect(p.body.position.x).toBe(500);
  });
});
