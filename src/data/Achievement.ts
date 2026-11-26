/** Unlocks when stat [statKey] reaches [target], granting [reward] coins. */
export interface Achievement {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly statKey: string;
  readonly target: number;
  readonly reward: number;
}

/** Persistence seam for achievement stats/unlocks. */
export interface AchievementStore {
  getStat(key: string): number;
  setStat(key: string, value: number): void;
  getUnlocked(): ReadonlySet<string>;
  markUnlocked(id: string): void;
}

export const STAT_MAX_SCORE = 'max_score';
export const STAT_BEST_COMBO = 'best_combo';
export const STAT_PERFECTS = 'perfects';
export const STAT_COINS_EARNED = 'coins_earned';
export const STAT_MOVING_RIDDEN = 'moving_ridden';
export const STAT_CRUMBLE_SURVIVED = 'crumble_survived';

const a = (id: string, title: string, description: string, statKey: string, target: number, reward: number): Achievement => ({
  id,
  title,
  description,
  statKey,
  target,
  reward,
});

export const Achievements: readonly Achievement[] = [
  a('getting_started', 'Getting Started', 'Reach a score of 10', STAT_MAX_SCORE, 10, 5),
  a('on_a_roll', 'On a Roll', 'Hit a ×5 combo', STAT_BEST_COMBO, 5, 10),
  a('combo_master', 'Combo Master', 'Hit a ×10 combo', STAT_BEST_COMBO, 10, 25),
  a('perfectionist', 'Perfectionist', 'Land 50 perfect jumps', STAT_PERFECTS, 50, 25),
  a('centurion', 'Centurion', 'Reach a score of 100', STAT_MAX_SCORE, 100, 30),
  a('coin_collector', 'Coin Collector', 'Earn 100 coins', STAT_COINS_EARNED, 100, 20),
  a('island_surfer', 'Island Surfer', 'Ride 25 moving islands', STAT_MOVING_RIDDEN, 25, 20),
  a('daredevil', 'Daredevil', 'Escape 25 crumbling islands', STAT_CRUMBLE_SURVIVED, 25, 25),
];
