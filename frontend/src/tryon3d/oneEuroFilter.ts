export interface FilteredLandmark {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

class LowPassFilter {
  private s = 0;
  private initialized = false;
  private alpha: number;

  constructor(alpha: number) {
    this.alpha = alpha;
  }

  filter(value: number, alpha?: number): number {
    if (alpha !== undefined) this.alpha = alpha;
    if (!this.initialized) {
      this.s = value;
      this.initialized = true;
    } else {
      this.s = this.alpha * value + (1 - this.alpha) * this.s;
    }
    return this.s;
  }

  last(): number {
    return this.s;
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  reset(): void {
    this.initialized = false;
  }
}

export class OneEuroFilter {
  private freq: number;
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;
  private xFilter: LowPassFilter;
  private dxFilter: LowPassFilter;
  private lastTimeMs: number | null = null;

  constructor({ freq = 30, minCutoff = 1.3, beta = 0.04, dCutoff = 1.0 } = {}) {
    this.freq = freq;
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.xFilter = new LowPassFilter(this.computeAlpha(minCutoff));
    this.dxFilter = new LowPassFilter(this.computeAlpha(dCutoff));
  }

  private computeAlpha(cutoff: number): number {
    const te = 1.0 / this.freq;
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / te);
  }

  filter(value: number, timestampMs?: number): number {
    if (this.lastTimeMs !== null && timestampMs !== undefined) {
      const dt = (timestampMs - this.lastTimeMs) / 1000;
      if (dt > 0.0001 && dt < 1.0) {
        this.freq = 1.0 / dt;
      }
    }
    this.lastTimeMs = timestampMs ?? null;

    const dValue = this.xFilter.isInitialized()
      ? (value - this.xFilter.last()) * this.freq
      : 0;
    const edValue = this.dxFilter.filter(dValue, this.computeAlpha(this.dCutoff));
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue);
    return this.xFilter.filter(value, this.computeAlpha(cutoff));
  }

  reset(): void {
    this.xFilter.reset();
    this.dxFilter.reset();
    this.lastTimeMs = null;
  }
}

export class PoseLandmarkFilter {
  private filters: { x: OneEuroFilter; y: OneEuroFilter; z: OneEuroFilter }[];

  constructor(count = 33, opts?: { minCutoff?: number; beta?: number }) {
    this.filters = Array.from({ length: count }, () => ({
      x: new OneEuroFilter(opts),
      y: new OneEuroFilter(opts),
      z: new OneEuroFilter(opts),
    }));
  }

  filterAll(
    landmarks: Array<{ x: number; y: number; z?: number; visibility?: number }> | undefined | null,
    timestampMs: number
  ): FilteredLandmark[] | null {
    if (!landmarks) return null;
    return landmarks.map((lm, i) => {
      const f = this.filters[i];
      if (!f || !lm) {
        return { x: 0, y: 0, z: 0, visibility: 0 };
      }
      return {
        x: f.x.filter(lm.x, timestampMs),
        y: f.y.filter(lm.y, timestampMs),
        z: f.z.filter(lm.z ?? 0, timestampMs),
        visibility: lm.visibility ?? 1.0,
      };
    });
  }

  reset(): void {
    this.filters.forEach((f) => {
      f.x.reset();
      f.y.reset();
      f.z.reset();
    });
  }
}
