/**
 * Turns raw wheel events into shot steps. One wheel notch or one deliberate trackpad swipe = one step.
 * The momentum tail a trackpad sends after the finger lifts (same direction, never growing) is ignored.
 * Pure, so it can be tested without a browser.
 */
export const WHEEL = { step: 40, lock: 140, tail: 100, idle: 250, notch: 50, notchGap: 60 };
export function wheelStepper() {
  const w = { acc: 0, at: -1e9, lock: 0, last: 0 };
  /** dx, dy as the event gives them; mode = WheelEvent.deltaMode; page = page height in px. Returns -1, 0 or 1. */
  return (dx: number, dy: number, mode: number, now: number, page = 800): -1 | 0 | 1 => {
    const unit = mode === 1 ? 16 : mode === 2 ? page : 1, d = (Math.abs(dy) >= Math.abs(dx) ? dy : dx) * unit, gap = now - w.at, mag = Math.abs(d), dir = Math.sign(d);
    w.at = now; if (!d) return 0;
    if (now < w.lock) {
      const tail = dir === Math.sign(w.last) && mag <= Math.abs(w.last) + 2 && !(mag >= WHEEL.notch && gap >= WHEEL.notchGap); w.last = d;
      if (tail) { w.lock = now + WHEEL.tail; return 0; }
      w.acc = 0;
    }
    if (gap > WHEEL.idle || dir !== Math.sign(w.acc)) w.acc = 0; w.acc += d; w.last = d;
    if (Math.abs(w.acc) < WHEEL.step) return 0;
    const s = w.acc > 0 ? 1 : -1; w.acc = 0; w.lock = now + WHEEL.lock; return s;
  };
}
