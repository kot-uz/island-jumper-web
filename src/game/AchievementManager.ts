import {
  Achievements,
  STAT_BEST_COMBO,
  STAT_COINS_EARNED,
  STAT_CRUMBLE_SURVIVED,
  STAT_MAX_SCORE,
  STAT_MOVING_RIDDEN,
  STAT_PERFECTS,
  type Achievement,
  type AchievementStore,
} from '../data/Achievement';

/** Tracks stats; each record* returns achievements newly unlocked by that event. */
export class AchievementManager {
  constructor(private readonly store: AchievementStore) {}

  recordPerfect(): Achievement[] {
    return this.bump(STAT_PERFECTS, 1);
  }
  recordCombo(combo: number): Achievement[] {
    return this.raise(STAT_BEST_COMBO, combo);
  }
  recordCoin(): Achievement[] {
    return this.bump(STAT_COINS_EARNED, 1);
  }
  recordMovingRide(): Achievement[] {
    return this.bump(STAT_MOVING_RIDDEN, 1);
  }
  recordCrumbleSurvive(): Achievement[] {
    return this.bump(STAT_CRUMBLE_SURVIVED, 1);
  }
  recordScore(score: number): Achievement[] {
    return this.raise(STAT_MAX_SCORE, score);
  }

  progressOf(a: Achievement): number {
    return this.store.getStat(a.statKey);
  }

  isUnlocked(a: Achievement): boolean {
    return this.store.getUnlocked().has(a.id);
  }

  private bump(key: string, delta: number): Achievement[] {
    this.store.setStat(key, this.store.getStat(key) + delta);
    return this.checkNew();
  }

  private raise(key: string, value: number): Achievement[] {
    if (value > this.store.getStat(key)) this.store.setStat(key, value);
    return this.checkNew();
  }

  private checkNew(): Achievement[] {
    const unlocked = this.store.getUnlocked();
    const newly: Achievement[] = [];
    for (const a of Achievements) {
      if (unlocked.has(a.id)) continue;
      if (this.store.getStat(a.statKey) >= a.target) {
        this.store.markUnlocked(a.id);
        newly.push(a);
      }
    }
    return newly;
  }
}
