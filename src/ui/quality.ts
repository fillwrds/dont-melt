const SAMPLE = 90;
const SLOW = 24;
const STEP = 0.25;

/** Lowers the canvas resolution on slow devices, but only while that really makes frames faster. */
export class QualityGuard {
  level = 1;
  private sum = 0;
  private n = 0;
  private before = 0;
  private done = false;

  /** Takes the time of one frame; true when the level has changed. */
  push(ms: number): boolean {
    if (this.done || ms > 250) return false;
    this.sum += ms;
    if (++this.n < SAMPLE) return false;
    const avg = this.sum / this.n;
    this.sum = this.n = 0;
    if (this.before && avg > this.before * 0.92) {
      this.done = true;
      this.level += STEP;
      return true;
    }
    this.before = 0;
    if (avg <= SLOW) return false;
    if (this.level <= 0.5) {
      this.done = true;
      return false;
    }
    this.before = avg;
    this.level -= STEP;
    return true;
  }
}
