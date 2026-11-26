import { beforeEach, describe, expect, it } from 'vitest';
import { ScoreManager } from '../src/game/ScoreManager';

describe('ScoreManager', () => {
  let stored = 0;
  let sm: ScoreManager;
  beforeEach(() => {
    stored = 0;
    sm = new ScoreManager({ getBestScore: () => stored, saveBestScore: (s) => (stored = s) });
  });

  it('starts at 0', () => {
    expect(sm.currentScore).toBe(0);
    expect(sm.combo).toBe(0);
  });
  it('addPoints / addPoint accumulate', () => {
    sm.addPoints(3);
    sm.addPoint();
    expect(sm.currentScore).toBe(4);
  });
  it('combo increments and resets', () => {
    sm.incrementCombo();
    expect(sm.incrementCombo()).toBe(2);
    sm.resetCombo();
    expect(sm.combo).toBe(0);
  });
  it('reset clears score and combo but keeps best', () => {
    sm.addPoints(10);
    sm.incrementCombo();
    sm.reset();
    expect(sm.currentScore).toBe(0);
    expect(sm.combo).toBe(0);
    expect(sm.bestScore).toBe(10);
    expect(stored).toBe(10);
  });
  it('addPoints reports new best only above previous best', () => {
    expect(sm.addPoints(5)).toBe(true);
    sm.reset();
    expect(sm.addPoints(3)).toBe(false);
  });
});
