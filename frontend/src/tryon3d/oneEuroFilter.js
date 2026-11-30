/**
 * One Euro Filter (Casiez et al., CHI 2012)
 * Adaptive low-pass filter: eliminates jitter when still, minimizes lag on fast movement.
 */

class LowPassFilter {
  constructor(alpha, initVal = 0) {
    this.y = initVal;
    this.s = initVal;
    this.initialized = false;
    this.alpha = alpha;
  }

  filter(value, alpha) {
    if (alpha !== undefined) this.alpha = alpha;
    if (!this.initialized) {
      this.s = value;
      this.initialized = true;
    } else {
      this.s = this.alpha * value + (1 - this.alpha) * this.s;
    }
    this.y = value;
    return this.s;
  }
}

export class OneEuroFilter {
  constructor({ freq = 30, minCutoff = 1.2, beta = 0.04, dCutoff = 1.0 } = {}) {
    this.freq = freq;
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.xFilter = new LowPassFilter(this._alpha(minCutoff));
    this.dxFilter = new LowPassFilter(this._alpha(dCutoff));
    this.lastTime = null;
  }

  _alpha(cutoff) {
    const te = 1.0 / this.freq;
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / te);
  }

  filter(value, timestampMs) {
    if (this.lastTime !== null && timestampMs !== undefined) {
      const dt = (timestampMs - this.lastTime) / 1000;
      if (dt > 0.0001 && dt < 1.0) {
        this.freq = 1.0 / dt;
      }
    }
    this.lastTime = timestampMs ?? null;

    const dValue = this.xFilter.initialized
      ? (value - this.xFilter.s) * this.freq
      : 0;
    const edValue = this.dxFilter.filter(dValue, this._alpha(this.dCutoff));
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue);
    return this.xFilter.filter(value, this._alpha(cutoff));
  }

  reset() {
    this.xFilter.initialized = false;
    this.dxFilter.initialized = false;
    this.lastTime = null;
  }
}

export class PoseLandmarkFilter {
  constructor(count = 33, opts = {}) {
    this.filters = Array.from({ length: count }, () => ({
      x: new OneEuroFilter(opts),
      y: new OneEuroFilter(opts),
      z: new OneEuroFilter(opts),
    }));
  }

  filterAll(landmarks, timestampMs) {
    if (!landmarks) return null;
    return landmarks.map((lm, i) => {
      const f = this.filters[i];
      if (!f || !lm) return lm;
      return {
        x: f.x.filter(lm.x, timestampMs),
        y: f.y.filter(lm.y, timestampMs),
        z: f.z.filter(lm.z ?? 0, timestampMs),
        visibility: lm.visibility ?? 1.0,
      };
    });
  }

  reset() {
    this.filters.forEach((f) => {
      f.x.reset();
      f.y.reset();
      f.z.reset();
    });
  }
}
