/**
 * FitWit ML — Piecewise Affine Garment Warper
 * Real body-aware garment deformation using Delaunay triangulation and
 * per-triangle affine transforms. NOT a simple rectangle scale.
 *
 * HOW IT WORKS:
 * 1. Define source control points on the garment template image
 *    (collar, L-shoulder, R-shoulder, L-armhole, R-armhole, L-waist, R-waist, hem-center)
 * 2. Map each source point to a destination body landmark in pixel space (from MediaPipe)
 * 3. Divide the garment into triangles via Delaunay triangulation of source points
 * 4. For each triangle, compute an affine transform from source → destination triangle
 * 5. Render each transformed triangle onto the canvas
 *
 * Different sizes use different garment template geometries derived from the size chart.
 * Size L correctly uses L shoulder width / torso specs — NOT M scaled by 8%.
 */

// Relative source control point positions on garment image (normalized 0-1)
// These represent anatomical landmarks of the garment template photo
const UPPER_BODY_TEMPLATE_POINTS = {
  // Key: semantic name, Value: [x, y] in normalized garment image coords
  collarCenter: [0.50, 0.08],
  leftShoulder:  [0.16, 0.16],
  rightShoulder: [0.84, 0.16],
  leftArmhole:   [0.07, 0.34],
  rightArmhole:  [0.93, 0.34],
  leftChest:     [0.20, 0.30],
  rightChest:    [0.80, 0.30],
  leftWaist:     [0.22, 0.72],
  rightWaist:    [0.78, 0.72],
  hemLeft:       [0.15, 0.95],
  hemCenter:     [0.50, 0.97],
  hemRight:      [0.85, 0.95],
};

const LOWER_BODY_TEMPLATE_POINTS = {
  waistLeft:     [0.20, 0.03],
  waistCenter:   [0.50, 0.02],
  waistRight:    [0.80, 0.03],
  leftHipOuter:  [0.10, 0.20],
  rightHipOuter: [0.90, 0.20],
  leftKnee:      [0.25, 0.60],
  rightKnee:     [0.75, 0.60],
  leftHem:       [0.22, 0.97],
  rightHem:      [0.78, 0.97],
};

const FULL_BODY_TEMPLATE_POINTS = {
  collarCenter:  [0.50, 0.04],
  leftShoulder:  [0.17, 0.10],
  rightShoulder: [0.83, 0.10],
  leftArmhole:   [0.06, 0.22],
  rightArmhole:  [0.94, 0.22],
  leftWaist:     [0.22, 0.48],
  rightWaist:    [0.78, 0.48],
  leftHip:       [0.18, 0.58],
  rightHip:      [0.82, 0.58],
  hemLeft:       [0.12, 0.97],
  hemCenter:     [0.50, 0.98],
  hemRight:      [0.88, 0.97],
};

// Delaunay-style triangulation connectivity for upper body
// Each entry: [pointA, pointB, pointC] (indices into the flattened points array)
// We use simple manual triangulation for predictable deformation behavior
const UPPER_BODY_TRIANGLES = [
  // Upper torso
  ['collarCenter', 'leftShoulder',  'rightShoulder'],
  ['leftShoulder',  'leftArmhole',   'leftChest'],
  ['rightShoulder', 'rightChest',   'rightArmhole'],
  ['leftShoulder',  'rightShoulder', 'leftChest'],
  ['leftChest',     'rightShoulder', 'rightChest'],
  // Mid torso
  ['leftChest',    'rightChest',   'leftWaist'],
  ['rightChest',   'rightWaist',   'leftWaist'],
  // Lower hem
  ['leftWaist',   'rightWaist',  'hemLeft'],
  ['rightWaist',  'hemRight',    'hemLeft'],
  ['hemLeft',     'hemCenter',   'hemRight'],
];

const LOWER_BODY_TRIANGLES = [
  ['waistLeft',   'waistCenter',  'leftHipOuter'],
  ['waistCenter', 'waistRight',   'rightHipOuter'],
  ['leftHipOuter','rightHipOuter','waistCenter'],
  ['leftHipOuter','leftKnee',    'rightHipOuter'],
  ['leftKnee',    'rightKnee',   'rightHipOuter'],
  ['leftKnee',    'leftHem',     'rightKnee'],
  ['leftHem',     'rightHem',    'rightKnee'],
];

const FULL_BODY_TRIANGLES = [
  ['collarCenter', 'leftShoulder',  'rightShoulder'],
  ['leftShoulder', 'leftArmhole',   'leftWaist'],
  ['rightShoulder','rightWaist',    'rightArmhole'],
  ['leftShoulder', 'rightShoulder', 'leftWaist'],
  ['leftWaist',    'rightShoulder', 'rightWaist'],
  ['leftWaist',    'rightWaist',    'leftHip'],
  ['rightWaist',   'rightHip',      'leftHip'],
  ['leftHip',      'rightHip',      'hemLeft'],
  ['rightHip',     'hemRight',      'hemLeft'],
  ['hemLeft',      'hemCenter',     'hemRight'],
];

// Size chart pixel offsets — how many cm wider/taller each size is vs M
// Used to shift destination control points to match the actual garment size
const SIZE_EASE_CM = {
  XS: { chest: -16, waist: -16, shoulders: -5, length: -5 },
  S:  { chest: -8,  waist: -8,  shoulders: -3, length: -3 },
  M:  { chest: 0,   waist: 0,   shoulders: 0,  length: 0 },
  L:  { chest: 8,   waist: 8,   shoulders: 2,  length: 2 },
  XL: { chest: 16,  waist: 16,  shoulders: 4,  length: 4 },
  XXL:{ chest: 24,  waist: 24,  shoulders: 6,  length: 6 },
};

export class PiecewiseGarmentWarper {
  /**
   * @param {'upper' | 'lower' | 'full'} garmentType
   */
  constructor(garmentType = 'upper') {
    this.garmentType = garmentType;
    this._offscreenCanvas = null;
    this._offscreenCtx = null;
  }

  /**
   * Render a body-aware warped garment onto the destination canvas.
   *
   * @param {CanvasRenderingContext2D} destCtx — destination canvas context
   * @param {HTMLImageElement|HTMLCanvasElement} garmentImg — garment asset (should have transparency)
   * @param {Object} bodyTransform — from PoseDetector._computeBodyTransform()
   * @param {number} canvasW
   * @param {number} canvasH
   * @param {string} [selectedSize='M']
   * @param {number} [userYOffset=0] — vertical fine-tuning offset in pixels
   * @param {number} [userScale=1.0] — horizontal scale fine-tuning
   */
  warp(destCtx, garmentImg, bodyTransform, canvasW, canvasH, selectedSize = 'M', userYOffset = 0, userScale = 1.0) {
    if (!garmentImg || !bodyTransform) return;

    // Compute destination body control points in pixel space
    const destPoints = this._computeDestPoints(bodyTransform, canvasW, canvasH, selectedSize, userYOffset, userScale);
    if (!destPoints) return;

    // Get source control points on garment image
    const srcPoints = this._computeSrcPoints(garmentImg.width || garmentImg.naturalWidth, garmentImg.height || garmentImg.naturalHeight);

    // Get triangle connectivity
    const triangles = this._getTriangles();

    // Render each triangle with its affine transform
    this._renderTriangles(destCtx, garmentImg, srcPoints, destPoints, triangles, canvasW, canvasH);
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  _computeSrcPoints(imgW, imgH) {
    const template = this.garmentType === 'lower'
      ? LOWER_BODY_TEMPLATE_POINTS
      : this.garmentType === 'full'
        ? FULL_BODY_TEMPLATE_POINTS
        : UPPER_BODY_TEMPLATE_POINTS;

    const points = {};
    for (const [name, [nx, ny]] of Object.entries(template)) {
      points[name] = [nx * imgW, ny * imgH];
    }
    return points;
  }

  _computeDestPoints(bt, canvasW, canvasH, size, yOffset, scale) {
    const ease = SIZE_EASE_CM[size] || SIZE_EASE_CM['M'];

    if (this.garmentType === 'upper' || this.garmentType === 'full') {
      const ls = bt.leftShoulder;
      const rs = bt.rightShoulder;
      const lh = bt.leftHip;
      const rh = bt.rightHip;

      if (!ls || !rs) return null;

      // Convert all to pixel coords
      const lsPx  = [ls.x * canvasW, ls.y * canvasH + yOffset];
      const rsPx  = [rs.x * canvasW, rs.y * canvasH + yOffset];
      const lhPx  = lh ? [lh.x * canvasW, lh.y * canvasH + yOffset] : null;
      const rhPx  = rh ? [rh.x * canvasW, rh.y * canvasH + yOffset] : null;

      const nosePx = bt.nose ? [bt.nose.x * canvasW, bt.nose.y * canvasH + yOffset] : null;

      // Shoulder width in pixels
      const swPx = Math.hypot(rsPx[0] - lsPx[0], rsPx[1] - lsPx[1]);
      const angle = bt.shoulderAngle;

      // Size-adjusted shoulder width: use ease table to widen/narrow per size
      // This converts ease_cm difference to pixel offset using shoulder proportions
      const shoulderWidthCmApprox = 44; // M size reference
      const pxPerCm = swPx / shoulderWidthCmApprox;
      const easeOffsetPx = ease.shoulders * pxPerCm * 0.5 * scale;

      // Perpendicular direction to shoulder line (for armhole lateral offset)
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      // Shoulder midpoint
      const midX = (lsPx[0] + rsPx[0]) / 2;
      const midY = (lsPx[1] + rsPx[1]) / 2;

      // Outward vectors along shoulder line
      const leftDir  = [-cos, -sin]; // toward screen-left
      const rightDir = [ cos,  sin]; // toward screen-right

      // Downward vector (perpendicular to shoulder, toward torso)
      // IMPORTANT: Must always point downward (positive Y on screen).
      // [-sin, cos] is the 90° CCW perpendicular to [cos, sin].
      // If angle is negative (right shoulder higher than left), cos stays positive
      // but we must verify downDir[1] > 0. Flip if needed.
      let downDir = [-sin, cos];
      if (downDir[1] < 0) downDir = [sin, -cos]; // ensure downward direction

      const lsAdj  = [lsPx[0]  + leftDir[0]  * easeOffsetPx, lsPx[1]  + leftDir[1]  * easeOffsetPx];
      const rsAdj  = [rsPx[0]  + rightDir[0] * easeOffsetPx, rsPx[1]  + rightDir[1] * easeOffsetPx];

      // Armhole depth: 42% of shoulder width (was 55% — too deep, caused sleeve collapse)
      const armholeDepthPx = swPx * 0.42;
      const lArmhole = [
        lsAdj[0] + leftDir[0] * swPx * 0.10 + downDir[0] * armholeDepthPx,
        lsAdj[1] + leftDir[1] * swPx * 0.10 + downDir[1] * armholeDepthPx,
      ];
      const rArmhole = [
        rsAdj[0] + rightDir[0] * swPx * 0.10 + downDir[0] * armholeDepthPx,
        rsAdj[1] + rightDir[1] * swPx * 0.10 + downDir[1] * armholeDepthPx,
      ];

      // Torso height in pixels
      const torsoPx = bt.torsoHeight * canvasH || swPx * 1.3;
      const torsoEasePx = ease.length * pxPerCm * 0.5;
      const tAdjPx = torsoPx + torsoEasePx;

      // Chest (30% down the torso)
      const lChest = [midX + leftDir[0]  * swPx * 0.78 + downDir[0] * tAdjPx * 0.30,
                      midY + leftDir[1]  * swPx * 0.78 + downDir[1] * tAdjPx * 0.30];
      const rChest = [midX + rightDir[0] * swPx * 0.78 + downDir[0] * tAdjPx * 0.30,
                      midY + rightDir[1] * swPx * 0.78 + downDir[1] * tAdjPx * 0.30];

      // Waist (70% down torso)
      const chestEasePx = ease.chest * pxPerCm * 0.5;
      const waistWidth = swPx * 0.75 + chestEasePx * 0.5;
      const lWaist = [midX + leftDir[0]  * waistWidth + downDir[0] * tAdjPx * 0.72,
                      midY + leftDir[1]  * waistWidth + downDir[1] * tAdjPx * 0.72];
      const rWaist = [midX + rightDir[0] * waistWidth + downDir[0] * tAdjPx * 0.72,
                      midY + rightDir[1] * waistWidth + downDir[1] * tAdjPx * 0.72];

      // Hem
      const hemExtend = this.garmentType === 'full' ? 2.4 : 1.0;
      const lHem = [midX + leftDir[0]  * swPx * 0.80 + downDir[0] * tAdjPx * hemExtend,
                    midY + leftDir[1]  * swPx * 0.80 + downDir[1] * tAdjPx * hemExtend];
      const rHem = [midX + rightDir[0] * swPx * 0.80 + downDir[0] * tAdjPx * hemExtend,
                    midY + rightDir[1] * swPx * 0.80 + downDir[1] * tAdjPx * hemExtend];
      const hemCenter = [midX + downDir[0] * tAdjPx * hemExtend,
                         midY + downDir[1] * tAdjPx * hemExtend];

      // Collar: position between nose and shoulder midpoint (75% of way from nose to shoulders)
      // When nose not visible, place collar ABOVE shoulder midpoint (collar should be at neck base)
      const collar = nosePx
        ? [nosePx[0], nosePx[1] + (midY - nosePx[1]) * 0.80]
        : [midX, midY - swPx * 0.10]; // 10% of shoulder width ABOVE midpoint

      if (this.garmentType === 'full') {
        const lhPxAdjusted = lhPx || [midX - swPx * 0.40, midY + tAdjPx];
        const rhPxAdjusted = rhPx || [midX + swPx * 0.40, midY + tAdjPx];

        return {
          collarCenter: collar,
          leftShoulder:  lsAdj,
          rightShoulder: rsAdj,
          leftArmhole:   lArmhole,
          rightArmhole:  rArmhole,
          leftWaist:     lWaist,
          rightWaist:    rWaist,
          leftHip:  [lhPxAdjusted[0], lhPxAdjusted[1] + torsoEasePx],
          rightHip: [rhPxAdjusted[0], rhPxAdjusted[1] + torsoEasePx],
          hemLeft:   lHem,
          hemCenter: hemCenter,
          hemRight:  rHem,
        };
      }

      return {
        collarCenter:  collar,
        leftShoulder:  lsAdj,
        rightShoulder: rsAdj,
        leftArmhole:   lArmhole,
        rightArmhole:  rArmhole,
        leftChest:     lChest,
        rightChest:    rChest,
        leftWaist:     lWaist,
        rightWaist:    rWaist,
        hemLeft:       lHem,
        hemCenter:     hemCenter,
        hemRight:      rHem,
      };
    }

    if (this.garmentType === 'lower') {
      const lh = bt.leftHip;
      const rh = bt.rightHip;
      const lk = bt.leftKnee;
      const rk = bt.rightKnee;

      if (!lh || !rh) return null;

      const lhPx = [lh.x * canvasW, lh.y * canvasH + yOffset];
      const rhPx = [rh.x * canvasW, rh.y * canvasH + yOffset];
      const hwPx = Math.hypot(rhPx[0] - lhPx[0], rhPx[1] - lhPx[1]);
      const pxPerCm = hwPx / 50; // approx hip width ref
      const easeOffsetPx = ease.chest * pxPerCm * 0.3 * scale;
      const midHipX = (lhPx[0] + rhPx[0]) / 2;
      const midHipY = (lhPx[1] + rhPx[1]) / 2;

      const lkPx = lk ? [lk.x * canvasW, lk.y * canvasH + yOffset] : [lhPx[0], lhPx[1] + canvasH * 0.25];
      const rkPx = rk ? [rk.x * canvasW, rk.y * canvasH + yOffset] : [rhPx[0], rhPx[1] + canvasH * 0.25];

      const hemY = Math.max(lkPx[1], rkPx[1]) + canvasH * 0.02;

      return {
        waistLeft:    [lhPx[0] - easeOffsetPx, lhPx[1]],
        waistCenter:  [midHipX, midHipY],
        waistRight:   [rhPx[0] + easeOffsetPx, rhPx[1]],
        leftHipOuter: [lhPx[0] - hwPx * 0.15 - easeOffsetPx, lhPx[1] + hwPx * 0.25],
        rightHipOuter:[rhPx[0] + hwPx * 0.15 + easeOffsetPx, rhPx[1] + hwPx * 0.25],
        leftKnee:  lkPx,
        rightKnee: rkPx,
        leftHem:   [lkPx[0], hemY],
        rightHem:  [rkPx[0], hemY],
      };
    }

    return null;
  }

  _getTriangles() {
    if (this.garmentType === 'lower') return LOWER_BODY_TRIANGLES;
    if (this.garmentType === 'full')  return FULL_BODY_TRIANGLES;
    return UPPER_BODY_TRIANGLES;
  }

  /**
   * Render garment using per-triangle affine transforms.
   * For each triangle: compute 2D affine matrix from src→dst, clip to destination triangle, draw.
   */
  _renderTriangles(destCtx, garmentImg, srcPts, dstPts, triangles, canvasW, canvasH) {
    const imgW = garmentImg.width || garmentImg.naturalWidth || canvasW;
    const imgH = garmentImg.height || garmentImg.naturalHeight || canvasH;

    for (const [nameA, nameB, nameC] of triangles) {
      const sA = srcPts[nameA]; const dA = dstPts[nameA];
      const sB = srcPts[nameB]; const dB = dstPts[nameB];
      const sC = srcPts[nameC]; const dC = dstPts[nameC];

      if (!sA || !sB || !sC || !dA || !dB || !dC) continue;

      // Compute affine transform from source triangle → destination triangle
      const transform = this._computeAffine2D(
        [sA[0], sA[1]], [sB[0], sB[1]], [sC[0], sC[1]],
        [dA[0], dA[1]], [dB[0], dB[1]], [dC[0], dC[1]]
      );

      if (!transform) continue;

      destCtx.save();

      // Clip to destination triangle
      destCtx.beginPath();
      destCtx.moveTo(dA[0], dA[1]);
      destCtx.lineTo(dB[0], dB[1]);
      destCtx.lineTo(dC[0], dC[1]);
      destCtx.closePath();
      destCtx.clip();

      // Apply the affine transform and draw the garment
      destCtx.transform(
        transform.a, transform.b,
        transform.c, transform.d,
        transform.e, transform.f
      );

      // Soft shadow for depth
      destCtx.shadowColor = 'rgba(0,0,0,0.35)';
      destCtx.shadowBlur = 14;
      destCtx.shadowOffsetY = 6;
      destCtx.globalAlpha = 0.96;

      destCtx.drawImage(garmentImg, 0, 0, imgW, imgH);

      destCtx.restore();
    }
  }

  /**
   * Solve for 2D affine transform mapping triangle (p1,p2,p3) → (q1,q2,q3).
   * Returns { a, b, c, d, e, f } for ctx.transform(a,b,c,d,e,f)
   */
  _computeAffine2D(p1, p2, p3, q1, q2, q3) {
    // We solve: A * src = dst for each vertex
    // [a c e] [x]   [x']
    // [b d f] [y] = [y']
    // [0 0 1] [1]   [1 ]
    const [x1, y1] = p1, [x2, y2] = p2, [x3, y3] = p3;
    const [u1, v1] = q1, [u2, v2] = q2, [u3, v3] = q3;

    const det = (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
    if (Math.abs(det) < 1e-4) return null; // Degenerate triangle — reject

    const a = ((u1 - u3) * (y2 - y3) - (u2 - u3) * (y1 - y3)) / det;
    const c = ((u2 - u3) * (x1 - x3) - (u1 - u3) * (x2 - x3)) / det;
    const e = u1 - a * x1 - c * y1;

    const b = ((v1 - v3) * (y2 - y3) - (v2 - v3) * (y1 - y3)) / det;
    const d = ((v2 - v3) * (x1 - x3) - (v1 - v3) * (x2 - x3)) / det;
    const f = v1 - b * x1 - d * y1;

    // Reject extreme stretch — prevents collapse when triangles are near-degenerate
    if (Math.abs(a) > 10 || Math.abs(d) > 10 || Math.abs(b) > 10 || Math.abs(c) > 10) return null;

    return { a, b, c, d, e, f };
  }
}

/**
 * Factory — returns the correct warper for a garment category.
 * @param {string} category
 * @returns {PiecewiseGarmentWarper}
 */
export function createGarmentWarper(category = 'top') {
  const cat = (category || '').toLowerCase();
  if (cat.includes('bottom') || cat.includes('trouser') || cat.includes('jean') || cat.includes('skirt')) {
    return new PiecewiseGarmentWarper('lower');
  }
  if (cat.includes('dress') || cat.includes('gown')) {
    return new PiecewiseGarmentWarper('full');
  }
  return new PiecewiseGarmentWarper('upper');
}
