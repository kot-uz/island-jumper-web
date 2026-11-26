export interface ScoreStore {
  getBestScore(): number;
  saveBestScore(score: number): void;
}

export class ScoreManager {
  currentScore = 0;
  bestScore: number;
  /** Perfect landings in a row. */
  combo = 0;

  constructor(private readonly store: ScoreStore) {
    this.bestScore = store.getBestScore();
  }

  addPoint(): boolean {
    return this.addPoints(1);
  }

  /** Adds [n] points; returns true if this set a new best score. */
  addPoints(n: number): boolean {
    this.currentScore += n;
    const newRecord = this.currentScore > this.bestScore;
    if (newRecord) {
      this.bestScore = this.currentScore;
      this.store.saveBestScore(this.bestScore);
    }
    return newRecord;
  }

  incrementCombo(): number {
    return ++this.combo;
  }

  resetCombo(): void {
    this.combo = 0;
  }

  reset(): void {
    this.currentScore = 0;
    this.combo = 0;
  }
}
