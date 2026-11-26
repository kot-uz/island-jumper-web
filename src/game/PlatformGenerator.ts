import type { ObjectPool } from '../pool/ObjectPool';
import { Constants } from '../util/Constants';
import type { Platform } from './Platform';

export class PlatformGenerator {
  private lastPlatformRightEdge = 0;
  private groundY = 0;
  private score = 0;

  constructor(private readonly pool: ObjectPool<Platform>) {}

  init(firstPlatformRightEdge: number, groundY: number): void {
    this.lastPlatformRightEdge = firstPlatformRightEdge;
    this.groundY = groundY;
  }

  /** Right edge of the most recently generated island (world X). */
  get rightEdge(): number {
    return this.lastPlatformRightEdge;
  }

  onScoreChanged(score: number): void {
    this.score = score;
  }

  generateNext(): Platform {
    const gap = this.calculateGap();
    const width = this.calculateWidth();
    const y = this.calculatePlatformY();
    const leftX = this.lastPlatformRightEdge + gap;
    const platform = this.pool.obtain();
    platform.init(leftX, y, width, Constants.PLATFORM_HEIGHT);
    this.assignSpecial(platform);
    if (Math.random() < Constants.COIN_SPAWN_CHANCE) platform.coin = true;
    this.lastPlatformRightEdge = leftX + width;
    return platform;
  }

  /** Moving islands from tier 1, crumbling from tier 2. */
  private assignSpecial(platform: Platform): void {
    const tier = this.progressionTier();
    if (tier === 0) return;
    const movingChance = tier >= 2 ? Constants.PLATFORM_MOVING_CHANCE_TIER2 : Constants.PLATFORM_MOVING_CHANCE_TIER1;
    if (Math.random() < movingChance) {
      const range =
        Constants.PLATFORM_MOVE_RANGE_MIN + Math.random() * (Constants.PLATFORM_MOVE_RANGE_MAX - Constants.PLATFORM_MOVE_RANGE_MIN);
      const omega =
        Constants.PLATFORM_MOVE_OMEGA_MIN + Math.random() * (Constants.PLATFORM_MOVE_OMEGA_MAX - Constants.PLATFORM_MOVE_OMEGA_MIN);
      platform.makeMoving(range, omega, Math.random() * Math.PI * 2);
      return;
    }
    if (tier >= 2 && Math.random() < Constants.PLATFORM_CRUMBLE_CHANCE_TIER2) platform.makeCrumbling();
  }

  /** 0 - below N; 1 - N..2N−1 (height jitter); 2 - ≥ 2N (height + width), N = LEVEL_UP_SCORE_INTERVAL. */
  private progressionTier(): number {
    const n = Constants.LEVEL_UP_SCORE_INTERVAL;
    return this.score < n ? 0 : this.score < n * 2 ? 1 : 2;
  }

  private calculateGap(): number {
    const progression = Math.min(this.score / 5, 1);
    const minGap = Constants.PLATFORM_MIN_GAP;
    const maxGap = minGap + (Constants.PLATFORM_MAX_GAP - minGap) * progression;
    return minGap + Math.random() * (maxGap - minGap);
  }

  private calculateWidth(): number {
    if (this.progressionTier() < 2) return Constants.PLATFORM_WIDTH;
    return Constants.PLATFORM_MIN_WIDTH + Math.random() * (Constants.PLATFORM_WIDTH - Constants.PLATFORM_MIN_WIDTH);
  }

  private calculatePlatformY(): number {
    if (this.progressionTier() === 0) return this.groundY;
    return this.groundY + (Math.random() * 2 - 1) * Constants.PLATFORM_VERTICAL_JITTER;
  }
}
