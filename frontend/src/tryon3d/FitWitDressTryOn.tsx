import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Download } from 'lucide-react';
import {
  FABRIC_SWATCHES,
  SAMPLE_CATALOG,
  loadCatalogManifest,
  type DressSpec,
} from './catalog';
import { renderDressThumbnails } from './dressThumbnails';
import { PoseLandmarkerService, type PoseFrameData } from './poseLandmarkerService';
import DressRigScene from './DressRigScene';

export default function FitWitDressTryOn() {
  const [catalog, setCatalog] = useState<DressSpec[]>(SAMPLE_CATALOG);
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_CATALOG[0].id);
  const [colorOverrides, setColorOverrides] = useState<Record<string, string>>({});
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [fullBodyVisible, setFullBodyVisible] = useState(false);
  const [fps, setFps] = useState(0);
  const [status, setStatus] = useState<'LOADING' | 'READY' | 'ERROR'>('LOADING');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const occlusionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const threeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseRef = useRef<PoseFrameData | null>(null);
  const serviceRef = useRef<PoseLandmarkerService | null>(null);
  const rafRef = useRef<number | null>(null);

  // Load garments.json manifest + render offscreen 3D thumbnails
  useEffect(() => {
    loadCatalogManifest().then((items) => {
      setCatalog(items);
      setThumbnails(renderDressThumbnails(items));
    });
  }, []);

  const activeSpec = useMemo<DressSpec>(() => {
    const base = catalog.find((d) => d.id === selectedId) || catalog[0];
    return {
      ...base,
      color: colorOverrides[base.id] || base.color,
    };
  }, [catalog, selectedId, colorOverrides]);

  // Start webcam + MediaPipe PoseLandmarker (VIDEO mode, GPU delegate)
  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;

    const drawOcclusionLayer = (
      video: HTMLVideoElement,
      maskCanvas: HTMLCanvasElement | null,
      pose: PoseFrameData | null
    ) => {
      const occCanvas = occlusionCanvasRef.current;
      if (!occCanvas) return;
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      if (occCanvas.width !== vw || occCanvas.height !== vh) {
        occCanvas.width = vw;
        occCanvas.height = vh;
      }
      const ctx = occCanvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, vw, vh);

      if (!maskCanvas || !pose?.fullBodyVisible || !pose.landmarks2D) return;

      // 1. Draw mirrored webcam frame
      ctx.save();
      ctx.translate(vw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, vw, vh);
      ctx.restore();

      // 2. Apply PoseLandmarker segmentation mask with 2px edge feathering
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.filter = 'blur(2px)';
      ctx.translate(vw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(maskCanvas, 0, 0, vw, vh);
      ctx.restore();

      // 3. Keep only head, neck (above shoulder collar line) and hands (wrist zones)
      const lm = pose.landmarks2D;
      const toX = (nx: number) => (1 - nx) * vw;
      const toY = (ny: number) => ny * vh;
      const ls = lm[11];
      const rs = lm[12];
      const lw = lm[15];
      const rw = lm[16];
      const shoulderMidY = ((ls.y + rs.y) / 2) * vh;
      const shoulderPx = Math.hypot(toX(rs.x) - toX(ls.x), toY(rs.y) - toY(ls.y));

      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.beginPath();
      // Head & neck region above collar
      ctx.rect(0, 0, vw, Math.max(0, shoulderMidY - shoulderPx * 0.04));
      // Hand/wrist regions
      const handR = Math.max(26, shoulderPx * 0.24);
      [lw, rw].forEach((w) => {
        if (w && w.visibility >= 0.45) {
          const wx = toX(w.x);
          const wy = toY(w.y);
          ctx.moveTo(wx + handR, wy);
          ctx.arc(wx, wy, handR, 0, Math.PI * 2);
        }
      });
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.restore();
    };

    const init = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: false,
        });
        if (!active || !videoRef.current) return;

        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        const service = new PoseLandmarkerService();
        serviceRef.current = service;
        await service.initialize();
        if (!active) return;
        setStatus('READY');

        const loop = () => {
          if (!active) return;
          const video = videoRef.current;
          if (video && serviceRef.current?.ready && video.readyState >= 2) {
            const { pose, maskCanvas } = serviceRef.current.detectFrame(video);
            poseRef.current = pose;
            setFullBodyVisible(Boolean(pose?.fullBodyVisible));
            if (pose) setFps(pose.fps);
            drawOcclusionLayer(video, maskCanvas, pose);
          }
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch (err) {
        console.error('[FitWitDressTryOn] Init failed:', err);
        setStatus('ERROR');
      }
    };

    init();

    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      serviceRef.current?.destroy();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleScreenshot = () => {
    const video = videoRef.current;
    const threeCanvas = threeCanvasRef.current;
    const occCanvas = occlusionCanvasRef.current;
    if (!video || !threeCanvas) return;

    const w = threeCanvas.width || video.videoWidth || 1280;
    const h = threeCanvas.height || video.videoHeight || 720;
    const snap = document.createElement('canvas');
    snap.width = w;
    snap.height = h;
    const ctx = snap.getContext('2d');
    if (!ctx) return;

    // 1. Mirrored webcam
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();

    // 2. 3D SkinnedMesh dress
    ctx.drawImage(threeCanvas, 0, 0, w, h);

    // 3. Head/neck/hands occlusion layer
    if (occCanvas) {
      ctx.drawImage(occCanvas, 0, 0, w, h);
    }

    const link = document.createElement('a');
    link.download = `fitwit-${activeSpec.id}-${Date.now()}.png`;
    link.href = snap.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '560px',
        background: 'linear-gradient(135deg, #14120C 0%, #4B3E2C 55%, #6C583E 100%)',
        color: '#F5ECD9',
        fontFamily: "'Outfit', Inter, sans-serif",
        overflow: 'hidden',
        borderRadius: '10px',
        border: '1px solid #8F7548',
      }}
    >
      {/* 1. Mirrored Webcam Video Background */}
      <video
        ref={videoRef}
        playsInline
        muted
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: 'scaleX(-1)',
          zIndex: 1,
        }}
      />

      {/* 2. Transparent R3F 3D SkinnedMesh Canvas */}
      <DressRigScene
        spec={activeSpec}
        poseRef={poseRef}
        canvasRef={threeCanvasRef}
      />

      {/* 3. Head, Neck & Hands Occlusion Canvas (2px feathered) */}
      <canvas
        ref={occlusionCanvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          pointerEvents: 'none',
          zIndex: 3,
        }}
      />

      {/* 4. Top Bar: Brand + FPS Counter + Screenshot */}
      <div
        style={{
          position: 'absolute',
          top: '14px',
          left: '16px',
          right: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            padding: '8px 14px',
            background: 'rgba(20, 18, 12, 0.82)',
            border: '1px solid #8F7548',
            borderRadius: '6px',
          }}
        >
          <div style={{ fontSize: '15px', fontWeight: 500, letterSpacing: '5px', color: '#F5ECD9' }}>
            FIT<span style={{ color: '#CDAA6B' }}>WIT</span>
          </div>
          <div style={{ fontSize: '9px', fontWeight: 300, letterSpacing: '3px', color: '#F6E6BE', textTransform: 'uppercase' }}>
            Intelligent Style
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', pointerEvents: 'auto' }}>
          <div
            style={{
              padding: '7px 12px',
              background: 'rgba(20, 18, 12, 0.84)',
              border: '1px solid #8F7548',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 500,
              color: '#F6E6BE',
            }}
          >
            {status === 'READY' ? `${fps} FPS` : status}
          </div>

          <button
            onClick={handleScreenshot}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              background: '#CDAA6B',
              color: '#14120C',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            <Download size={14} /> Screenshot
          </button>
        </div>
      </div>

      {/* 5. "Step back, full body must be visible" Guide until shoulders, hips & knees detected */}
      {!fullBodyVisible && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(20, 18, 12, 0.55)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            zIndex: 8,
            textAlign: 'center',
            padding: '24px',
          }}
        >
          <svg width="130" height="240" viewBox="0 0 130 240" fill="none" style={{ marginBottom: '14px' }}>
            <circle cx="65" cy="28" r="18" stroke="#F6E6BE" strokeWidth="2" strokeDasharray="6 5" />
            <path
              d="M28 62 L102 62 L90 144 L40 144 Z"
              stroke="#CDAA6B"
              strokeWidth="2"
              strokeDasharray="6 5"
            />
            <path
              d="M44 146 L40 218 M86 146 L90 218"
              stroke="#8F7548"
              strokeWidth="2"
              strokeDasharray="6 5"
            />
          </svg>
          <div style={{ fontSize: '18px', fontWeight: 500, color: '#F5ECD9', marginBottom: '6px' }}>
            Step back, full body must be visible
          </div>
          <div style={{ fontSize: '12px', color: '#F6E6BE', opacity: 0.85, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Camera size={14} /> Align shoulders, hips, and knees inside the frame
          </div>
        </div>
      )}

      {/* 6. Bottom Controls: Color Swatches + Catalog Carousel with Offscreen Thumbnails */}
      <div
        style={{
          position: 'absolute',
          bottom: '12px',
          left: '14px',
          right: '14px',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          alignItems: 'center',
        }}
      >
        {/* Colour Swatches */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            padding: '6px 12px',
            background: 'rgba(20, 18, 12, 0.86)',
            border: '1px solid #8F7548',
            borderRadius: '999px',
          }}
        >
          {FABRIC_SWATCHES.map((swatch) => {
            const active = activeSpec.color.toLowerCase() === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                aria-label={`Select colour ${swatch}`}
                onClick={() =>
                  setColorOverrides((prev) => ({ ...prev, [activeSpec.id]: swatch }))
                }
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: swatch,
                  border: active ? '2px solid #F6E6BE' : '1px solid #8F7548',
                  transform: active ? 'scale(1.18)' : 'scale(1)',
                  transition: 'transform 0.15s ease',
                }}
              />
            );
          })}
        </div>

        {/* Bottom Dress Catalog Carousel */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            gap: '10px',
            overflowX: 'auto',
            padding: '8px',
            background: 'rgba(20, 18, 12, 0.86)',
            border: '1px solid #8F7548',
            borderRadius: '10px',
            justifyContent: 'center',
          }}
        >
          {catalog.map((item) => {
            const selected = item.id === selectedId;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                style={{
                  minWidth: '108px',
                  padding: '6px',
                  borderRadius: '8px',
                  background: selected ? 'rgba(205, 170, 107, 0.22)' : 'rgba(75, 62, 44, 0.35)',
                  border: selected ? '1.5px solid #F6E6BE' : '1px solid #8F7548',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  color: '#F5ECD9',
                }}
              >
                {thumbnails[item.id] ? (
                  <img
                    src={thumbnails[item.id]}
                    alt={item.name}
                    style={{ width: '54px', height: '70px', objectFit: 'contain' }}
                  />
                ) : (
                  <div style={{ width: '54px', height: '70px' }} />
                )}
                <span style={{ fontSize: '10px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
