import React, { useState, useRef, useEffect } from 'react';
import { RealtimePoseEngine } from '../services/realtimePoseEngine';
import { PersonSegmenter } from '../ml/segmentation/personSegmenter';
import { BodyMeasurementEstimator } from '../ml/measurement/bodyMeasurementEstimator';
import { SizeRecommendationModel } from '../ml/sizing/sizeRecommendationModel';
import {
  getGarmentFitter,
  hasFullUpperBodyInFrame,
  hasUpperBodyAndArms,
  getCollarOcclusionMetrics,
} from '../services/garmentFitters';
import { getCleanGarmentAsset, clearGarmentCache } from '../utils/garmentCutout';
import FitWitDressTryOn from '../tryon3d/FitWitDressTryOn';
import { tryonAPI } from '../services/api';
import {
  Camera, X, ShoppingBag, Award, Zap,
  Eye, EyeOff, SwitchCamera, Ruler, ChevronDown, ChevronUp, Info, CheckCircle2,
  Sparkles, Loader2, Download, AlertCircle
} from 'lucide-react';

// ── Status Configuration ─────────────────────────────────────────────────────
const TRACKING_STATES = {
  INITIALIZING:     { color: '#888', label: 'Initializing ML Pose Engine...' },
  CAMERA_PERMISSION:{ color: '#ffaa00', label: 'Waiting for camera access...' },
  DETECTING_PERSON: { color: '#ffaa00', label: 'Stand in frame' },
  TRACKING:         { color: '#00ff88', label: 'LIVE AR ACTIVE' },
  TRACKING_LOST:    { color: '#ff6655', label: 'Step back into frame' },
  ERROR:            { color: '#ff4444', label: 'Camera or ML model error' },
};

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/**
 * Resolves any catalog product to a guaranteed local transparent PNG asset.
 */
function getGarmentAssetUrl(product) {
  if (!product) return '/garments/silk_trench.png';
  if (product.mask_url && product.mask_url.startsWith('/garments/')) {
    return product.mask_url;
  }
  const name = (product.name || '').toLowerCase();
  const cat  = (product.category || '').toLowerCase();

  if (name.includes('trench') || name.includes('coat')) return '/garments/silk_trench.png';
  if (name.includes('blazer') || cat.includes('blazer')) return '/garments/velvet_blazer.png';
  if (name.includes('knit') || name.includes('cashmere') || name.includes('sweater')) return '/garments/cashmere_knit.png';
  if (name.includes('denim') || name.includes('jacket')) return '/garments/denim_jacket.png';
  if (name.includes('tuxedo') || name.includes('suit')) return '/garments/midnight_tuxedo.png';
  if (name.includes('gown') || name.includes('dress') || cat.includes('dress')) return '/garments/couture_gown.png';

  return product.mask_url || '/garments/silk_trench.png';
}

// ── Component ────────────────────────────────────────────────────────────────
export default function VirtualTryOnStudioModal({
  isOpen, onClose, selectedItem, allItems = [], user, onPurchase
}) {
  // ── State ──
  const [activeProduct, setActiveProduct] = useState(selectedItem || allItems[0]);
  const [selectedSize, setSelectedSize] = useState('M');

  // Tracking
  const [trackingState, setTrackingState] = useState('INITIALIZING');
  const [measuredFps, setMeasuredFps] = useState(0);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [facingMode, setFacingMode] = useState('user');
  const [renderMode, setRenderMode] = useState('2d'); // '2d' | '3d'
  const [garmentWarning, setGarmentWarning] = useState('');

  // Fit fine-tuning controls
  const [clothScale, setClothScale] = useState(1.0);
  const [clothYOffset, setClothYOffset] = useState(0);
  const [useMeshWarping, setUseMeshWarping] = useState(true);

  // Realistic AI Try-On Synthesis State
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesisResult, setSynthesisResult] = useState(null);
  const [synthesisError, setSynthesisError] = useState(null);

  // Body measurements
  const [bodyMeasurements, setBodyMeasurements] = useState(null);
  const [showMeasurements, setShowMeasurements] = useState(false);

  // Calibration
  const [showCalibration, setShowCalibration] = useState(false);
  const [heightInput, setHeightInput] = useState('');
  const [calibrationMsg, setCalibrationMsg] = useState('');
  const [isCalibrated, setIsCalibrated] = useState(false);

  // Real-time size recommendation
  const [sizeRec, setSizeRec] = useState(null);
  const [showSizeBreakdown, setShowSizeBreakdown] = useState(false);

  // ── Refs for 60 FPS animation loop (prevents stale React closures) ──
  const videoRef            = useRef(null);
  const canvasRef           = useRef(null);
  const streamRef           = useRef(null);
  const animFrameRef        = useRef(null);
  const poseEngineRef       = useRef(null);
  const segmenterRef        = useRef(null);
  const maskCanvasRef       = useRef(null);
  const fgCanvasRef         = useRef(null);
  const measurerRef         = useRef(new BodyMeasurementEstimator());
  const sizeModelRef        = useRef(new SizeRecommendationModel({ hysteresisThreshold: 8 }));
  const garmentAssetRef     = useRef(null);
  const activeGarmentUrlRef = useRef(null);  // resolved path e.g. '/garments/midnight_tuxedo.png'
  const latestTransformRef  = useRef(null);
  const measurementTimerRef = useRef(null);

  const clothScaleRef    = useRef(clothScale);
  const clothYOffsetRef  = useRef(clothYOffset);
  const selectedSizeRef  = useRef(selectedSize);
  const facingModeRef    = useRef(facingMode);
  const activeProductRef = useRef(activeProduct);
  const showSkeletonRef  = useRef(showSkeleton);
  const useMeshWarpingRef = useRef(useMeshWarping);

  // Keep refs synchronized on each render
  clothScaleRef.current    = clothScale;
  clothYOffsetRef.current  = clothYOffset;
  selectedSizeRef.current  = selectedSize;
  facingModeRef.current    = facingMode;
  activeProductRef.current = activeProduct;
  showSkeletonRef.current  = showSkeleton;
  useMeshWarpingRef.current = useMeshWarping;

  // ── Sync active product ──
  useEffect(() => {
    if (selectedItem) setActiveProduct(selectedItem);
    else if (allItems.length > 0 && !activeProduct) setActiveProduct(allItems[0]);
  }, [selectedItem, allItems]);

  // ── Load clean transparent garment asset whenever product changes ──
  useEffect(() => {
    clearGarmentCache();
    setGarmentWarning('');
    const assetUrl = getGarmentAssetUrl(activeProduct);
    activeGarmentUrlRef.current = assetUrl;
    getCleanGarmentAsset(assetUrl).then((asset) => {
      if (!asset) {
        setGarmentWarning(`Failed to load garment texture: ${assetUrl}`);
        garmentAssetRef.current = null;
        return;
      }
      garmentAssetRef.current = asset;
      if (asset._textureInfo?.warning) {
        setGarmentWarning(asset._textureInfo.warning);
      }
    }).catch((err) => {
      console.error('[VirtualTryOn] Garment asset load error:', err);
      setGarmentWarning('Garment texture failed to load.');
    });

    sizeModelRef.current.resetHysteresis();
    setSizeRec(null);
  }, [activeProduct?.id, activeProduct?.name]);

  // ── Camera lifecycle ──
  useEffect(() => {
    if (isOpen) {
      startLiveCamera();
    } else {
      stopLiveCamera();
    }
    return () => stopLiveCamera();
  }, [isOpen, facingMode]);

  // ── Real-time size recommendation engine ──
  useEffect(() => {
    if (!bodyMeasurements || !activeProduct) return;
    const rec = sizeModelRef.current.recommend(
      measurerRef.current.toSizeRecommendationInput(bodyMeasurements),
      activeProduct.category || 'top',
      activeProduct.size_measurements || null,
      'regular',
      activeProduct.fabric_stretchability || 'medium',
      bodyMeasurements.overallConfidence
    );
    setSizeRec(rec);
    if (rec?.recommendedSize && rec.confidence >= 70) {
      setSelectedSize(rec.recommendedSize);
    }
  }, [bodyMeasurements, activeProduct?.id]);

  // ── Camera & ML AR Loop ──
  function stopLiveCamera() {
    if (animFrameRef.current) { cancelAnimationFrame(animFrameRef.current); animFrameRef.current = null; }
    if (poseEngineRef.current) { poseEngineRef.current.destroy(); poseEngineRef.current = null; }
    if (segmenterRef.current) { segmenterRef.current.destroy(); segmenterRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    if (measurementTimerRef.current) { clearInterval(measurementTimerRef.current); measurementTimerRef.current = null; }
    maskCanvasRef.current = null;
    latestTransformRef.current = null;
  }

  async function startLiveCamera() {
    stopLiveCamera();
    setTrackingState('CAMERA_PERMISSION');
    setBodyMeasurements(null);
    setIsCalibrated(false);
    measurerRef.current.clearCalibration();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280, min: 640 }, height: { ideal: 720, min: 480 }, facingMode },
        audio: false
      });

      streamRef.current = stream;
      if (!videoRef.current) return;
      videoRef.current.srcObject = stream;

      videoRef.current.onloadedmetadata = async () => {
        await videoRef.current.play().catch(() => {});

        // Start render loop immediately
        startRenderLoop();

        // Initialize MediaPipe Pose Model
        const engine = new RealtimePoseEngine(
          (bodyTransform, fps) => {
            latestTransformRef.current = bodyTransform;
            setMeasuredFps(fps);
          },
          (state) => {
            setTrackingState(state);
          }
        );
        poseEngineRef.current = engine;
        engine.initialize().catch(console.warn);

        // Initialize MediaPipe Selfie Segmentation for clothing suppression & head-above-collar compositing
        const segmenter = new PersonSegmenter({ modelSelection: 1 });
        segmenter.onMask((maskCanvas) => {
          maskCanvasRef.current = maskCanvas;
        });
        segmenterRef.current = segmenter;
        segmenter.initialize().catch(console.warn);

        // Periodically update body measurements from pose landmarks
        measurementTimerRef.current = setInterval(() => {
          const bt = latestTransformRef.current;
          if (!bt || !bt.landmarks) return;
          const canvas = canvasRef.current;
          if (!canvas) return;
          const m = measurerRef.current.estimate(bt.landmarks, canvas.width, canvas.height);
          if (m) setBodyMeasurements(m);
        }, 1500);
      };
    } catch (err) {
      console.error('[VirtualTryOn] Camera access error:', err);
      setTrackingState('ERROR');
    }
  }

  function startRenderLoop() {
    let lastInferenceTime = 0;

    const render = (timestamp) => {
      if (!videoRef.current || !canvasRef.current || videoRef.current.readyState < 2) {
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      const video  = videoRef.current;
      const canvas = canvasRef.current;
      const ctx    = canvas.getContext('2d');

      const vw = video.videoWidth  || 640;
      const vh = video.videoHeight || 480;

      if (canvas.width !== vw || canvas.height !== vh) {
        canvas.width  = vw;
        canvas.height = vh;
      }

      ctx.clearRect(0, 0, vw, vh);

      // ── 1. Draw MIRRORED camera feed (Selfie Mirror) ──
      ctx.save();
      ctx.translate(vw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, vw, vh);
      ctx.restore();

      // ── 2. Run MediaPipe Pose + Person Segmentation inference ──
      const poseEngine = poseEngineRef.current;
      const segmenter = segmenterRef.current;
      if (timestamp - lastInferenceTime >= 24) {
        lastInferenceTime = timestamp;
        if (poseEngine?.isInitialized) poseEngine.sendFrame(video);
        if (segmenter?.isReady) segmenter.segment(video);
      }

      const bodyTransform = latestTransformRef.current;
      const isMirrored    = facingModeRef.current === 'user';
      const fullBodyReady = hasFullUpperBodyInFrame(bodyTransform);
      const armsVisible   = hasUpperBodyAndArms(bodyTransform);

      // ── 3. Render garment LIVE onto user's body (upper-body mode, hips optional) ──
      if (garmentAssetRef.current && fullBodyReady) {
        const lm = bodyTransform.landmarks;
        const ls = (lm && lm[11]) || bodyTransform.leftShoulder;
        const rs = (lm && lm[12]) || bodyTransform.rightShoulder;
        const waist = bodyTransform.estimatedWaist || bodyTransform.hipCenter;
        const toX = (nx) => (isMirrored ? 1 - nx : nx) * vw;
        const toY = (ny) => ny * vh;

        // 3a. Suppress uncovered original clothing using MediaPipe segmentation mask (no circles!)
        const maskCanvasPre = maskCanvasRef.current;
        if (ls && rs && maskCanvasPre) {
          const lsY = toY(ls.y), rsY = toY(rs.y);
          const lsX = toX(ls.x), rsX = toX(rs.x);
          const sW = Math.hypot(rsX - lsX, rsY - lsY);
          const collarClipY = Math.min(lsY, rsY) - sW * 0.04;
          const tintColor = garmentAssetRef.current?._avgColor || 'rgb(40, 34, 28)';

          if (!fgCanvasRef.current) fgCanvasRef.current = document.createElement('canvas');
          const segWork = fgCanvasRef.current;
          if (segWork.width !== vw || segWork.height !== vh) {
            segWork.width = vw;
            segWork.height = vh;
          }
          const segCtx = segWork.getContext('2d');
          segCtx.clearRect(0, 0, vw, vh);
          segCtx.save();
          segCtx.filter = 'blur(2px)';
          if (isMirrored) {
            segCtx.translate(vw, 0);
            segCtx.scale(-1, 1);
          }
          segCtx.drawImage(maskCanvasPre, 0, 0, vw, vh);
          segCtx.restore();

          segCtx.save();
          segCtx.globalCompositeOperation = 'source-in';
          segCtx.fillStyle = tintColor;
          segCtx.fillRect(0, collarClipY, vw, vh - collarClipY);
          segCtx.restore();

          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.drawImage(segWork, 0, 0, vw, vh);
          ctx.restore();
        }

        // 3b. Draw single 24x32 skinned garment mesh (with optional Debug wireframe/bones)
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        const category = activeProductRef.current?.category || 'top';
        const fitter = getGarmentFitter(category);
        const assetUrl = activeGarmentUrlRef.current;
        fitter.fit(
          ctx,
          garmentAssetRef.current,
          bodyTransform,
          vw,
          vh,
          selectedSizeRef.current,
          clothScaleRef.current,
          clothYOffsetRef.current,
          isMirrored,
          useMeshWarpingRef.current,
          assetUrl,
          showSkeletonRef.current
        );
        ctx.restore();

        // 3c. Occlusion: render head, neck, and hands/fingers (praying-hands pose) ABOVE garment (2px feather)
        const maskCanvas = maskCanvasRef.current;
        const collar = getCollarOcclusionMetrics(bodyTransform, vw, vh, isMirrored);
        if (maskCanvas && collar) {
          if (!fgCanvasRef.current) fgCanvasRef.current = document.createElement('canvas');
          const fgCanvas = fgCanvasRef.current;
          if (fgCanvas.width !== vw || fgCanvas.height !== vh) {
            fgCanvas.width = vw;
            fgCanvas.height = vh;
          }
          const fgCtx = fgCanvas.getContext('2d');
          fgCtx.clearRect(0, 0, vw, vh);

          // Draw mirrored video
          fgCtx.save();
          fgCtx.translate(vw, 0);
          fgCtx.scale(-1, 1);
          fgCtx.drawImage(video, 0, 0, vw, vh);
          fgCtx.restore();

          // Apply 3px-feathered person segmentation mask
          fgCtx.save();
          fgCtx.globalCompositeOperation = 'destination-in';
          fgCtx.filter = 'blur(3px)';
          if (isMirrored) {
            fgCtx.translate(vw, 0);
            fgCtx.scale(-1, 1);
          }
          fgCtx.drawImage(maskCanvas, 0, 0, vw, vh);
          fgCtx.restore();

          // Build occlusion clip: ellipse from ear/chin down to collarbone + hands/fingers near chest
          ctx.save();
          ctx.beginPath();
          const earL = lm?.[7];
          const earR = lm?.[8];
          const nose = lm?.[0];
          const collarboneY = ((toY(ls.y) + toY(rs.y)) / 2) + collar.shoulderPx * 0.02;
          const headCenterX = nose ? toX(nose.x) : collar.neckX;
          const earSpan = earL && earR ? Math.abs(toX(earR.x) - toX(earL.x)) : collar.shoulderPx * 0.45;
          const headTopY = Math.max(0, (nose ? toY(nose.y) : collar.neckY) - earSpan * 0.95);
          const headRx = Math.max(earSpan * 0.85, collar.shoulderPx * 0.36);
          const headRy = Math.max(30, (collarboneY - headTopY) * 0.56);
          ctx.ellipse(headCenterX, headTopY + headRy, headRx, headRy, 0, 0, Math.PI * 2);

          // Hands & fingers (landmarks 15..22) — keeps praying hands in front of chest visible!
          const handLen = Math.max(36, collar.shoulderPx * 0.34);
          const chestX = collar.neckX;
          const chestY = collar.neckY + collar.shoulderPx * 0.45;
          const handIndices = [15, 16, 17, 18, 19, 20, 21, 22];
          handIndices.forEach((idx) => {
            const pt = lm?.[idx];
            if (pt && (pt.visibility ?? 0) >= 0.35) {
              const hx = toX(pt.x);
              const hy = toY(pt.y);
              const distChest = Math.hypot(hx - chestX, hy - chestY);
              if (distChest <= handLen * 3.0) {
                const r = handLen * 0.65;
                ctx.moveTo(hx + r, hy);
                ctx.arc(hx, hy, r, 0, Math.PI * 2);
              }
            }
          });

          ctx.clip();
          ctx.drawImage(fgCanvas, 0, 0, vw, vh);
          ctx.restore();
        }
      }

      // ── 4. Non-blocking seated hint when shoulders or elbows are not visible ──
      if (!armsVisible) {
        ctx.save();
        const msg = 'Sit back a little so your shoulders and arms are visible';
        ctx.font = '500 13px var(--fm), sans-serif';
        const tw = ctx.measureText(msg).width;
        const bx = (vw - tw - 36) / 2;
        const by = vh - 56;
        ctx.fillStyle = 'rgba(20, 18, 12, 0.85)';
        ctx.strokeStyle = 'rgba(205, 170, 107, 0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 36, 36, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F5ECD9';
        ctx.textAlign = 'center';
        ctx.fillText(msg, vw / 2, by + 23);
        ctx.restore();
      }

      // ── 4. Skeleton overlay (standalone, only when no garment loaded) ──
      if (showSkeletonRef.current && bodyTransform?.landmarks && !garmentAssetRef.current) {
        drawDebugSkeleton(ctx, bodyTransform.landmarks, vw, vh);
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);
  }

  function drawDebugSkeleton(ctx, landmarks, w, h) {
    ctx.save();
    ctx.strokeStyle = '#00ffcc';
    ctx.fillStyle   = '#ff0055';
    ctx.lineWidth   = 2;

    const connections = [
      [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
      [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28]
    ];

    connections.forEach(([i, j]) => {
      const p1 = landmarks[i], p2 = landmarks[j];
      if (p1 && p2 && p1.visibility > 0.3 && p2.visibility > 0.3) {
        ctx.beginPath();
        ctx.moveTo((1 - p1.x) * w, p1.y * h);
        ctx.lineTo((1 - p2.x) * w, p2.y * h);
        ctx.stroke();
      }
    });

    landmarks.forEach((lm, i) => {
      if (lm && lm.visibility > 0.3) {
        ctx.beginPath();
        ctx.arc((1 - lm.x) * w, lm.y * h, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // ── Garment Anchor Visualization ──
    const ls = landmarks[11], rs = landmarks[12];
    const lh = landmarks[23], rh = landmarks[24];
    const nose = landmarks[0];

    if (ls && rs && ls.visibility > 0.3 && rs.visibility > 0.3) {
      // Convert mirrored coords to screen
      const lsx = (1 - ls.x) * w, lsy = ls.y * h;
      const rsx = (1 - rs.x) * w, rsy = rs.y * h;
      const midX = (lsx + rsx) / 2, midY = (lsy + rsy) / 2;
      const swPx = Math.hypot(rsx - lsx, rsy - lsy);

      // Collar marker (yellow star)
      const nosePx = nose && nose.visibility > 0.3 ? { x: (1 - nose.x) * w, y: nose.y * h } : null;
      const collarX = nosePx ? nosePx.x : midX;
      const collarY = nosePx ? nosePx.y + (midY - nosePx.y) * 0.80 : midY - swPx * 0.10;

      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(collarX, collarY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffff00';
      ctx.font = '10px monospace';
      ctx.fillText('COLLAR', collarX + 9, collarY + 4);

      // Shoulder markers (cyan)
      [[lsx, lsy, 'L-SH'], [rsx, rsy, 'R-SH']].forEach(([x, y, label]) => {
        ctx.fillStyle = '#00eeff';
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(label, x + 8, y + 4);
      });

      // Hip markers (magenta) if visible
      if (lh && rh && lh.visibility > 0.3 && rh.visibility > 0.3) {
        const lhx = (1 - lh.x) * w, lhy = lh.y * h;
        const rhx = (1 - rh.x) * w, rhy = rh.y * h;
        [[lhx, lhy, 'L-HIP'], [rhx, rhy, 'R-HIP']].forEach(([x, y, label]) => {
          ctx.fillStyle = '#ff44ff';
          ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ff44ff';
          ctx.fillText(label, x + 8, y + 4);
        });
        // Garment bounding box estimate (white dashed)
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(midX - swPx * 1.1, collarY, swPx * 2.2, (lhy + rhy) / 2 - collarY + swPx * 0.2);
        ctx.setLineDash([]);
      }

      // Shoulder confidence text
      ctx.fillStyle = 'rgba(255,200,0,0.9)';
      ctx.font = '11px monospace';
      ctx.fillText(`SW:${Math.round(swPx)}px  LS:${(ls.visibility * 100).toFixed(0)}% RS:${(rs.visibility * 100).toFixed(0)}%`, 8, 18);
    }

    ctx.restore();
  }

  // ── Height Calibration ──
  function handleCalibrate() {
    const heightCm = parseFloat(heightInput);
    if (!heightCm || heightCm < 100 || heightCm > 230) {
      setCalibrationMsg('Please enter a height between 100 and 230 cm.');
      return;
    }
    const bt = latestTransformRef.current;
    if (!bt?.landmarks) {
      setCalibrationMsg('Stand in frame so we can see your shoulders and ankles.');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;

    const result = measurerRef.current.calibrate(bt.landmarks, heightCm, canvas.width, canvas.height);
    if (result.success) {
      setIsCalibrated(true);
      setCalibrationMsg(`✓ Calibrated (${result.method}) — ${result.message}`);
      setShowCalibration(false);
      const m = measurerRef.current.estimate(bt.landmarks, canvas.width, canvas.height);
      if (m) setBodyMeasurements(m);
    } else {
      setCalibrationMsg('✗ ' + result.message);
    }
  }

  // ── Realistic AI Synthesis Generator ──
  async function handleGenerateRealisticTryOn() {
    if (!videoRef.current || videoRef.current.readyState < 2) {
      setSynthesisError('Please turn on the camera to capture your photo.');
      return;
    }

    setIsSynthesizing(true);
    setSynthesisError(null);
    setSynthesisResult(null);

    try {
      // Capture the current camera frame without the AR garment overlay
      const snapCanvas = document.createElement('canvas');
      const vw = videoRef.current.videoWidth || 640;
      const vh = videoRef.current.videoHeight || 480;
      snapCanvas.width = vw;
      snapCanvas.height = vh;
      const sCtx = snapCanvas.getContext('2d');

      // Draw mirrored video matching user perception
      if (facingModeRef.current === 'user') {
        sCtx.translate(vw, 0);
        sCtx.scale(-1, 1);
      }
      sCtx.drawImage(videoRef.current, 0, 0, vw, vh);

      const capturedBase64 = snapCanvas.toDataURL('image/jpeg', 0.92);

      // Extract raw landmarks if available
      const rawLandmarks = latestTransformRef.current?.landmarks?.map(lm => ({
        x: facingModeRef.current === 'user' ? (1 - lm.x) : lm.x,
        y: lm.y,
        z: lm.z,
        visibility: lm.visibility
      })) || null;

      const payload = {
        person_image: capturedBase64,
        item_id: activeProductRef.current?.id || null,
        garment_url: getGarmentAssetUrl(activeProductRef.current),
        category: activeProductRef.current?.category || 'top',
        landmarks: rawLandmarks
      };

      const response = await tryonAPI.generate(payload);
      if (response.data && response.data.media_url) {
        setSynthesisResult(response.data);
      } else {
        throw new Error(response.data?.detail || 'Inference did not return a media URL.');
      }
    } catch (err) {
      console.error('[VirtualTryOn] AI Synthesis failed:', err);
      const detail = err.response?.data?.detail || err.message || 'AI synthesis service unavailable.';
      setSynthesisError(detail);
    } finally {
      setIsSynthesizing(false);
    }
  }

  const stateInfo = TRACKING_STATES[trackingState] || TRACKING_STATES.INITIALIZING;

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 3000,
      background: 'rgba(4, 2, 8, 0.98)', backdropFilter: 'blur(28px)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden'
    }}>

      {/* ── TOP NAV BAR ── */}
      <header style={{
        height: '64px', padding: '0 24px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', borderBottom: '1px solid var(--glass-border)',
        background: 'rgba(12, 6, 22, 0.92)', backdropFilter: 'blur(20px)', zIndex: 20, flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button onClick={() => { stopLiveCamera(); onClose(); }}
            className="btn btn-outline" style={{ padding: '7px 14px', fontSize: '11px' }}>
            ← Exit Studio
          </button>

          {/* Live Status indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              width: '9px', height: '9px', borderRadius: '50%',
              background: stateInfo.color,
              boxShadow: trackingState === 'TRACKING' ? `0 0 10px ${stateInfo.color}` : 'none'
            }} />
            <span style={{ fontFamily: 'var(--fd)', fontSize: '1.35rem', color: 'var(--t1)', letterSpacing: '2px' }}>
              FITWIT LIVE AR TRY-ON
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* 2D AR vs 3D Rigged Switcher */}
          <div style={{ display: 'flex', background: '#1C1812', border: '1px solid #3A3126', borderRadius: '6px', padding: '2px' }}>
            {['2d', '3d'].map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  if (mode === renderMode) return;
                  if (mode === '3d') {
                    stopLiveCamera();
                  } else {
                    setTimeout(() => startLiveCamera(), 150);
                  }
                  setRenderMode(mode);
                }}
                style={{
                  padding: '5px 12px',
                  borderRadius: '4px',
                  fontFamily: 'var(--fm)',
                  fontSize: '10px',
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  background: renderMode === mode ? '#B49C84' : 'transparent',
                  color: renderMode === mode ? '#0A0908' : '#F3EEE4',
                }}
              >
                {mode === '2d' ? '2D AR' : '3D Rigged'}
              </button>
            ))}
          </div>

          {/* Measured FPS */}
          <div style={{
            background: 'rgba(0,255,136,0.10)', border: '1px solid #00ff88',
            borderRadius: '14px', padding: '4px 12px', fontSize: '10px',
            fontFamily: 'var(--fm)', color: '#00ff88', display: 'flex', alignItems: 'center', gap: '5px'
          }}>
            <Zap size={12} />
            {measuredFps > 0 ? `${measuredFps} FPS (LIVE)` : 'CAMERA LIVE'}
          </div>

          {/* Tracking state */}
          <div style={{
            padding: '4px 12px', borderRadius: '14px', fontSize: '10px',
            fontFamily: 'var(--fm)', color: stateInfo.color,
            border: `1px solid ${stateInfo.color}22`,
            background: `${stateInfo.color}0f`
          }}>
            {stateInfo.label}
          </div>

          <button onClick={() => { stopLiveCamera(); onClose(); }}
            style={{ color: 'var(--t2)', padding: '4px', cursor: 'pointer', background: 'none', border: 'none' }}>
            <X size={20} />
          </button>
        </div>
      </header>

      {/* ── MAIN SPLIT LAYOUT ── */}
      <div style={{
        flex: 1, display: 'grid', gridTemplateColumns: '1fr 370px',
        overflow: 'hidden', minHeight: 0
      }}>

        {/* ── LEFT: Live Mirror Viewport ── */}
        <div style={{
          position: 'relative', width: '100%', height: '100%',
          background: '#0A0908', display: 'flex', alignItems: 'center', justifyContent: 'center',
          overflow: 'hidden'
        }}>
          {renderMode === '3d' ? (
            <FitWitDressTryOn />
          ) : (
            <>
          {/* HUD controls (Pose Mesh & Camera Flip) */}
          <div style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 15, display: 'flex', gap: '8px' }}>
            <button onClick={() => setShowSkeleton(s => !s)}
              className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '10px', gap: '5px' }}>
              {showSkeleton ? <EyeOff size={12} /> : <Eye size={12} />}
              {showSkeleton ? 'Hide Wireframe' : 'Design Wireframe'}
            </button>
            <button onClick={() => setFacingMode(m => m === 'user' ? 'environment' : 'user')}
              className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '10px', gap: '5px' }}>
              <SwitchCamera size={12} /> Flip Camera
            </button>
          </div>

          {garmentWarning && (
            <div style={{
              position: 'absolute', top: '16px', left: '16px', zIndex: 20,
              maxWidth: '340px', padding: '8px 12px',
              background: 'rgba(180, 72, 62, 0.85)', border: '1px solid #F6E6BE',
              borderRadius: '6px', color: '#F5ECD9', fontSize: '11px',
            }}>
              ⚠ {garmentWarning}
            </div>
          )}

          {/* Live Camera Canvas */}
          <video ref={videoRef} playsInline muted style={{ display: 'none' }} />
          <canvas ref={canvasRef} style={{
            maxWidth: '100%', maxHeight: '100%', objectFit: 'contain',
            boxShadow: '0 0 50px rgba(180, 156, 132,0.25)'
          }} />

          {trackingState === 'CAMERA_PERMISSION' && (
            <div style={{ position: 'absolute', textAlign: 'center', color: 'var(--t2)', zIndex: 10 }}>
              <Camera size={44} color="var(--gold)" style={{ marginBottom: '12px' }} />
              <p style={{ fontSize: '14px', fontFamily: 'var(--fm)' }}>Allow camera access to begin live virtual try-on.</p>
            </div>
          )}

          {/* Status Badges at bottom of screen */}
          <div style={{
            position: 'absolute', bottom: '16px', left: '16px', right: '16px',
            display: 'flex', gap: '8px', justifyContent: 'flex-start', flexWrap: 'wrap'
          }}>
            <MLBadge label="MediaPipe Pose (33 Landmarks)" active={trackingState === 'TRACKING'} />
            <MLBadge label={isCalibrated ? 'Height Calibrated' : 'Proportional Anthropometrics'} active={isCalibrated} warn={!isCalibrated} />
            {measuredFps > 0 && <MLBadge label={`${measuredFps} FPS measured`} active />}
          </div>
            </>
          )}
        </div>

        {/* ── RIGHT SIDEBAR ── */}
        <div style={{
          background: 'rgba(10, 5, 20, 0.98)', borderLeft: '1px solid var(--glass-border)',
          display: 'flex', flexDirection: 'column', padding: '20px', overflowY: 'auto', gap: '16px'
        }}>

          {/* Selected Garment Card */}
          <div className="card-glass" style={{ padding: '16px', borderRadius: 'var(--r-lg)' }}>
            <div style={{ fontSize: '9px', fontFamily: 'var(--fm)', color: 'var(--gold)', letterSpacing: '1.5px', textTransform: 'uppercase' }}>
              {activeProduct?.category} · {activeProduct?.fabric || 'Luxury Fabric'}
            </div>
            <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.6rem', color: 'var(--t1)', margin: '4px 0 6px' }}>
              {activeProduct?.name}
            </h3>
            <div style={{ fontFamily: 'var(--fm)', fontSize: '1.35rem', color: 'var(--gold)', fontWeight: 700 }}>
              ${activeProduct?.price}
            </div>
          </div>

          {/* Real-Time ML Size Recommendation */}
          {sizeRec?.recommendedSize ? (
            <div style={{ background: 'rgba(201,168,76,0.10)', border: '1px solid var(--gold)', borderRadius: '12px', padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <Award size={18} color="var(--gold)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--gold)' }}>
                    LIVE ML SIZE RECOMMENDATION
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                    <span style={{ fontSize: '1.6rem', fontFamily: 'var(--fd)', color: 'var(--t1)' }}>
                      Size {sizeRec.recommendedSize}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--t2)' }}>
                      {sizeRec.confidence}% match confidence
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '10px', color: 'var(--t2)', lineHeight: 1.5, marginBottom: '6px' }}>
                {sizeRec.fitNote}
              </div>

              {/* Breakdown Toggle */}
              <button
                onClick={() => setShowSizeBreakdown(v => !v)}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: 'var(--gold)', marginTop: '8px', cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}
              >
                {showSizeBreakdown ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                {showSizeBreakdown ? 'Hide' : 'Show'} body-garment ease breakdown
              </button>

              {showSizeBreakdown && sizeRec.allSizes && (
                <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {sizeRec.allSizes.find(s => s.isRecommended)?.deltas?.map(d => (
                    <div key={d.area} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      fontSize: '9px', fontFamily: 'var(--fm)', color: 'var(--t2)',
                      padding: '4px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px'
                    }}>
                      <span style={{ color: 'var(--t1)' }}>{d.area}</span>
                      <span>Body: {d.bodyCm}cm · Garment: {d.garmentCm}cm</span>
                      <span style={{
                        color: d.status === 'ideal' ? '#00ff88' : d.status === 'snug' ? '#ffaa00' : '#ff6655',
                        fontWeight: 600
                      }}>{d.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{
              background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)',
              borderRadius: '12px', padding: '12px 14px', fontSize: '11px', color: 'var(--t2)',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}>
              <Info size={16} color="var(--gold)" />
              Stand in camera frame to compute size recommendation from your body proportions.
            </div>
          )}

          {/* Size Selector */}
          <div>
            <label style={{ display: 'block', fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--t2)', marginBottom: '7px' }}>
              SELECT SIZE (LIVE ATTACHED)
            </label>
            <div style={{ display: 'flex', gap: '6px' }}>
              {SIZES.map(sz => {
                const isRec = sizeRec?.recommendedSize === sz;
                return (
                  <button key={sz} onClick={() => setSelectedSize(sz)} style={{
                    flex: 1, padding: '8px 0', borderRadius: '8px', fontSize: '11px',
                    fontFamily: 'var(--fm)', cursor: 'pointer',
                    background: selectedSize === sz
                      ? 'linear-gradient(135deg, var(--gold), var(--gold-light))'
                      : 'var(--bg-card)',
                    color: selectedSize === sz ? '#000' : isRec ? 'var(--gold)' : 'var(--t2)',
                    fontWeight: selectedSize === sz ? 700 : isRec ? 600 : 400,
                    border: selectedSize === sz
                      ? '1px solid var(--gold)'
                      : isRec ? '1px solid rgba(201,168,76,0.5)' : '1px solid var(--glass-border)',
                    position: 'relative'
                  }}>
                    {sz}
                    {isRec && <span style={{ position: 'absolute', top: '-4px', right: '-2px', width: '7px', height: '7px', borderRadius: '50%', background: 'var(--gold)' }} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body Measurements Panel */}
          <div style={{ border: '1px solid var(--glass-border)', borderRadius: '12px', overflow: 'hidden' }}>
            <button
              onClick={() => setShowMeasurements(v => !v)}
              style={{
                width: '100%', padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: 'var(--bg-card)', border: 'none', cursor: 'pointer', color: 'var(--t1)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '10px', fontFamily: 'var(--fm)' }}>
                <Ruler size={13} color="var(--gold)" />
                <span>LIVE BODY MEASUREMENTS</span>
                <span style={{ fontSize: '9px', color: '#aa88ff', marginLeft: '2px' }}>
                  {bodyMeasurements ? (isCalibrated ? '(CALIBRATED)' : '(ESTIMATED)') : ''}
                </span>
              </div>
              {showMeasurements ? <ChevronUp size={13} color="var(--t2)" /> : <ChevronDown size={13} color="var(--t2)" />}
            </button>

            {showMeasurements && (
              <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {bodyMeasurements ? (
                  <>
                    <MeasurementRow label="Shoulder Width" value={bodyMeasurements.shoulderWidthCm} conf={bodyMeasurements.shoulderWidthConfidence} unit="cm" />
                    <MeasurementRow label="Chest (Est.)" value={bodyMeasurements.chestCm} conf={bodyMeasurements.chestConfidence} unit="cm" note={bodyMeasurements.chestNote} />
                    <MeasurementRow label="Waist (Est.)" value={bodyMeasurements.waistCm} conf={bodyMeasurements.waistConfidence} unit="cm" note={bodyMeasurements.waistNote} />
                    <MeasurementRow label="Torso Length" value={bodyMeasurements.torsoLengthCm} conf={bodyMeasurements.torsoLengthConfidence} unit="cm" />
                    {bodyMeasurements.hipCm && <MeasurementRow label="Hip (Est.)" value={bodyMeasurements.hipCm} conf={bodyMeasurements.hipConfidence} unit="cm" note={bodyMeasurements.hipNote} />}
                    {bodyMeasurements.inseamCm && <MeasurementRow label="Inseam" value={bodyMeasurements.inseamCm} conf={bodyMeasurements.inseamConfidence} unit="cm" />}
                    <MeasurementRow label="Arm Length" value={bodyMeasurements.armLengthCm} conf={bodyMeasurements.armLengthConfidence} unit="cm" />
                  </>
                ) : (
                  <p style={{ fontSize: '10px', color: 'var(--t3)', textAlign: 'center', padding: '8px 0' }}>
                    Stand in camera frame to compute measurements from your pose landmarks.
                  </p>
                )}

                {/* Calibration Option */}
                <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '10px' }}>
                  {!showCalibration ? (
                    <button onClick={() => setShowCalibration(true)}
                      style={{ fontSize: '10px', color: 'var(--gold)', cursor: 'pointer', background: 'none', border: 'none', padding: 0, fontFamily: 'var(--fm)' }}>
                      {isCalibrated ? '✓ Recalibrate with height' : '⊕ Enter your height for calibrated measurements'}
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: '6px', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="number"
                          placeholder="Height (cm)"
                          value={heightInput}
                          onChange={e => setHeightInput(e.target.value)}
                          min={100} max={230}
                          style={{
                            flex: 1, padding: '7px 10px', borderRadius: '8px',
                            background: 'var(--bg-card)', border: '1px solid var(--glass-border)',
                            color: 'var(--t1)', fontSize: '12px'
                          }}
                        />
                        <button onClick={handleCalibrate} className="btn btn-gold"
                          style={{ padding: '7px 12px', fontSize: '11px' }}>
                          Set
                        </button>
                        <button onClick={() => setShowCalibration(false)}
                          style={{ padding: '7px 10px', fontSize: '11px', background: 'none', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'var(--t2)', cursor: 'pointer' }}>
                          ×
                        </button>
                      </div>
                      {calibrationMsg && (
                        <div style={{ fontSize: '9px', color: calibrationMsg.startsWith('✓') ? '#00ff88' : '#ffaa00' }}>
                          {calibrationMsg}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Garment Fit Fine-Tuning */}
          <div style={{
            background: 'var(--bg-card)', border: '1px solid var(--glass-border)',
            borderRadius: '12px', padding: '12px 14px', fontSize: '10px', fontFamily: 'var(--fm)'
          }}>
            <div style={{ color: 'var(--gold)', marginBottom: '10px', fontSize: '9px', letterSpacing: '1px' }}>
              ⚙ GARMENT FINE-TUNING
            </div>

            <div style={{ marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--t2)', marginBottom: '4px' }}>
                <span>Width Scale</span><span>{Math.round(clothScale * 100)}%</span>
              </div>
              <input type="range" min="0.70" max="1.40" step="0.02" value={clothScale}
                onChange={e => setClothScale(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--gold)' }} />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--t2)', marginBottom: '4px' }}>
                <span>Vertical Offset</span><span>{clothYOffset}px</span>
              </div>
              <input type="range" min="-80" max="80" step="4" value={clothYOffset}
                onChange={e => setClothYOffset(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--purple-glow)' }} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid var(--glass-border)' }}>
              <span style={{ color: 'var(--t2)' }}>Delaunay Mesh Warping</span>
              <button
                onClick={() => setUseMeshWarping(v => !v)}
                style={{
                  padding: '3px 8px', borderRadius: '12px', fontSize: '9px',
                  background: useMeshWarping ? 'rgba(0,255,136,0.15)' : 'rgba(255,255,255,0.05)',
                  border: useMeshWarping ? '1px solid #00ff88' : '1px solid var(--glass-border)',
                  color: useMeshWarping ? '#00ff88' : 'var(--t2)',
                  cursor: 'pointer'
                }}
              >
                {useMeshWarping ? 'ACTIVE (BODY MESH)' : 'RIGID ANCHOR'}
              </button>
            </div>
          </div>

          {/* ── Realistic AI Clothing Synthesis CTA ── */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(180, 156, 132,0.12), rgba(108, 84, 60,0.06))',
            border: '1px solid var(--purple-glow)', borderRadius: '12px', padding: '14px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Sparkles size={15} color="var(--purple-glow)" />
              <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--purple-glow)', letterSpacing: '1px' }}>
                PHOTOREALISTIC AI SYNTHESIS
              </div>
            </div>
            <p style={{ fontSize: '10px', color: 'var(--t2)', lineHeight: 1.4, marginBottom: '10px' }}>
              Generate a high-fidelity image where the garment's texture, lighting, and seams seamlessly blend with your body.
            </p>

            <button
              onClick={handleGenerateRealisticTryOn}
              disabled={isSynthesizing}
              className="btn btn-purple"
              style={{
                width: '100%', padding: '10px', fontSize: '11px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
              }}
            >
              {isSynthesizing ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Synthesizing Look...
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  Generate Realistic Try-On
                </>
              )}
            </button>

            {synthesisError && (
              <div style={{ marginTop: '8px', fontSize: '9px', color: '#ff6655', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {synthesisError}
              </div>
            )}
          </div>

          {/* Quick Garment Switcher Carousel */}
          <div>
            <label style={{ display: 'block', fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--t2)', marginBottom: '7px' }}>
              TAP TO WEAR LIVE
            </label>
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
              {allItems.slice(0, 7).map((item) => (
                <img key={item.id} src={item.image_url} alt={item.name}
                  onClick={() => setActiveProduct(item)} title={item.name}
                  style={{
                    width: '56px', height: '64px', objectFit: 'cover', borderRadius: '8px',
                    cursor: 'pointer', flexShrink: 0,
                    border: activeProduct?.id === item.id ? '2px solid var(--gold)' : '1px solid var(--glass-border)',
                    boxShadow: activeProduct?.id === item.id ? '0 0 12px var(--gold)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                />
              ))}
            </div>
          </div>

          {/* Add to Bag CTA */}
          <div style={{ marginTop: 'auto', paddingTop: '10px' }}>
            <button className="btn btn-gold"
              style={{ width: '100%', padding: '14px', fontSize: '12px' }}
              onClick={() => onPurchase ? onPurchase(activeProduct) : alert(`Added ${activeProduct?.name} (${selectedSize}) to bag`)}>
              <ShoppingBag size={15} style={{ display: 'inline', marginRight: '6px' }} />
              Add to Bag — Size {selectedSize} (${activeProduct?.price})
            </button>
          </div>
        </div>
      </div>

      {/* ── Realistic Synthesis Preview Modal ── */}
      {synthesisResult && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 3500,
          background: 'rgba(5, 2, 10, 0.94)', backdropFilter: 'blur(20px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
        }}>
          <div className="card-glass" style={{
            maxWidth: '680px', width: '100%', borderRadius: 'var(--r-xl)',
            padding: '24px', border: '1px solid var(--purple-glow)',
            boxShadow: '0 0 60px rgba(180, 156, 132,0.35)', position: 'relative'
          }}>
            <button
              onClick={() => setSynthesisResult(null)}
              style={{
                position: 'absolute', top: '16px', right: '16px',
                background: 'none', border: 'none', color: 'var(--t2)', cursor: 'pointer'
              }}
            >
              <X size={22} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Sparkles size={18} color="var(--gold)" />
              <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: 'var(--t1)', margin: 0 }}>
                Synthesized Look
              </h3>
              <span style={{
                background: 'rgba(0,255,136,0.12)', border: '1px solid #00ff88',
                borderRadius: '12px', padding: '2px 8px', fontSize: '9px', color: '#00ff88', fontFamily: 'var(--fm)'
              }}>
                {synthesisResult.inference_time_sec}s · {synthesisResult.device?.toUpperCase()}
              </span>
            </div>

            <div style={{
              width: '100%', height: '420px', borderRadius: 'var(--r-lg)',
              overflow: 'hidden', background: '#000', marginBottom: '16px',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <img
                src={synthesisResult.media_url}
                alt="AI Virtual Try-On Result"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: '11px', color: 'var(--t2)' }}>
                {activeProduct?.name} · Transferred onto your live captured silhouette
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <a
                  href={synthesisResult.media_url}
                  download={`fitwit_${activeProduct?.name?.replace(/\s+/g, '_')}.jpg`}
                  className="btn btn-outline"
                  style={{ padding: '8px 14px', fontSize: '11px', gap: '6px' }}
                >
                  <Download size={13} /> Save Image
                </a>
                <button
                  className="btn btn-gold"
                  style={{ padding: '8px 16px', fontSize: '11px' }}
                  onClick={() => {
                    if (onPurchase) onPurchase(activeProduct);
                    setSynthesisResult(null);
                  }}
                >
                  Add to Bag (${activeProduct?.price})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Helper Sub-Components ────────────────────────────────────────────────────
function MLBadge({ label, active, warn }) {
  const color = warn ? '#ffaa00' : active ? '#00ff88' : '#666';
  return (
    <div style={{
      padding: '3px 9px', borderRadius: '10px', fontSize: '9px', fontFamily: 'var(--fm)',
      color, border: `1px solid ${color}33`, background: `${color}0e`,
      display: 'flex', alignItems: 'center', gap: '4px'
    }}>
      <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: color, display: 'inline-block' }} />
      {label}
    </div>
  );
}

function MeasurementRow({ label, value, conf, unit, note }) {
  if (value == null) return null;
  const confPct = Math.round((conf ?? 0) * 100);
  const confColor = confPct >= 70 ? '#00ff88' : confPct >= 40 ? '#ffaa00' : '#ff6655';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '10px', color: 'var(--t2)', fontFamily: 'var(--fm)' }}>{label}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '10px', color: 'var(--t1)', fontWeight: 600 }}>{value} {unit}</span>
          <span style={{ fontSize: '8px', color: confColor, fontFamily: 'var(--fm)' }}>{confPct}%</span>
        </div>
      </div>
      {note && (
        <div style={{ fontSize: '7.5px', color: 'var(--t3)', lineHeight: 1.3 }}>{note}</div>
      )}
    </div>
  );
}
