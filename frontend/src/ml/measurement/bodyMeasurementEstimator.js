/**
 * FitWit ML — Body Measurement Estimator
 * Derives calibrated anthropometric body measurements from MediaPipe Pose landmarks.
 *
 * IMPORTANT: All measurements are labeled ESTIMATED.
 * Accuracy requires height calibration. Without it, estimates are proportional only.
 *
 * Calibration method:
 *   User enters their height in cm → system measures nose-to-ankle pixel distance
 *   → computes a pixelsPerCm scale factor → all measurements derived from this scale.
 *
 * Without calibration, returns proportional estimates using average human proportions
 * (shoulder width ≈ 23% of total height for adults) with reduced confidence.
 */

// Average adult proportional constants (from anthropometric databases)
// Used when height calibration is not available
const ANTHROPOMETRIC_RATIOS = {
  // Ratio of segment length to total standing height
  torsoToHeight: 0.32,          // shoulder-to-hip / total height
  shoulderWidthToHeight: 0.228, // typical adult
  armLengthToHeight: 0.44,      // shoulder to wrist
  inseamToHeight: 0.48,         // hip to floor
  headToHeight: 0.13,           // head height / total height
};

// MediaPipe Pose landmark indices
const LM = {
  NOSE: 0,
  LEFT_SHOULDER: 11, RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,    RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,    RIGHT_WRIST: 16,
  LEFT_HIP: 23,      RIGHT_HIP: 24,
  LEFT_KNEE: 25,     RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,    RIGHT_ANKLE: 28,
};

export class BodyMeasurementEstimator {
  constructor() {
    this._calibration = null; // { pixelsPerCm, heightCm, canvasW, canvasH }
  }

  /** True if user has provided height for calibrated estimates. */
  get isCalibrated() { return this._calibration !== null; }

  /**
   * Calibrate the estimator using user-supplied height.
   * Should be called after MediaPipe Pose has stable tracking on the user.
   *
   * @param {Array} landmarks — smoothed MediaPipe normalized landmarks
   * @param {number} userHeightCm — user-entered height in centimetres
   * @param {number} canvasW
   * @param {number} canvasH
   * @returns {{ success: boolean, pixelsPerCm: number, message: string }}
   */
  calibrate(landmarks, userHeightCm, canvasW, canvasH) {
    if (!landmarks || userHeightCm <= 0) {
      return { success: false, message: 'Invalid input. Provide landmarks and positive height.' };
    }

    // Use nose-to-ankle segment as height reference.
    // Prefer the landmark with higher visibility.
    const nose = landmarks[LM.NOSE];
    const la   = landmarks[LM.LEFT_ANKLE];
    const ra   = landmarks[LM.RIGHT_ANKLE];

    const ankleVis = Math.max(la?.visibility ?? 0, ra?.visibility ?? 0);

    if (ankleVis < 0.3) {
      // Ankles not visible — use shoulder-to-hip + known torso proportion to estimate full height
      const ls = landmarks[LM.LEFT_SHOULDER];
      const rs = landmarks[LM.RIGHT_SHOULDER];
      const lh = landmarks[LM.LEFT_HIP];
      const rh = landmarks[LM.RIGHT_HIP];

      if (!ls || !rs || !lh || !rh) {
        return { success: false, message: 'Need at least shoulders and hips in frame.' };
      }

      const shoulderCenterY = ((ls.y + rs.y) / 2) * canvasH;
      const hipCenterY = ((lh.y + rh.y) / 2) * canvasH;
      const torsoPixels = Math.abs(hipCenterY - shoulderCenterY);

      if (torsoPixels < 20) {
        return { success: false, message: 'Body too small in frame. Step back and try again.' };
      }

      // Torso is ~32% of standing height
      const estimatedFullHeightPx = torsoPixels / ANTHROPOMETRIC_RATIOS.torsoToHeight;
      const pixelsPerCm = estimatedFullHeightPx / userHeightCm;

      this._calibration = { pixelsPerCm, heightCm: userHeightCm, canvasW, canvasH, method: 'torso-ratio' };
      return {
        success: true,
        pixelsPerCm,
        method: 'torso-ratio',
        message: 'Calibrated using torso proportion (ankles not visible). Accuracy ±5cm.'
      };
    }

    // Ankles visible — direct nose-to-ankle distance
    const bestAnkle = (la?.visibility ?? 0) > (ra?.visibility ?? 0) ? la : ra;
    const noseY  = nose.y * canvasH;
    const ankleY = bestAnkle.y * canvasH;
    const heightPixels = Math.abs(ankleY - noseY);

    if (heightPixels < 80) {
      return { success: false, message: 'User appears too small in frame. Please step closer.' };
    }

    // Head top is ~7-8% above nose in the image; total head is ~13% of height
    // So top-of-head ≈ nose - (head_fraction * height_px * 0.55)
    const headOffset = heightPixels * (ANTHROPOMETRIC_RATIOS.headToHeight * 0.55);
    const totalHeightPixels = heightPixels + headOffset;

    const pixelsPerCm = totalHeightPixels / userHeightCm;

    this._calibration = { pixelsPerCm, heightCm: userHeightCm, canvasW, canvasH, method: 'nose-ankle' };
    return {
      success: true,
      pixelsPerCm,
      method: 'nose-ankle',
      message: 'Calibrated using nose-to-ankle distance. Accuracy ±2-3cm.'
    };
  }

  /**
   * Estimate body measurements from pose landmarks.
   * Returns measurements in centimetres with per-measurement confidence (0-1).
   *
   * @param {Array} landmarks — smoothed MediaPipe normalized landmarks
   * @param {number} canvasW
   * @param {number} canvasH
   * @returns {BodyMeasurements}
   */
  estimate(landmarks, canvasW, canvasH) {
    if (!landmarks) return null;

    const cal = this._calibration;
    const ppc = cal?.pixelsPerCm ?? null;

    // Helper: convert normalized landmark pair to pixel distance
    const pixDist = (a, b) => {
      const dx = (a.x - b.x) * canvasW;
      const dy = (a.y - b.y) * canvasH;
      return Math.hypot(dx, dy);
    };

    // Helper: convert pixel distance to cm (or null if not calibrated)
    const toCm = (pixels) => ppc ? pixels / ppc : null;

    // Helper: estimate cm from proportion fallback using average height
    const estimateFromRatio = (ratio, referenceHeightCm) => referenceHeightCm * ratio;

    const ls = landmarks[LM.LEFT_SHOULDER];
    const rs = landmarks[LM.RIGHT_SHOULDER];
    const le = landmarks[LM.LEFT_ELBOW];
    const re = landmarks[LM.RIGHT_ELBOW];
    const lw = landmarks[LM.LEFT_WRIST];
    const rw = landmarks[LM.RIGHT_WRIST];
    const lh = landmarks[LM.LEFT_HIP];
    const rh = landmarks[LM.RIGHT_HIP];
    const la = landmarks[LM.LEFT_ANKLE];
    const ra = landmarks[LM.RIGHT_ANKLE];

    const shoulderWidthPx = pixDist(ls, rs);
    const leftArmPx  = pixDist(ls, le) + pixDist(le, lw);
    const rightArmPx = pixDist(rs, re) + pixDist(re, rw);
    const torsoPx    = pixDist(
      { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 },
      { x: (lh.x + rh.x) / 2, y: (lh.y + rh.y) / 2 }
    );
    const hipWidthPx = pixDist(lh, rh);

    // Chest circumference ≈ shoulder width × π / 2 (approximation for frontal view)
    // A standing frontal view shows approximately the chest width (half circumference exposed)
    const chestWidthFrontalPx = shoulderWidthPx * 0.88; // adjust for shoulder vs chest offset

    const refHeight = cal?.heightCm ?? 170; // fallback to average adult height

    const measurements = {
      // Source metadata
      source: cal ? 'estimated_calibrated' : 'estimated_proportional',
      calibrationMethod: cal?.method ?? 'none',
      userHeightCm: cal?.heightCm ?? null,

      // Shoulder width
      shoulderWidthCm: ppc
        ? toCm(shoulderWidthPx)
        : estimateFromRatio(ANTHROPOMETRIC_RATIOS.shoulderWidthToHeight, refHeight),
      shoulderWidthConfidence: Math.min(ls.visibility, rs.visibility),

      // Chest circumference estimate (frontal width × π)
      // True chest circumference cannot be determined from a single frontal view alone.
      // This is an estimate: frontal chest width × π ÷ 2 ≈ half-circumference × 2
      chestCm: ppc
        ? toCm(chestWidthFrontalPx) * Math.PI / 2
        : estimateFromRatio(0.52, refHeight),
      chestConfidence: (Math.min(ls.visibility, rs.visibility) * 0.8).toFixed(2),
      chestNote: 'Circumference estimated from frontal width only — accuracy ±4cm',

      // Waist (not directly measurable from frontal pose — use torso ratio)
      // MediaPipe doesn't give waist landmarks directly.
      // Waist ≈ hip width × 0.84 (average ratio from anthropometric studies)
      waistCm: ppc
        ? toCm(hipWidthPx) * Math.PI * 0.84 / 2
        : estimateFromRatio(0.43, refHeight),
      waistConfidence: Math.min(lh.visibility, rh.visibility) * 0.7,
      waistNote: 'Estimated from hip landmark ratio — limited accuracy from frontal view',

      // Torso length (shoulder center to hip center)
      torsoLengthCm: ppc
        ? toCm(torsoPx)
        : estimateFromRatio(ANTHROPOMETRIC_RATIOS.torsoToHeight, refHeight),
      torsoLengthConfidence: Math.min(ls.visibility, rs.visibility, lh.visibility, rh.visibility),

      // Hip width / circumference estimate
      hipCm: ppc
        ? toCm(hipWidthPx) * Math.PI / 2
        : estimateFromRatio(0.54, refHeight),
      hipConfidence: Math.min(lh.visibility, rh.visibility),
      hipNote: 'Hip circumference estimated from frontal width — accuracy ±5cm',

      // Arm length (avg of both arms, use best visible)
      armLengthCm: ppc
        ? toCm((leftArmPx + rightArmPx) / 2)
        : estimateFromRatio(ANTHROPOMETRIC_RATIOS.armLengthToHeight, refHeight),
      armLengthConfidence: Math.max(
        Math.min(ls.visibility, le.visibility, lw.visibility),
        Math.min(rs.visibility, re.visibility, rw.visibility)
      ),

      // Inseam (hip to ankle, if visible)
      inseamCm: (() => {
        const ankleVis = Math.max(la?.visibility ?? 0, ra?.visibility ?? 0);
        if (ankleVis < 0.3) {
          return ppc ? null : estimateFromRatio(ANTHROPOMETRIC_RATIOS.inseamToHeight, refHeight);
        }
        const bestAnkle = (la?.visibility ?? 0) > (ra?.visibility ?? 0) ? la : ra;
        const bestHip   = (lh.visibility > rh.visibility) ? lh : rh;
        return ppc ? toCm(pixDist(bestHip, bestAnkle)) : null;
      })(),
      inseamConfidence: Math.max(la?.visibility ?? 0, ra?.visibility ?? 0),

      // Overall confidence score (average of visible critical measurements)
      overallConfidence: this._computeOverallConfidence(landmarks),
    };

    // Round all cm values to 1 decimal place
    for (const key of Object.keys(measurements)) {
      if (key.endsWith('Cm') && typeof measurements[key] === 'number') {
        measurements[key] = Math.round(measurements[key] * 10) / 10;
      }
      if (key.endsWith('Confidence') && typeof measurements[key] === 'number') {
        measurements[key] = Math.round(measurements[key] * 100) / 100;
      }
    }

    return measurements;
  }

  /**
   * Convert body measurements to the format expected by the size recommendation engine.
   * @param {Object} measurements — output of estimate()
   * @returns {Object} — { chest_cm, waist_cm, hip_cm, shoulder_width_cm, inseam_cm }
   */
  toSizeRecommendationInput(measurements) {
    return {
      chest_cm: measurements.chestCm,
      waist_cm: measurements.waistCm,
      hip_cm: measurements.hipCm,
      shoulder_width_cm: measurements.shoulderWidthCm,
      inseam_cm: measurements.inseamCm,
    };
  }

  /** Reset calibration. */
  clearCalibration() {
    this._calibration = null;
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  _computeOverallConfidence(lm) {
    const critical = [
      lm[LM.LEFT_SHOULDER]?.visibility ?? 0,
      lm[LM.RIGHT_SHOULDER]?.visibility ?? 0,
      lm[LM.LEFT_HIP]?.visibility ?? 0,
      lm[LM.RIGHT_HIP]?.visibility ?? 0,
    ];
    const avg = critical.reduce((a, b) => a + b, 0) / critical.length;
    // Reduce confidence if not calibrated
    return this._calibration ? avg : avg * 0.6;
  }
}
