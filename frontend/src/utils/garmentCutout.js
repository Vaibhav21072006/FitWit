/**
 * FitWit Garment Asset Processor
 * - Sets crossOrigin="anonymous" and handles image.onerror cleanly.
 * - Validates that background-removed canvas is non-empty and not a single flat colour;
 *   if empty or single-colour, falls back to the original garment image and sets a warning.
 * - Attaches _textureInfo = { width, height, hasAlpha, fallbackUsed, warning } for UI & debug HUD.
 */

const cutoutCache = new Map();

export function clearGarmentCache() {
  cutoutCache.clear();
}

export async function getCleanGarmentAsset(imageUrl) {
  if (!imageUrl) return null;
  if (cutoutCache.has(imageUrl)) return cutoutCache.get(imageUrl);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onerror = (err) => {
      console.error('[garmentCutout] Failed to load garment image:', imageUrl, err);
      resolve(null);
    };

    img.onload = () => {
      const rawW = img.naturalWidth || img.width || 0;
      const rawH = img.naturalHeight || img.height || 0;
      if (rawW === 0 || rawH === 0) {
        console.error('[garmentCutout] Loaded image has zero dimensions:', imageUrl);
        return resolve(null);
      }

      try {
        const work = document.createElement('canvas');
        work.width = rawW;
        work.height = rawH;
        const ctx = work.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, rawW, rawH);

        const imgData = ctx.getImageData(0, 0, rawW, rawH);
        const data = imgData.data;

        const cornerIndices = [
          0,
          (rawW - 1) * 4,
          (rawH - 1) * rawW * 4,
          ((rawH - 1) * rawW + (rawW - 1)) * 4,
        ];
        const alreadyTransparent = cornerIndices.every((idx) => data[idx + 3] < 20);

        if (!alreadyTransparent) {
          const samplePoints = [
            [0, 0], [rawW - 1, 0], [0, rawH - 1], [rawW - 1, rawH - 1],
            [Math.floor(rawW / 2), 0], [Math.floor(rawW / 2), rawH - 1],
            [0, Math.floor(rawH / 2)], [rawW - 1, Math.floor(rawH / 2)],
          ];
          let tr = 0, tg = 0, tb = 0;
          for (const [sx, sy] of samplePoints) {
            const idx = (sy * rawW + sx) * 4;
            tr += data[idx];
            tg += data[idx + 1];
            tb += data[idx + 2];
          }
          const n = samplePoints.length;
          const bgR = tr / n, bgG = tg / n, bgB = tb / n;
          const isLightBg = (bgR + bgG + bgB) / 3 > 180;
          const isDarkBg = (bgR + bgG + bgB) / 3 < 60;
          const tol = 38;

          for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2];
            const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
            const bright = (r + g + b) / 3;
            const nearWhite = bright > 240 && Math.max(r, g, b) - Math.min(r, g, b) < 20;
            const nearBlack = bright < 15;

            if (dist < tol || (isLightBg && nearWhite) || (isDarkBg && nearBlack)) {
              data[i + 3] = 0;
            } else if (dist < tol + 20) {
              data[i + 3] = Math.round(((dist - tol) / 20) * 255);
            }
          }
          ctx.putImageData(imgData, 0, 0);
        }

        // Validate non-empty AND non-single-colour garment pixels
        const tightData = ctx.getImageData(0, 0, rawW, rawH).data;
        let minX = rawW, minY = rawH, maxX = 0, maxY = 0;
        let sumR = 0, sumG = 0, sumB = 0, opaqueCount = 0;
        let minLum = 255, maxLum = 0;
        let hasAlpha = false;

        for (let y = 0; y < rawH; y++) {
          for (let x = 0; x < rawW; x++) {
            const idx = (y * rawW + x) * 4;
            const a = tightData[idx + 3];
            if (a < 250) hasAlpha = true;
            if (a > 40) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              const r = tightData[idx], g = tightData[idx + 1], b = tightData[idx + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              if (lum < minLum) minLum = lum;
              if (lum > maxLum) maxLum = lum;
              sumR += r;
              sumG += g;
              sumB += b;
              opaqueCount += 1;
            }
          }
        }

        const isSingleColor = maxLum - minLum < 8;
        if (opaqueCount < 100 || isSingleColor) {
          const reason = opaqueCount < 100
            ? 'Garment cutout was empty after background removal; using original image.'
            : 'Garment cutout appeared single-colour; using original image.';
          console.warn('[garmentCutout]', reason, imageUrl);
          img._avgColor = 'rgb(60, 52, 42)';
          img._textureInfo = {
            width: rawW,
            height: rawH,
            hasAlpha: alreadyTransparent,
            fallbackUsed: true,
            warning: reason,
          };
          cutoutCache.set(imageUrl, img);
          return resolve(img);
        }

        const cropW = Math.max(1, maxX - minX + 1);
        const cropH = Math.max(1, maxY - minY + 1);
        const avgR = Math.round(sumR / opaqueCount);
        const avgG = Math.round(sumG / opaqueCount);
        const avgB = Math.round(sumB / opaqueCount);

        const needsSleeves = cropW / cropH < 0.72;
        const outW = needsSleeves ? Math.round(cropW * 1.48) : cropW;
        const outH = cropH;
        const out = document.createElement('canvas');
        out.width = outW;
        out.height = outH;
        const oCtx = out.getContext('2d');

        if (needsSleeves) {
          const offsetX = Math.round((outW - cropW) / 2);
          oCtx.fillStyle = `rgba(${avgR}, ${avgG}, ${avgB}, 0.96)`;
          oCtx.beginPath();
          oCtx.moveTo(offsetX + cropW * 0.12, outH * 0.08);
          oCtx.lineTo(outW * 0.04, outH * 0.54);
          oCtx.lineTo(outW * 0.14, outH * 0.60);
          oCtx.lineTo(offsetX + cropW * 0.16, outH * 0.34);
          oCtx.closePath();
          oCtx.fill();

          oCtx.beginPath();
          oCtx.moveTo(outW - offsetX - cropW * 0.12, outH * 0.08);
          oCtx.lineTo(outW * 0.96, outH * 0.54);
          oCtx.lineTo(outW * 0.86, outH * 0.60);
          oCtx.lineTo(outW - offsetX - cropW * 0.16, outH * 0.34);
          oCtx.closePath();
          oCtx.fill();

          oCtx.drawImage(work, minX, minY, cropW, cropH, offsetX, 0, cropW, cropH);
        } else {
          oCtx.drawImage(work, minX, minY, cropW, cropH, 0, 0, outW, outH);
        }

        // Subtle inner back-neck fill
        const innerR = Math.max(12, Math.round(avgR * 0.58));
        const innerG = Math.max(12, Math.round(avgG * 0.58));
        const innerB = Math.max(12, Math.round(avgB * 0.58));
        oCtx.save();
        oCtx.filter = 'blur(2px)';
        oCtx.fillStyle = `rgb(${innerR}, ${innerG}, ${innerB})`;
        oCtx.beginPath();
        oCtx.ellipse(outW * 0.50, outH * 0.04, outW * 0.11, outH * 0.045, 0, 0, Math.PI * 2);
        oCtx.fill();
        oCtx.restore();

        out._avgColor = `rgb(${avgR}, ${avgG}, ${avgB})`;
        out._textureInfo = {
          width: outW,
          height: outH,
          hasAlpha,
          fallbackUsed: false,
          warning: null,
        };
        cutoutCache.set(imageUrl, out);
        resolve(out);
      } catch (err) {
        console.warn('[garmentCutout] Canvas processing failed, falling back to raw image:', err);
        img._avgColor = 'rgb(60, 52, 42)';
        img._textureInfo = {
          width: rawW,
          height: rawH,
          hasAlpha: false,
          fallbackUsed: true,
          warning: 'Background removal failed (CORS/canvas); using original garment image.',
        };
        cutoutCache.set(imageUrl, img);
        resolve(img);
      }
    };

    img.src = imageUrl;
  });
}
