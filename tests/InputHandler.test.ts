import { describe, expect, it } from 'vitest';
import { InputHandler } from '../src/input/InputHandler';

describe('InputHandler', () => {
  it('charges with hold time and queues a jump on release', () => {
    let t = 0;
    const h = new InputHandler(() => t);
    h.onTouchDown();
    t = 750;
    expect(h.getChargePercent()).toBeCloseTo(0.5);
    t = 5000;
    h.onTouchUp();
    expect(h.consumePendingJump()).toBe(1);
    expect(h.consumePendingJump()).toBe(-1);
  });
  it('repeated down (key autorepeat) does not restart the charge', () => {
    let t = 0;
    const h = new InputHandler(() => t);
    h.onTouchDown();
    t = 750;
    h.onTouchDown();
    expect(h.getChargePercent()).toBeCloseTo(0.5);
  });
});
