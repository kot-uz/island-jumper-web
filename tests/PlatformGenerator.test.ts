import { beforeEach, describe, expect, it } from 'vitest';
import { Platform } from '../src/game/Platform';
import { PlatformGenerator } from '../src/game/PlatformGenerator';
import { ObjectPool } from '../src/pool/ObjectPool';
import { Constants } from '../src/util/Constants';

describe('PlatformGenerator', () => {
  const groundY = 1000;
  let gen: PlatformGenerator;
  beforeEach(() => {
    gen = new PlatformGenerator(new ObjectPool(20, () => new Platform(), (p) => p.reset()));
    gen.init(200, groundY);
  });

  it('tier 0 platforms are at groundY with full width', () => {
    gen.onScoreChanged(0);
    const p = gen.generateNext();
    expect(p.body.position.y).toBe(groundY);
    expect(p.body.width).toBe(Constants.PLATFORM_WIDTH);
  });
  it('tier 2 width is within range', () => {
    gen.onScoreChanged(Constants.LEVEL_UP_SCORE_INTERVAL * 2);
    for (let i = 0; i < 20; i++) {
      const w = gen.generateNext().body.width;
      expect(w).toBeGreaterThanOrEqual(Constants.PLATFORM_MIN_WIDTH);
      expect(w).toBeLessThanOrEqual(Constants.PLATFORM_WIDTH);
    }
  });
  it('next island is at least min gap ahead and rightEdge tracks it', () => {
    const p1 = gen.generateNext();
    const p2 = gen.generateNext();
    expect(p2.body.position.x - (p1.body.position.x + p1.body.width)).toBeGreaterThanOrEqual(Constants.PLATFORM_MIN_GAP - 0.001);
    expect(gen.rightEdge).toBeCloseTo(p2.body.position.x + p2.body.width);
  });
  it('tier 1 platforms may have vertical jitter', () => {
    gen.onScoreChanged(Constants.LEVEL_UP_SCORE_INTERVAL);
    let off = false;
    for (let i = 0; i < 50; i++) if (Math.abs(gen.generateNext().body.position.y - groundY) > 1) off = true;
    expect(off).toBe(true);
  });
});
