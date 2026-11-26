import { describe, expect, it } from 'vitest';
import { Achievements } from '../src/data/Achievement';
import { SaveManager, memoryStorage } from '../src/data/SaveManager';
import { AchievementManager } from '../src/game/AchievementManager';

const mk = () => new AchievementManager(new SaveManager(memoryStorage()));
const byId = (id: string) => Achievements.find((a) => a.id === id)!;

describe('AchievementManager', () => {
  it('score unlocks at threshold only once', () => {
    const m = mk();
    expect(m.recordScore(9)).toEqual([]);
    const u = m.recordScore(10);
    expect(u.map((a) => a.id)).toEqual(['getting_started']);
    expect(m.recordScore(10)).toEqual([]);
    expect(m.recordScore(50)).toEqual([]);
  });
  it('higher score unlocks centurion', () => {
    const m = mk();
    m.recordScore(10);
    expect(m.recordScore(100).some((a) => a.id === 'centurion')).toBe(true);
  });
  it('combo uses max and unlocks tiers', () => {
    const m = mk();
    expect(m.recordCombo(5).some((a) => a.id === 'on_a_roll')).toBe(true);
    expect(m.recordCombo(3)).toEqual([]);
    expect(m.recordCombo(10).some((a) => a.id === 'combo_master')).toBe(true);
  });
  it('cumulative stats accumulate', () => {
    const m = mk();
    for (let i = 0; i < 49; i++) m.recordPerfect();
    expect(m.isUnlocked(byId('perfectionist'))).toBe(false);
    expect(m.recordPerfect().some((a) => a.id === 'perfectionist')).toBe(true);
  });
  it('progress is reported', () => {
    const m = mk();
    for (let i = 0; i < 7; i++) m.recordCoin();
    expect(m.progressOf(byId('coin_collector'))).toBe(7);
    expect(m.isUnlocked(byId('coin_collector'))).toBe(false);
  });
});
