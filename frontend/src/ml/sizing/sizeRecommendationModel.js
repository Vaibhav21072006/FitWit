/**
 * FitWit ML — Browser-Side Size Recommendation Engine
 * Mirrors the backend size_recommendation_service.py logic in the browser
 * so recommendations can be made in real time without a round-trip to the server.
 *
 * Uses ACTUAL garment size chart measurements (from catalog data) when available.
 * Falls back to standard atelier size charts otherwise.
 *
 * Returns a recommendation with genuine confidence computed from ease fit scores.
 * NO hardcoded percentages. NO fake outputs.
 */

// Standard size charts (matching backend DEFAULT_SIZE_CHARTS)
export const DEFAULT_SIZE_CHARTS = {
  top: {
    XS:  { chest: 84,  waist: 70,  length: 66, shoulders: 40 },
    S:   { chest: 92,  waist: 78,  length: 68, shoulders: 42 },
    M:   { chest: 100, waist: 86,  length: 71, shoulders: 45 },
    L:   { chest: 108, waist: 94,  length: 73, shoulders: 47 },
    XL:  { chest: 116, waist: 102, length: 75, shoulders: 49 },
    XXL: { chest: 124, waist: 110, length: 77, shoulders: 51 },
  },
  outerwear: {
    XS:  { chest: 90,  waist: 76,  length: 74, shoulders: 41 },
    S:   { chest: 98,  waist: 84,  length: 76, shoulders: 43 },
    M:   { chest: 106, waist: 92,  length: 79, shoulders: 46 },
    L:   { chest: 114, waist: 100, length: 81, shoulders: 48 },
    XL:  { chest: 122, waist: 108, length: 83, shoulders: 50 },
    XXL: { chest: 130, waist: 116, length: 85, shoulders: 52 },
  },
  bottom: {
    XS:  { waist: 68, hips: 88,  length: 98,  inseam: 74 },
    S:   { waist: 74, hips: 94,  length: 100, inseam: 76 },
    M:   { waist: 82, hips: 100, length: 102, inseam: 78 },
    L:   { waist: 90, hips: 106, length: 104, inseam: 80 },
    XL:  { waist: 98, hips: 112, length: 106, inseam: 81 },
    XXL: { waist: 106,hips: 118, length: 108, inseam: 82 },
  },
  dress: {
    XS:  { chest: 82,  waist: 64, hips: 88,  length: 110 },
    S:   { chest: 88,  waist: 70, hips: 94,  length: 112 },
    M:   { chest: 96,  waist: 78, hips: 102, length: 115 },
    L:   { chest: 104, waist: 86, hips: 110, length: 117 },
    XL:  { chest: 112, waist: 94, hips: 118, length: 119 },
    XXL: { chest: 120, waist: 102,hips: 126, length: 121 },
  },
};

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export class SizeRecommendationModel {
  /**
   * @param {Object} options
   * @param {number} [options.hysteresisThreshold=8] — minimum confidence delta to switch size.
   *   Prevents M→L→M flicker when measurements oscillate.
   */
  constructor(options = {}) {
    this.hysteresisThreshold = options.hysteresisThreshold ?? 8;
    this._lastRecommendedSize = null;
    this._lastConfidence = 0;
  }

  /**
   * Compute size recommendation from body measurements and garment size chart.
   *
   * @param {Object} bodyMeasurements — from BodyMeasurementEstimator.toSizeRecommendationInput()
   *   { chest_cm, waist_cm, hip_cm, shoulder_width_cm, inseam_cm }
   * @param {string} garmentCategory — 'top' | 'bottom' | 'outerwear' | 'dress'
   * @param {Object|null} [customSizeChart] — garment-specific size chart from catalog (overrides default)
   * @param {string} [fitPreference='regular'] — 'tight' | 'fitted' | 'regular' | 'relaxed' | 'oversized'
   * @param {string} [fabricStretch='medium'] — 'non-stretch' | 'medium' | 'high'
   * @param {number} [measurementConfidence=1.0] — confidence from BodyMeasurementEstimator (0-1)
   *
   * @returns {SizeRecommendation}
   */
  recommend(
    bodyMeasurements,
    garmentCategory = 'top',
    customSizeChart = null,
    fitPreference = 'regular',
    fabricStretch = 'medium',
    measurementConfidence = 1.0,
  ) {
    const cat = this._resolveCategory(garmentCategory);
    const chart = customSizeChart || DEFAULT_SIZE_CHARTS[cat];

    if (!chart) return this._nullResult('Unknown garment category');
    if (!bodyMeasurements) return this._nullResult('No body measurements provided');

    const body = {
      chest:     bodyMeasurements.chest_cm ?? 96,
      waist:     bodyMeasurements.waist_cm ?? 80,
      hips:      bodyMeasurements.hip_cm ?? 98,
      shoulders: bodyMeasurements.shoulder_width_cm ?? 44,
      inseam:    bodyMeasurements.inseam_cm ?? 78,
    };

    // Stretch offset adjusts ease requirement based on fabric elasticity
    const stretchOffset = { 'high': -3.0, 'medium': -1.5, 'non-stretch': 1.0 }[fabricStretch] ?? -1.5;

    // Target ease (cm) based on desired fit style
    const targetEase = ({
      tight: 2.0, fitted: 4.5, regular: 7.5, relaxed: 11.0, oversized: 15.0
    })[fitPreference.toLowerCase()] ?? 7.5;
    const effectiveTargetEase = targetEase + stretchOffset;

    const evaluations = [];

    for (const [sizeName, dims] of Object.entries(chart)) {
      const { score, confidence, deltas } = this._evaluateSize(dims, body, effectiveTargetEase);
      const fitType = this._classifyFit(deltas);

      evaluations.push({
        size: sizeName,
        score,
        confidence,
        fitType,
        deltas,
        isRecommended: false,
      });
    }

    if (evaluations.length === 0) return this._nullResult('Empty size chart');

    // Sort by score descending to find best
    evaluations.sort((a, b) => b.score - a.score);
    const best = evaluations[0];

    // Hysteresis: only switch recommendation if new size is meaningfully better
    let recommendedSize = best.size;
    if (
      this._lastRecommendedSize &&
      this._lastRecommendedSize !== best.size &&
      best.confidence - this._lastConfidence < this.hysteresisThreshold
    ) {
      // Stick with previous recommendation to prevent flickering
      recommendedSize = this._lastRecommendedSize;
      const sticky = evaluations.find(e => e.size === recommendedSize);
      if (sticky) sticky.isRecommended = true;
    } else {
      best.isRecommended = true;
      this._lastRecommendedSize = best.size;
      this._lastConfidence = best.confidence;
    }

    // Adjust final confidence by measurement quality
    const adjustedConfidence = Math.round(best.confidence * Math.sqrt(measurementConfidence));

    // Produce fit note based on confidence level
    const fitNote = this._generateFitNote(recommendedSize, adjustedConfidence, fitPreference, fabricStretch);

    // Re-sort to standard size order for display
    const orderedEvaluations = [...evaluations].sort(
      (a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)
    );

    return {
      recommendedSize,
      confidence: adjustedConfidence,
      expectedFit: best.fitType,
      fabricStretch,
      fitPreference,
      fitNote,
      measurementSource: bodyMeasurements.source ?? 'unknown',
      allSizes: orderedEvaluations,
    };
  }

  /** Reset hysteresis state (call when garment changes). */
  resetHysteresis() {
    this._lastRecommendedSize = null;
    this._lastConfidence = 0;
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  _evaluateSize(dims, body, targetEase) {
    const deltas = [];
    const scorePairs = []; // [score, weight]

    if ('chest' in dims) {
      const ease = dims.chest - body.chest;
      const diff = Math.abs(ease - targetEase);
      const score = Math.max(0, 1 - diff / 12);
      const status = ease < 2 ? 'snug' : ease > 14 ? 'loose' : 'ideal';
      scorePairs.push([score, 0.40]);
      deltas.push({ area: 'Chest / Bust', bodyCm: body.chest, garmentCm: dims.chest, easeCm: round1(ease), status });
    }

    if ('waist' in dims) {
      const ease = dims.waist - body.waist;
      const diff = Math.abs(ease - targetEase);
      const score = Math.max(0, 1 - diff / 10);
      const status = ease < 1.5 ? 'snug' : ease > 12 ? 'loose' : 'ideal';
      scorePairs.push([score, 0.30]);
      deltas.push({ area: 'Waist', bodyCm: body.waist, garmentCm: dims.waist, easeCm: round1(ease), status });
    }

    if ('hips' in dims) {
      const ease = dims.hips - body.hips;
      const diff = Math.abs(ease - targetEase);
      const score = Math.max(0, 1 - diff / 10);
      const status = ease < 2 ? 'snug' : ease > 12 ? 'loose' : 'ideal';
      scorePairs.push([score, 0.20]);
      deltas.push({ area: 'Hips', bodyCm: body.hips, garmentCm: dims.hips, easeCm: round1(ease), status });
    }

    if ('shoulders' in dims) {
      const ease = dims.shoulders - body.shoulders;
      const diff = Math.abs(ease - 1.5); // Shoulders: ideal ease ~1.5cm
      const score = Math.max(0, 1 - diff / 5);
      const status = ease < 0 ? 'tight' : ease > 3.5 ? 'wide' : 'ideal';
      scorePairs.push([score, 0.20]);
      deltas.push({ area: 'Shoulders', bodyCm: body.shoulders, garmentCm: dims.shoulders, easeCm: round1(ease), status });
    }

    const totalWeight = scorePairs.reduce((s, [, w]) => s + w, 0);
    const weightedScore = totalWeight > 0
      ? scorePairs.reduce((s, [sc, w]) => s + sc * w, 0) / totalWeight
      : 0.5;

    return {
      score: weightedScore,
      confidence: Math.round(weightedScore * 100),
      deltas,
    };
  }

  _classifyFit(deltas) {
    const chestDelta = deltas.find(d => d.area === 'Chest / Bust');
    const ease = chestDelta?.easeCm ?? 7;
    if (ease < 3) return 'Fitted / Tailored';
    if (ease < 8) return 'Regular Fit';
    if (ease < 14) return 'Relaxed Fit';
    return 'Oversized';
  }

  _generateFitNote(size, confidence, fitPref, stretch) {
    if (confidence >= 85) {
      return `Size ${size} is an excellent anatomical match for your body profile with ${stretch} stretch fabric and ${fitPref} fit preference.`;
    }
    if (confidence >= 68) {
      return `Size ${size} is recommended. Sizing up is viable if you prefer a looser silhouette.`;
    }
    return `Size ${size} is the closest match. Check individual measurements for your preferred fit.`;
  }

  _resolveCategory(cat) {
    const c = (cat || '').toLowerCase();
    if (c.includes('bottom') || c.includes('trouser') || c.includes('jean') || c.includes('skirt')) return 'bottom';
    if (c.includes('dress') || c.includes('gown')) return 'dress';
    if (c.includes('jacket') || c.includes('coat') || c.includes('blazer') || c.includes('outerwear')) return 'outerwear';
    return 'top';
  }

  _nullResult(reason) {
    return { recommendedSize: null, confidence: 0, fitNote: reason, allSizes: [] };
  }
}

function round1(n) { return Math.round(n * 10) / 10; }
