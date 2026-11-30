/**
 * FitWit ML — Pose Detector
 * Clean interface wrapper around MediaPipe Pose.
 * Provides real-time 33-landmark detection with EMA smoothing and genuine FPS measurement.
 */

import { PoseLandmarkFilter } from '../../tryon3d/oneEuroFilter';

const MAX_HOLD_FRAMES = 10;
const MAX_PER_FRAME_STEP = 0.045;

export class PoseDetector {
  /**
   * @param {Object} options
   * @param {number} [options.smoothingAlpha=0.55] — EMA alpha; 0=freeze, 1=raw. Lower = smoother but laggier.
   * @param {number} [options.modelComplexity=1] — 0 (lite), 1 (full), 2 (heavy)
   * @param {number} [options.minDetectionConfidence=0.5]
   * @param {number} [options.minTrackingConfidence=0.5]
   */
  constructor(options = {}) {
    this.alpha = options.smoothingAlpha ?? 0.55;
    this.modelComplexity = options.modelComplexity ?? 1;
    this.minDetectionConfidence = options.minDetectionConfidence ?? 0.5;
    this.minTrackingConfidence = options.minTrackingConfidence ?? 0.5;

    this._pose = null;
    this._smoothed = null;
    this._oneEuro2D = new PoseLandmarkFilter(33, { minCutoff: 1.35, beta: 0.05 });
    this._oneEuro3D = new PoseLandmarkFilter(33, { minCutoff: 1.20, beta: 0.04 });
    this._lastValidResult = null;
    this._missedFrames = 0;
    this._ready = false;

    // Real FPS tracking
    this._frameCount = 0;
    this._fpsTimer = performance.now();
    this._fps = 0;

    // Kalman-like velocity damping per landmark (simple one-step)
    this._velocity = null;
    this.velocityDamping = 0.3; // How much velocity carries over

    this._onResults = null;
  }

  /** Returns true once the model is loaded and ready. */
  get isReady() { return this._ready; }

  /** Current measured FPS (updated every second). */
  get fps() { return this._fps; }

  /**
   * Loads MediaPipe Pose. Safe to call multiple times.
   * @returns {Promise<boolean>}
   */
  async initialize() {
    if (this._ready) return true;
    try {
      if (typeof window !== 'undefined' && !window.Pose) {
        await this._injectScript('https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js');
      }

      const PoseClass = window.Pose || (await import('@mediapipe/pose')).Pose;

      this._pose = new PoseClass({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
      });

      this._pose.setOptions({
        modelComplexity: this.modelComplexity,
        smoothLandmarks: true,         // MediaPipe internal smoothing (first pass)
        enableSegmentation: false,     // Handled by separate PersonSegmenter
        smoothSegmentation: false,
        minDetectionConfidence: this.minDetectionConfidence,
        minTrackingConfidence: this.minTrackingConfidence
      });

      this._pose.onResults((results) => this._handleResults(results));
      this._ready = true;
      return true;
    } catch (err) {
      console.error('[PoseDetector] Initialization failed:', err);
      return false;
    }
  }

  /**
   * Send a video frame for inference.
   * Results arrive asynchronously via the callback set with `onResults()`.
   * @param {HTMLVideoElement|HTMLCanvasElement|ImageBitmap} frame
   */
  async detect(frame) {
    if (!this._ready || !this._pose || this._isDetecting) return;
    if (frame instanceof HTMLVideoElement && frame.readyState < 2) return;

    this._isDetecting = true;

    // Measure real FPS
    this._frameCount++;
    const now = performance.now();
    const elapsed = now - this._fpsTimer;
    if (elapsed >= 1000) {
      this._fps = Math.round((this._frameCount * 1000) / elapsed);
      this._frameCount = 0;
      this._fpsTimer = now;
    }

    try {
      await this._pose.send({ image: frame });
    } catch (err) {
      // Transient frame drops under heavy load
    } finally {
      this._isDetecting = false;
    }
  }

  /**
   * Set a callback to receive pose results.
   * Callback signature: (poseResult: PoseResult | null) => void
   * PoseResult contains: { landmarks, worldLandmarks, bodyTransform, fps }
   * @param {Function} cb
   */
  onResults(cb) {
    this._onResults = cb;
  }

  /** Release resources. */
  destroy() {
    this._ready = false;
    if (this._pose) {
      try { this._pose.close(); } catch (_) {}
      this._pose = null;
    }
    this._smoothed = null;
    this._velocity = null;
    this._lastValidResult = null;
    this._missedFrames = 0;
    this._oneEuro2D.reset();
    this._oneEuro3D.reset();
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  _handleResults(results) {
    this._isDetecting = false;
    if (!this._onResults) return;

    const raw = results?.poseLandmarks;
    const rawWorld = results?.poseWorldLandmarks;

    // Upper-body mode: require shoulders (11, 12) >= 0.5; hold last pose for 10 frames if visibility drops
    const ls = raw?.[11];
    const rs = raw?.[12];
    const shouldersOk = ls && rs && (ls.visibility ?? 0) >= 0.5 && (rs.visibility ?? 0) >= 0.5;

    if (!raw || !shouldersOk) {
      this._missedFrames += 1;
      if (this._lastValidResult && this._missedFrames <= MAX_HOLD_FRAMES) {
        this._onResults({
          ...this._lastValidResult,
          held: true,
          fps: this._fps,
        });
        return;
      }
      this._onResults(null);
      return;
    }

    this._missedFrames = 0;
    const now = performance.now();
    const smoothed = this._smooth(raw, now);
    const smoothedWorld = rawWorld ? this._oneEuro3D.filterAll(rawWorld, now) : null;
    const bodyTransform = this._computeBodyTransform(smoothed, smoothedWorld);

    const payload = {
      landmarks: smoothed,
      worldLandmarks: smoothedWorld,
      bodyTransform,
      held: false,
      fps: this._fps,
    };
    this._lastValidResult = payload;
    this._onResults(payload);
  }

  /**
   * One Euro Filter + per-frame movement clamp (prevents garment sliding/snapping).
   */
  _smooth(raw, timestampMs) {
    const filtered = this._oneEuro2D.filterAll(raw, timestampMs);
    if (!this._smoothed) {
      this._smoothed = filtered.map((lm) => ({ ...lm }));
      return this._smoothed;
    }

    for (let i = 0; i < filtered.length; i++) {
      const cur = filtered[i];
      const prev = this._smoothed[i];
      const dx = Math.max(-MAX_PER_FRAME_STEP, Math.min(MAX_PER_FRAME_STEP, cur.x - prev.x));
      const dy = Math.max(-MAX_PER_FRAME_STEP, Math.min(MAX_PER_FRAME_STEP, cur.y - prev.y));
      const dz = Math.max(-MAX_PER_FRAME_STEP, Math.min(MAX_PER_FRAME_STEP, cur.z - prev.z));

      prev.x += dx;
      prev.y += dy;
      prev.z += dz;
      prev.visibility = cur.visibility;
    }
    return this._smoothed;
  }

  /**
   * Computes derived anatomical geometry from smoothed landmarks.
   * All values are in normalized [0,1] coords. Multiply by canvas W/H to get pixels.
   */
  _computeBodyTransform(lm, worldLm = null) {
    const ls = lm[11]; // anatomical left shoulder
    const rs = lm[12]; // anatomical right shoulder
    const lh = lm[23]; // left hip
    const rh = lm[24]; // right hip
    const le = lm[13]; // left elbow
    const re = lm[14]; // right elbow
    const lw = lm[15]; // left wrist
    const rw = lm[16]; // right wrist
    const lk = lm[25]; // left knee
    const rk = lm[26]; // right knee
    const nose = lm[0];

    const screenLeft = rs.x < ls.x ? rs : ls;
    const screenRight = rs.x < ls.x ? ls : rs;

    const shoulderWidth = Math.hypot(screenRight.x - screenLeft.x, screenRight.y - screenLeft.y);
    const shoulderAngle = Math.atan2(
      screenRight.y - screenLeft.y,
      screenRight.x - screenLeft.x
    );

    const shoulderCenter = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };

    // Torso downward unit vector (perpendicular to shoulder line)
    const downX = -Math.sin(shoulderAngle);
    const downY = Math.cos(shoulderAngle);

    // Neck base: shoulder midpoint shifted slightly toward nose direction
    const noseDirX = nose ? nose.x - shoulderCenter.x : -downX;
    const noseDirY = nose ? nose.y - shoulderCenter.y : -downY;
    const noseLen = Math.hypot(noseDirX, noseDirY) || 1;
    const neck = {
      x: shoulderCenter.x + (noseDirX / noseLen) * (shoulderWidth * 0.14),
      y: shoulderCenter.y + (noseDirY / noseLen) * (shoulderWidth * 0.14),
      visibility: Math.min(ls.visibility ?? 1, rs.visibility ?? 1),
    };

    // Upper-body mode: use real hips ONLY when visibility > 0.6; else estimate waist = shoulderMid + 1.4 * shoulderWidth
    const hipsReliable = lh && rh && (lh.visibility ?? 0) > 0.6 && (rh.visibility ?? 0) > 0.6;
    const estimatedWaist = {
      x: shoulderCenter.x + downX * (shoulderWidth * 1.4),
      y: shoulderCenter.y + downY * (shoulderWidth * 1.4),
    };
    const hipCenter = hipsReliable
      ? { x: (lh.x + rh.x) / 2, y: (lh.y + rh.y) / 2 }
      : estimatedWaist;

    const kneeCenter = lk && rk ? { x: (lk.x + rk.x) / 2, y: (lk.y + rk.y) / 2 } : hipCenter;
    const hipWidth = hipsReliable ? Math.hypot(rh.x - lh.x, rh.y - lh.y) : shoulderWidth * 0.85;
    const torsoHeight = Math.hypot(hipCenter.x - shoulderCenter.x, hipCenter.y - shoulderCenter.y);

    const worldShoulderWidth =
      worldLm?.[11] && worldLm?.[12]
        ? Math.hypot(worldLm[12].x - worldLm[11].x, worldLm[12].y - worldLm[11].y, worldLm[12].z - worldLm[11].z)
        : null;

    const leftArmAngle  = le ? Math.atan2(le.y - ls.y, le.x - ls.x) : 0;
    const rightArmAngle = re ? Math.atan2(re.y - rs.y, re.x - rs.x) : 0;

    // Landmark visibility scores for confidence reporting
    const upperBodyVisibility = Math.min(ls.visibility ?? 1, rs.visibility ?? 1);
    const lowerBodyVisibility = hipsReliable ? Math.min(lh.visibility ?? 0, rh.visibility ?? 0) : 0;

    return {
      landmarks: lm,
      worldLandmarks: worldLm,
      // Anchors (normalized 0-1)
      shoulderCenter,
      hipCenter,
      estimatedWaist,
      hipsReliable,
      kneeCenter,
      neck,
      shoulderWidth,
      worldShoulderWidth,
      hipWidth,
      torsoHeight,
      shoulderAngle,
      leftArmAngle,
      rightArmAngle,
      nose,

      // Per-arm articulation endpoints
      leftElbow:  le,
      rightElbow: re,
      leftWrist:  lw,
      rightWrist: rw,
      leftShoulder:  ls,
      rightShoulder: rs,
      leftHip:   lh,
      rightHip:  rh,
      leftKnee:  lk,
      rightKnee: rk,

      // Confidence
      upperBodyVisibility,
      lowerBodyVisibility,
    };
  }

  _injectScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
}
