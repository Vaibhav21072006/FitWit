/**
 * FitWit Garment Fitters — Constrained 24x32 Skinned Mesh (Torso-Isolated + Edge-Clamped)
 *
 * Key fixes:
 *  - Torso isolation: vertices between shoulder seams (0.26 <= u <= 0.74) are weighted 100%
 *    to spine, so raising an arm never drags the torso sideways.
 *  - Arm weights: outside shoulder seams, smoothstep blend over ~15% shoulder width at armpit,
 *    capped to max 2 bone influences per vertex and normalized.
 *  - Edge stretch cap: relaxation pass caps any grid edge to <= 1.6x rest length.
 *  - 25 deg per-frame bone rotation clamp + 2-frame vertex low-pass filter.
 *  - Triangle flip (signedArea <= 0) and >2.5x area stretch rejection + clamped UVs.
 *  - Design Wireframe debug mode: red = torso weight, blue = arm weight, plus bone lines.
 */

const GRID_COLS = 24;
const GRID_ROWS = 32;
const SIZE_SCALE = { XS: 0.90, S: 0.95, M: 1.00, L: 1.06, XL: 1.13, XXL: 1.20 };
const MAX_BONE_ROT_STEP = (25 * Math.PI) / 180; // 25 degrees per frame

const SEAM_L = 0.26;
const SEAM_R = 0.74;
const ARMPIT_BLEND = 0.075; // ~15% of torso width

// Bone indices: 0=spine, 1=upperArmL, 2=foreArmL, 3=upperArmR, 4=foreArmR
const REST_BONES = [
  { name: 'spine',     ax: 0.50, ay: 0.08, bx: 0.50, by: 0.92 },
  { name: 'upperArmL', ax: 0.26, ay: 0.16, bx: 0.14, by: 0.44 },
  { name: 'foreArmL',  ax: 0.14, ay: 0.44, bx: 0.08, by: 0.72 },
  { name: 'upperArmR', ax: 0.74, ay: 0.16, bx: 0.86, by: 0.44 },
  { name: 'foreArmR',  ax: 0.86, ay: 0.44, bx: 0.92, by: 0.72 },
];

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 || 1)));
  return t * t * (3 - 2 * t);
}

// Precompute 24x32 template with strict 2-bone LBS weights & rest triangle areas
const SKINNED_TEMPLATE = (() => {
  const vertices = [];
  for (let r = 0; r <= GRID_ROWS; r++) {
    const v = r / GRID_ROWS;
    for (let c = 0; c <= GRID_COLS; c++) {
      const u = c / GRID_COLS;
      let idx0 = 0, w0 = 1.0, idx1 = 0, w1 = 0.0;
      let armWeight = 0.0;

      if (u >= SEAM_L && u <= SEAM_R) {
        // Strict torso region: 100% spine, 0% arm influence
        idx0 = 0;
        w0 = 1.0;
        armWeight = 0.0;
      } else if (u < SEAM_L) {
        // Left arm region
        const distFromSeam = SEAM_L - u;
        const seamArm = smoothstep(0, ARMPIT_BLEND, distFromSeam);
        const elbowT = smoothstep(0.36, 0.52, v);
        if (distFromSeam < ARMPIT_BLEND) {
          // Blend spine (0) <-> upperArmL (1) at armpit seam
          idx0 = 0; w0 = 1 - seamArm;
          idx1 = 1; w1 = seamArm;
          armWeight = seamArm;
        } else {
          // Blend upperArmL (1) <-> foreArmL (2) across elbow
          idx0 = 1; w0 = 1 - elbowT;
          idx1 = 2; w1 = elbowT;
          armWeight = 1.0;
        }
      } else {
        // Right arm region
        const distFromSeam = u - SEAM_R;
        const seamArm = smoothstep(0, ARMPIT_BLEND, distFromSeam);
        const elbowT = smoothstep(0.36, 0.52, v);
        if (distFromSeam < ARMPIT_BLEND) {
          idx0 = 0; w0 = 1 - seamArm;
          idx1 = 3; w1 = seamArm;
          armWeight = seamArm;
        } else {
          idx0 = 3; w0 = 1 - elbowT;
          idx1 = 4; w1 = elbowT;
          armWeight = 1.0;
        }
      }

      const norm = w0 + w1 || 1;
      vertices.push({ u, v, idx0, w0: w0 / norm, idx1, w1: w1 / norm, armWeight });
    }
  }

  const triangles = [];
  const stride = GRID_COLS + 1;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = (r + 1) * stride + c;
      const e = d + 1;
      triangles.push([a, d, b], [b, d, e]);
    }
  }

  return { vertices, triangles, stride };
})();

// Persistent per-fitter smoothing state (prevents jitter & sudden 25+ deg snaps)
const prevBoneAngles = { spine: null, upperArmL: null, foreArmL: null, upperArmR: null, foreArmR: null };
let prevVertices = null;

function clampAngleStep(key, targetAngle) {
  const prev = prevBoneAngles[key];
  if (prev === null || prev === undefined) {
    prevBoneAngles[key] = targetAngle;
    return targetAngle;
  }
  let diff = targetAngle - prev;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const clamped = Math.max(-MAX_BONE_ROT_STEP, Math.min(MAX_BONE_ROT_STEP, diff));
  const next = prev + clamped;
  prevBoneAngles[key] = next;
  return next;
}

function clampSegmentAngle(key, ptA, ptB) {
  const len = Math.hypot(ptB.x - ptA.x, ptB.y - ptA.y);
  if (len < 4) return ptB;
  const rawAngle = Math.atan2(ptB.y - ptA.y, ptB.x - ptA.x);
  const clampedAngle = clampAngleStep(key, rawAngle);
  return {
    x: ptA.x + Math.cos(clampedAngle) * len,
    y: ptA.y + Math.sin(clampedAngle) * len,
  };
}

export function hasFullUpperBodyInFrame(bodyTransform) {
  if (!bodyTransform) return false;
  const lm = bodyTransform.landmarks;
  const ls = (lm && lm[11]) || bodyTransform.leftShoulder;
  const rs = (lm && lm[12]) || bodyTransform.rightShoulder;
  if (!ls || !rs) return false;
  const lsOk = (ls.visibility ?? 1) >= 0.35 && ls.x >= 0.02 && ls.x <= 0.98 && ls.y >= 0.02 && ls.y <= 0.98;
  const rsOk = (rs.visibility ?? 1) >= 0.35 && rs.x >= 0.02 && rs.x <= 0.98 && rs.y >= 0.02 && rs.y <= 0.98;
  return lsOk && rsOk;
}

export function hasUpperBodyAndArms(bodyTransform) {
  if (!hasFullUpperBodyInFrame(bodyTransform)) return false;
  const lm = bodyTransform.landmarks;
  const le = (lm && lm[13]) || bodyTransform.leftElbow;
  const re = (lm && lm[14]) || bodyTransform.rightElbow;
  return Boolean((le && (le.visibility ?? 0) >= 0.30) || (re && (re.visibility ?? 0) >= 0.30));
}

export function getCollarOcclusionMetrics(bodyTransform, canvasW, canvasH, isMirrored = true) {
  if (!bodyTransform) return null;
  const lm = bodyTransform.landmarks;
  const ls = (lm && lm[11]) || bodyTransform.leftShoulder;
  const rs = (lm && lm[12]) || bodyTransform.rightShoulder;
  if (!ls || !rs) return null;

  const toX = (nx) => (isMirrored ? 1 - nx : nx) * canvasW;
  const toY = (ny) => ny * canvasH;

  // Mirror landmark x BEFORE any geometry
  const lsPt = { x: toX(ls.x), y: toY(ls.y) };
  const rsPt = { x: toX(rs.x), y: toY(rs.y) };
  const sL = lsPt.x < rsPt.x ? lsPt : rsPt;
  const sR = lsPt.x < rsPt.x ? rsPt : lsPt;
  const shoulderPx = Math.hypot(sR.x - sL.x, sR.y - sL.y);
  const angle = Math.atan2(sR.y - sL.y, sR.x - sL.x);
  const downX = -Math.sin(angle);
  const downY = Math.cos(angle);
  const midX = (sL.x + sR.x) / 2;
  const midY = (sL.y + sR.y) / 2;

  return {
    neckX: midX - downX * (shoulderPx * 0.14),
    neckY: midY - downY * (shoulderPx * 0.14),
    shoulderPx,
  };
}

function transformPointByBone(u, v, restBone, liveA, liveB, perpScale) {
  const rdx = restBone.bx - restBone.ax;
  const rdy = restBone.by - restBone.ay;
  const rLen = Math.hypot(rdx, rdy) || 1;
  const rux = rdx / rLen;
  const ruy = rdy / rLen;
  const rpx = -ruy;
  const rpy = rux;

  const relX = u - restBone.ax;
  const relY = v - restBone.ay;
  const alongFrac = (relX * rux + relY * ruy) / rLen;
  const perpDist = relX * rpx + relY * rpy;

  const ldx = liveB.x - liveA.x;
  const ldy = liveB.y - liveA.y;
  const lLen = Math.hypot(ldx, ldy) || 1;
  const lux = ldx / lLen;
  const luy = ldy / lLen;
  const lpx = -luy;
  const lpy = lux;

  return {
    x: liveA.x + lux * (alongFrac * lLen) + lpx * (perpDist * perpScale),
    y: liveA.y + luy * (alongFrac * lLen) + lpy * (perpDist * perpScale),
  };
}

function drawTexturedTriangle(ctx, img, sx0, sy0, sx1, sy1, sx2, sy2, dx0, dy0, dx1, dy1, dx2, dy2, restArea) {
  const det = (sx1 - sx0) * (sy2 - sy0) - (sx2 - sx0) * (sy1 - sy0);
  if (Math.abs(det) < 1e-3) return;

  // Signed area check: reject flipped (<= 0) or over-stretched (> 2.5x rest area) triangles
  const signedArea = ((dx1 - dx0) * (dy2 - dy0) - (dx2 - dx0) * (dy1 - dy0)) * 0.5;
  if (signedArea <= 1.0 || (restArea > 0 && signedArea > restArea * 2.5)) return;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dx0, dy0);
  ctx.lineTo(dx1, dy1);
  ctx.lineTo(dx2, dy2);
  ctx.closePath();
  ctx.clip();

  const a = ((dx1 - dx0) * (sy2 - sy0) - (dx2 - dx0) * (sy1 - sy0)) / det;
  const b = ((dy1 - dy0) * (sy2 - sy0) - (dy2 - dy0) * (sy1 - sy0)) / det;
  const c = ((dx2 - dx0) * (sx1 - sx0) - (dx1 - dx0) * (sx2 - sx0)) / det;
  const d = ((dy2 - dy0) * (sx1 - sx0) - (dy1 - dy0) * (sx2 - sx0)) / det;
  const e = dx0 - a * sx0 - c * sy0;
  const f = dy0 - b * sx0 - d * sy0;

  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

function renderGarment(ctx, garmentImg, bodyTransform, canvasW, canvasH, options = {}) {
  const {
    isMirrored = true,
    selectedSize = 'M',
    userScale = 1.0,
    userYOffset = 0,
    debugMode = false,
  } = options;

  if (!garmentImg || !hasFullUpperBodyInFrame(bodyTransform)) return;

  const lm = bodyTransform.landmarks;
  const ls = (lm && lm[11]) || bodyTransform.leftShoulder;
  const rs = (lm && lm[12]) || bodyTransform.rightShoulder;
  const le = (lm && lm[13]) || bodyTransform.leftElbow;
  const re = (lm && lm[14]) || bodyTransform.rightElbow;
  const lw = (lm && lm[15]) || bodyTransform.leftWrist;
  const rw = (lm && lm[16]) || bodyTransform.rightWrist;

  const toX = (nx) => (isMirrored ? 1 - nx : nx) * canvasW;
  const toY = (ny) => ny * canvasH;

  const lsPt = { x: toX(ls.x), y: toY(ls.y) };
  const rsPt = { x: toX(rs.x), y: toY(rs.y) };
  const leftIsLs = lsPt.x < rsPt.x;
  const sL = leftIsLs ? lsPt : rsPt;
  const sR = leftIsLs ? rsPt : lsPt;

  const eLraw = leftIsLs ? le : re;
  const eRraw = leftIsLs ? re : le;
  const wLraw = leftIsLs ? lw : rw;
  const wRraw = leftIsLs ? rw : lw;

  const shoulderPx = Math.hypot(sR.x - sL.x, sR.y - sL.y);
  if (shoulderPx < 24 || shoulderPx > canvasW * 0.92) return;

  // Mirror x BEFORE any geometry
  const shoulderMidX = (sL.x + sR.x) / 2;
  const shoulderMidY = (sL.y + sR.y) / 2 + userYOffset;

  // Torso axis = vector strictly PERPENDICULAR to the mirrored shoulder line (rotated 90 deg)
  const rawAngle = Math.max(-0.45, Math.min(0.45, Math.atan2(sR.y - sL.y, sR.x - sL.x)));
  const angle = clampAngleStep('spine', rawAngle);
  const rightX = Math.cos(angle);
  const rightY = Math.sin(angle);
  const downX = -rightY; // 90 deg clockwise rotation in screen space (points down)
  const downY = rightX;

  // Keep bottom edge strictly parallel to top edge along torso perpendicular axis
  const torsoLen = shoulderPx * 1.30;
  const neckPt = {
    x: shoulderMidX - downX * (shoulderPx * 0.14),
    y: shoulderMidY - downY * (shoulderPx * 0.14),
  };
  const waistPt = {
    x: shoulderMidX + downX * torsoLen,
    y: shoulderMidY + downY * torsoLen,
  };

  const sizeScale = (SIZE_SCALE[selectedSize] || 1.0) * userScale;
  // Garment width = 1.12x shoulder distance (mapped onto torso span 0.48 of UV width)
  const torsoWidthPx = shoulderPx * 1.12 * sizeScale;
  const fullUVWidthPx = torsoWidthPx / (SEAM_R - SEAM_L);

  const sLOut = { x: sL.x - rightX * (shoulderPx * 0.04), y: sL.y - rightY * (shoulderPx * 0.04) };
  const sROut = { x: sR.x + rightX * (shoulderPx * 0.04), y: sR.y + rightY * (shoulderPx * 0.04) };

  let eL = eLraw && (eLraw.visibility ?? 0) >= 0.35
    ? { x: toX(eLraw.x), y: toY(eLraw.y) + userYOffset }
    : { x: sLOut.x - rightX * (shoulderPx * 0.25) + downX * (shoulderPx * 0.58), y: sLOut.y - rightY * (shoulderPx * 0.25) + downY * (shoulderPx * 0.58) };
  eL = clampSegmentAngle('upperArmL', sLOut, eL);

  let eR = eRraw && (eRraw.visibility ?? 0) >= 0.35
    ? { x: toX(eRraw.x), y: toY(eRraw.y) + userYOffset }
    : { x: sROut.x + rightX * (shoulderPx * 0.25) + downX * (shoulderPx * 0.58), y: sROut.y + rightY * (shoulderPx * 0.25) + downY * (shoulderPx * 0.58) };
  eR = clampSegmentAngle('upperArmR', sROut, eR);

  let wL = wLraw && (wLraw.visibility ?? 0) >= 0.35
    ? { x: toX(wLraw.x), y: toY(wLraw.y) + userYOffset }
    : { x: eL.x - rightX * (shoulderPx * 0.10) + downX * (shoulderPx * 0.52), y: eL.y - rightY * (shoulderPx * 0.10) + downY * (shoulderPx * 0.52) };
  wL = clampSegmentAngle('foreArmL', eL, wL);

  let wR = wRraw && (wRraw.visibility ?? 0) >= 0.35
    ? { x: toX(wRraw.x), y: toY(wRraw.y) + userYOffset }
    : { x: eR.x + rightX * (shoulderPx * 0.10) + downX * (shoulderPx * 0.52), y: eR.y + rightY * (shoulderPx * 0.10) + downY * (shoulderPx * 0.52) };
  wR = clampSegmentAngle('foreArmR', eR, wR);

  const liveBones = [
    { a: neckPt, b: waistPt, perp: fullUVWidthPx },         // 0: spine
    { a: sLOut,  b: eL,      perp: fullUVWidthPx * 0.85 },  // 1: upperArmL
    { a: eL,     b: wL,      perp: fullUVWidthPx * 0.78 },  // 2: foreArmL
    { a: sROut,  b: eR,      perp: fullUVWidthPx * 0.85 },  // 3: upperArmR
    { a: eR,     b: wR,      perp: fullUVWidthPx * 0.78 },  // 4: foreArmR
  ];

  const imgW = garmentImg.naturalWidth || garmentImg.width || 500;
  const imgH = garmentImg.naturalHeight || garmentImg.height || 650;
  const torsoH = Math.hypot(waistPt.x - neckPt.x, waistPt.y - neckPt.y);

  // Clamp source UVs inside [1, imgW-2] x [1, imgH-2] (texture wrap clamp)
  const clampSX = (u) => Math.max(1, Math.min(imgW - 2, u * imgW));
  const clampSY = (v) => Math.max(1, Math.min(imgH - 2, v * imgH));

  // 1. LBS deformation
  const deformed = SKINNED_TEMPLATE.vertices.map((vert) => {
    const p0 = transformPointByBone(vert.u, vert.v, REST_BONES[vert.idx0], liveBones[vert.idx0].a, liveBones[vert.idx0].b, liveBones[vert.idx0].perp);
    let x = p0.x * vert.w0;
    let y = p0.y * vert.w0;
    if (vert.w1 > 0.001) {
      const p1 = transformPointByBone(vert.u, vert.v, REST_BONES[vert.idx1], liveBones[vert.idx1].a, liveBones[vert.idx1].b, liveBones[vert.idx1].perp);
      x += p1.x * vert.w1;
      y += p1.y * vert.w1;
    }
    return {
      x,
      y: Math.min(canvasH - 1, y),
      sx: clampSX(vert.u),
      sy: clampSY(vert.v),
      armWeight: vert.armWeight,
    };
  });

  // 2. Cap edge stretch to 1.6x rest length (2 relaxation passes)
  const restStepX = fullUVWidthPx / GRID_COLS;
  const restStepY = torsoH / GRID_ROWS;
  const maxLenX = restStepX * 1.6;
  const maxLenY = restStepY * 1.6;
  const { stride } = SKINNED_TEMPLATE;

  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r <= GRID_ROWS; r++) {
      for (let c = 0; c <= GRID_COLS; c++) {
        const i = r * stride + c;
        if (c < GRID_COLS) {
          const j = i + 1;
          const dx = deformed[j].x - deformed[i].x;
          const dy = deformed[j].y - deformed[i].y;
          const len = Math.hypot(dx, dy);
          if (len > maxLenX && len > 1e-4) {
            const corr = (len - maxLenX) * 0.5 / len;
            deformed[i].x += dx * corr;
            deformed[i].y += dy * corr;
            deformed[j].x -= dx * corr;
            deformed[j].y -= dy * corr;
          }
        }
        if (r < GRID_ROWS) {
          const j = i + stride;
          const dx = deformed[j].x - deformed[i].x;
          const dy = deformed[j].y - deformed[i].y;
          const len = Math.hypot(dx, dy);
          if (len > maxLenY && len > 1e-4) {
            const corr = (len - maxLenY) * 0.5 / len;
            deformed[i].x += dx * corr;
            deformed[i].y += dy * corr;
            deformed[j].x -= dx * corr;
            deformed[j].y -= dy * corr;
          }
        }
      }
    }
  }

  // 3. 1-2 frame low-pass filter on vertex positions
  if (prevVertices && prevVertices.length === deformed.length) {
    const vAlpha = 0.65;
    for (let i = 0; i < deformed.length; i++) {
      deformed[i].x = prevVertices[i].x * (1 - vAlpha) + deformed[i].x * vAlpha;
      deformed[i].y = prevVertices[i].y * (1 - vAlpha) + deformed[i].y * vAlpha;
    }
  }
  prevVertices = deformed.map((v) => ({ x: v.x, y: v.y }));

  // Assert top torso width ~ bottom torso width within 15% (no shear)
  const topTorsoL = deformed[0 * stride + Math.round(SEAM_L * GRID_COLS)];
  const topTorsoR = deformed[0 * stride + Math.round(SEAM_R * GRID_COLS)];
  const botTorsoL = deformed[GRID_ROWS * stride + Math.round(SEAM_L * GRID_COLS)];
  const botTorsoR = deformed[GRID_ROWS * stride + Math.round(SEAM_R * GRID_COLS)];
  const topW = Math.hypot(topTorsoR.x - topTorsoL.x, topTorsoR.y - topTorsoL.y);
  const botW = Math.hypot(botTorsoR.x - botTorsoL.x, botTorsoR.y - botTorsoL.y);
  if (topW > 1) {
    console.assert(
      Math.abs(topW - botW) / topW <= 0.15,
      `[GarmentFitter] Shear detected: topW=${topW.toFixed(1)} vs botW=${botW.toFixed(1)}`
    );
  }

  // 4. Draw triangles (clipped to visible frame, NO per-triangle shadowBlur)
  const restTriArea = 0.5 * restStepX * restStepY;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, canvasW, canvasH);
  ctx.clip();

  for (const [i0, i1, i2] of SKINNED_TEMPLATE.triangles) {
    const v0 = deformed[i0], v1 = deformed[i1], v2 = deformed[i2];
    drawTexturedTriangle(
      ctx,
      garmentImg,
      v0.sx, v0.sy, v1.sx, v1.sy, v2.sx, v2.sy,
      v0.x, v0.y, v1.x, v1.y, v2.x, v2.y,
      restTriArea
    );
  }
  ctx.restore();

  // 5. Debug overlay: weight-coloured wireframe, shoulder line, torso axis arrow, landmarks & texture readout
  if (debugMode) {
    ctx.save();
    ctx.lineWidth = 0.85;
    for (const [i0, i1, i2] of SKINNED_TEMPLATE.triangles) {
      const v0 = deformed[i0], v1 = deformed[i1], v2 = deformed[i2];
      const avgArm = (v0.armWeight + v1.armWeight + v2.armWeight) / 3;
      const rCol = Math.round(255 * (1 - avgArm));
      const bCol = Math.round(255 * avgArm);
      ctx.strokeStyle = `rgba(${rCol}, 60, ${bCol}, 0.50)`;
      ctx.beginPath();
      ctx.moveTo(v0.x, v0.y);
      ctx.lineTo(v1.x, v1.y);
      ctx.lineTo(v2.x, v2.y);
      ctx.closePath();
      ctx.stroke();
    }

    // Shoulder line (bright gold)
    ctx.strokeStyle = '#F6E6BE';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sL.x, sL.y);
    ctx.lineTo(sR.x, sR.y);
    ctx.stroke();

    // Torso axis arrow (perpendicular to shoulder line)
    ctx.strokeStyle = '#00ffcc';
    ctx.fillStyle = '#00ffcc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(neckPt.x, neckPt.y);
    ctx.lineTo(waistPt.x, waistPt.y);
    ctx.stroke();
    const arrowAng = Math.atan2(waistPt.y - neckPt.y, waistPt.x - neckPt.x);
    ctx.beginPath();
    ctx.moveTo(waistPt.x, waistPt.y);
    ctx.lineTo(waistPt.x - 10 * Math.cos(arrowAng - 0.45), waistPt.y - 10 * Math.sin(arrowAng - 0.45));
    ctx.lineTo(waistPt.x - 10 * Math.cos(arrowAng + 0.45), waistPt.y - 10 * Math.sin(arrowAng + 0.45));
    ctx.closePath();
    ctx.fill();

    // Arm bone lines
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let bi = 1; bi < liveBones.length; bi++) {
      ctx.moveTo(liveBones[bi].a.x, liveBones[bi].a.y);
      ctx.lineTo(liveBones[bi].b.x, liveBones[bi].b.y);
    }
    ctx.stroke();

    // Landmarks
    ctx.fillStyle = '#ffdd00';
    [neckPt, waistPt, sL, sR, eL, eR, wL, wR].forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Texture size / alpha readout
    const texInfo = garmentImg._textureInfo;
    const readout = texInfo
      ? `TEX ${texInfo.width}x${texInfo.height} | alpha:${texInfo.hasAlpha ? 'YES' : 'NO'}${texInfo.fallbackUsed ? ' (RAW FALLBACK)' : ''}`
      : `TEX ${imgW}x${imgH}`;
    ctx.fillStyle = 'rgba(10, 9, 8, 0.80)';
    ctx.fillRect(14, 54, 340, 26);
    ctx.fillStyle = '#F6E6BE';
    ctx.font = '600 11px monospace';
    ctx.fillText(readout, 22, 71);
    ctx.restore();
  }
}

export class UpperBodyGarmentFitter {
  fit(ctx, garmentAsset, bodyTransform, canvasWidth, canvasHeight,
      selectedSize = 'M', userScale = 1.0, userYOffset = 0,
      isMirrored = true, useMeshWarping = true,
      assetUrl = null, debugMode = false) {
    renderGarment(ctx, garmentAsset, bodyTransform, canvasWidth, canvasHeight, {
      isMirrored, selectedSize, userScale, userYOffset, assetUrl, debugMode,
    });
  }
}

export class LowerBodyGarmentFitter {
  fit(ctx, garmentAsset, bodyTransform, canvasWidth, canvasHeight,
      selectedSize = 'M', userScale = 1.0, userYOffset = 0,
      isMirrored = true, useMeshWarping = true,
      assetUrl = null, debugMode = false) {
    renderGarment(ctx, garmentAsset, bodyTransform, canvasWidth, canvasHeight, {
      isMirrored, selectedSize, userScale, userYOffset, assetUrl, debugMode,
    });
  }
}

export class FullBodyGarmentFitter {
  fit(ctx, garmentAsset, bodyTransform, canvasWidth, canvasHeight,
      selectedSize = 'M', userScale = 1.0, userYOffset = 0,
      isMirrored = true, useMeshWarping = true,
      assetUrl = null, debugMode = false) {
    renderGarment(ctx, garmentAsset, bodyTransform, canvasWidth, canvasHeight, {
      isMirrored, selectedSize, userScale, userYOffset, assetUrl, debugMode,
    });
  }
}

const upperFitter = new UpperBodyGarmentFitter();
const lowerFitter = new LowerBodyGarmentFitter();
const fullFitter = new FullBodyGarmentFitter();

export function getGarmentFitter(category = 'top') {
  const cat = (category || '').toLowerCase();
  if (cat.includes('bottom') || cat.includes('trouser') || cat.includes('jean') || cat.includes('skirt')) {
    return lowerFitter;
  }
  if (cat.includes('dress') || cat.includes('gown')) {
    return fullFitter;
  }
  return upperFitter;
}
