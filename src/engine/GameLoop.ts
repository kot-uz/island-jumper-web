export const FIXED_DT = 1 / 60;
/** Cap on simulation steps per frame so a long stall doesn't spiral. */
const MAX_STEPS = 5;

/** requestAnimationFrame loop with a fixed-timestep accumulator. */
export class GameLoop {
  private running = false;
  private last = 0;
  private acc = 0;
  private rafId = 0;

  constructor(
    private readonly update: (dt: number) => void,
    private readonly render: () => void,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.acc = 0;
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    this.acc += Math.min((now - this.last) / 1000, MAX_STEPS * FIXED_DT);
    this.last = now;
    while (this.acc >= FIXED_DT) {
      this.update(FIXED_DT);
      this.acc -= FIXED_DT;
    }
    this.render();
    this.rafId = requestAnimationFrame(this.frame);
  };
}
