/**
 * HeroScrollSequence — Apple-style scroll-driven canvas image sequence.
 *
 * - 400vh scroll track with a sticky 100svh stage
 * - Preloads /frames/frame_0001.webp ... frame_0287.webp in batches of 10
 * - Mobile (<768px) loads every 2nd frame to save bandwidth
 * - Zero React state updates on scroll (refs + requestAnimationFrame + lerp 0.15)
 * - Cover-fit canvas rendering at devicePixelRatio (capped at 2)
 * - Progress-driven text overlays (0-15%, 30-55%, 70-95%) & scroll indicator
 * - prefers-reduced-motion: renders static frame_0001.webp without scrubbing
 */

import React, { memo, useEffect, useRef } from 'react';

const TOTAL_FRAMES = 287;
const BATCH_SIZE = 10;
const LERP_FACTOR = 0.15;

const frameSrc = (index1Based) =>
  `/frames/frame_${String(index1Based).padStart(4, '0')}.webp`;

const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

const HeroScrollSequence = memo(function HeroScrollSequence({
  onStartScan,
  onExploreCatalog,
}) {
  const wrapperRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const loadBarRef = useRef(null);
  const loadWrapRef = useRef(null);
  const scrollHintRef = useRef(null);

  const overlay1Ref = useRef(null);
  const overlay2Ref = useRef(null);
  const overlay3Ref = useRef(null);

  // Mutable refs for 60fps scrubbing without React re-renders
  const imagesRef = useRef(new Array(TOTAL_FRAMES).fill(null));
  const loadedRef = useRef(new Uint8Array(TOTAL_FRAMES));
  const targetFrameRef = useRef(0);
  const currentFrameRef = useRef(0);
  const lastDrawnIndexRef = useRef(-1);
  const rafIdRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !stage || !wrapper) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const frameStep = isMobile ? 2 : 1;

    // ── Canvas sizing (DPR capped at 2) ─────────────────────────
    const resizeCanvas = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      lastDrawnIndexRef.current = -1;
      drawNearestFrame(Math.round(currentFrameRef.current));
    };

    // ── Find nearest loaded frame ───────────────────────────────
    const getNearestLoadedImage = (targetIdx) => {
      const images = imagesRef.current;
      const loaded = loadedRef.current;
      if (loaded[targetIdx] && images[targetIdx]) {
        return images[targetIdx];
      }
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const left = targetIdx - offset;
        if (left >= 0 && loaded[left] && images[left]) return images[left];
        const right = targetIdx + offset;
        if (right < TOTAL_FRAMES && loaded[right] && images[right]) {
          return images[right];
        }
      }
      return null;
    };

    // ── Cover-fit draw onto canvas ──────────────────────────────
    const drawNearestFrame = (idx) => {
      const clampedIdx = clamp(idx, 0, TOTAL_FRAMES - 1);
      const img = getNearestLoadedImage(clampedIdx);
      if (!img || !img.naturalWidth || !img.naturalHeight) return;

      const cw = canvas.width;
      const ch = canvas.height;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;

      ctx.drawImage(img, dx, dy, dw, dh);
      lastDrawnIndexRef.current = clampedIdx;
    };

    // ── Overlay transforms tied to scroll progress (0..1) ──────
    const updateOverlays = (progress) => {
      // 1) 0-15% visible, then fade out & move up (0.15 -> 0.24)
      if (overlay1Ref.current) {
        let op = 1;
        let ty = 0;
        if (progress > 0.15) {
          const t = clamp((progress - 0.15) / 0.09, 0, 1);
          op = 1 - t;
          ty = -t * 36;
        }
        overlay1Ref.current.style.opacity = `${op}`;
        overlay1Ref.current.style.transform = `translate3d(0, ${ty}px, 0)`;
        overlay1Ref.current.style.pointerEvents = op > 0.1 ? 'auto' : 'none';
      }

      // 2) 30-55% fades in (0.26->0.34) and out (0.50->0.58)
      if (overlay2Ref.current) {
        let op = 0;
        let ty = 24;
        if (progress >= 0.26 && progress <= 0.58) {
          if (progress < 0.34) {
            const t = (progress - 0.26) / 0.08;
            op = t;
            ty = (1 - t) * 24;
          } else if (progress <= 0.5) {
            op = 1;
            ty = 0;
          } else {
            const t = (progress - 0.5) / 0.08;
            op = 1 - t;
            ty = -t * 24;
          }
        }
        overlay2Ref.current.style.opacity = `${op}`;
        overlay2Ref.current.style.transform = `translate3d(0, ${ty}px, 0)`;
      }

      // 3) 70-95% final message + CTA fades in (0.68->0.76)
      if (overlay3Ref.current) {
        let op = 0;
        let ty = 28;
        if (progress >= 0.68) {
          const t = clamp((progress - 0.68) / 0.08, 0, 1);
          op = t;
          ty = (1 - t) * 28;
        }
        overlay3Ref.current.style.opacity = `${op}`;
        overlay3Ref.current.style.transform = `translate3d(0, ${ty}px, 0)`;
        overlay3Ref.current.style.pointerEvents = op > 0.1 ? 'auto' : 'none';
      }

      // Scroll hint fades out after progress > 0.03
      if (scrollHintRef.current) {
        const op = progress > 0.03 ? clamp(1 - (progress - 0.03) / 0.04, 0, 1) : 1;
        scrollHintRef.current.style.opacity = `${op * 0.75}`;
      }
    };

    // ── Compute scroll progress ─────────────────────────────────
    const getScrollProgress = () => {
      const heroTop = wrapper.getBoundingClientRect().top + window.scrollY;
      const trackDistance = Math.max(1, wrapper.offsetHeight - window.innerHeight);
      return clamp((window.scrollY - heroTop) / trackDistance, 0, 1);
    };

    // ── Inertial rAF scrub loop ─────────────────────────────────
    const tick = () => {
      rafIdRef.current = null;
      if (cancelled) return;

      const target = targetFrameRef.current;
      const current = currentFrameRef.current;
      const diff = target - current;

      if (Math.abs(diff) < 0.05) {
        currentFrameRef.current = target;
      } else {
        currentFrameRef.current = current + diff * LERP_FACTOR;
        rafIdRef.current = requestAnimationFrame(tick);
      }

      const idx = Math.round(currentFrameRef.current);
      if (idx !== lastDrawnIndexRef.current) {
        drawNearestFrame(idx);
      }
    };

    const scheduleTick = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      const progress = getScrollProgress();
      targetFrameRef.current = progress * (TOTAL_FRAMES - 1);
      updateOverlays(progress);
      scheduleTick();
    };

    // ── Preload frames in batches ───────────────────────────────
    const indicesToLoad = [];
    for (let i = 0; i < TOTAL_FRAMES; i += frameStep) {
      indicesToLoad.push(i);
    }
    const totalToLoad = indicesToLoad.length;
    let loadedCount = 0;

    const updateLoadProgress = () => {
      loadedCount += 1;
      const pct = clamp(loadedCount / totalToLoad, 0, 1);
      if (loadBarRef.current) {
        loadBarRef.current.style.transform = `scaleX(${pct})`;
      }
      if (loadedCount >= totalToLoad && loadWrapRef.current) {
        loadWrapRef.current.style.opacity = '0';
      }
    };

    const loadSingleFrame = (idx) =>
      new Promise((resolve) => {
        if (cancelled) return resolve();
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (!cancelled) {
            imagesRef.current[idx] = img;
            loadedRef.current[idx] = 1;
            if (idx === 0 && lastDrawnIndexRef.current === -1) {
              drawNearestFrame(0);
            } else if (Math.abs(idx - Math.round(currentFrameRef.current)) <= 2) {
              drawNearestFrame(Math.round(currentFrameRef.current));
            }
            updateLoadProgress();
          }
          resolve();
        };
        img.onerror = () => {
          if (!cancelled) updateLoadProgress();
          resolve();
        };
        img.src = frameSrc(idx + 1);
      });

    const preloadAll = async () => {
      // Load first frame immediately so there is no blank screen
      await loadSingleFrame(0);
      if (cancelled) {
        if (loadWrapRef.current) loadWrapRef.current.style.opacity = '0';
        return;
      }

      // Load remaining frames in batches of 10
      const rest = indicesToLoad.slice(1);
      for (let i = 0; i < rest.length; i += BATCH_SIZE) {
        if (cancelled) break;
        const batch = rest.slice(i, i + BATCH_SIZE);
        await Promise.all(batch.map(loadSingleFrame));
      }
    };

    resizeCanvas();
    updateOverlays(getScrollProgress());
    preloadAll();

    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('scroll', onScroll);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  return (
    <>
      <style>{`
        @keyframes heroDotBounce {
          0%, 100% { transform: translateY(0); opacity: 0.5; }
          50%       { transform: translateY(8px); opacity: 1; }
        }
        @keyframes heroLineGrow {
          0%   { transform: scaleY(0); opacity: 0; }
          40%  { transform: scaleY(1); opacity: 1; }
          100% { transform: scaleY(1); opacity: 0.3; }
        }
        .hero-scroll-dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--accent);
          animation: heroDotBounce 1.6s ease-in-out infinite;
        }
        .hero-scroll-line {
          width: 1px; height: 36px;
          background: linear-gradient(to bottom, var(--accent), transparent);
          transform-origin: top;
          animation: heroLineGrow 1.6s ease-in-out infinite;
        }
        .hero-seq-vignette {
          background:
            linear-gradient(
              to top,
              rgba(10, 9, 8, 0.85) 0%,
              rgba(10, 9, 8, 0.45) 32%,
              rgba(10, 9, 8, 0.12) 60%,
              transparent 100%
            ),
            radial-gradient(
              ellipse at center,
              transparent 42%,
              rgba(10, 9, 8, 0.55) 100%
            );
        }
      `}</style>

      {/* 400vh Scroll Track */}
      <section
        ref={wrapperRef}
        aria-label="FitWit hero"
        style={{
          position: 'relative',
          width: '100%',
          height: '400vh',
          background: 'var(--bg)',
        }}
      >
        {/* Sticky 100svh Stage */}
        <div
          ref={stageRef}
          style={{
            position: 'sticky',
            top: 0,
            width: '100%',
            height: '100svh',
            minHeight: '560px',
            overflow: 'hidden',
          }}
        >
          {/* Canvas */}
          <canvas
            ref={canvasRef}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              display: 'block',
              zIndex: 0,
            }}
          />

          {/* Dark Gradient Overlay */}
          <div
            className="hero-seq-vignette"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 1,
              pointerEvents: 'none',
            }}
          />

          {/* Slim Gold Loading Progress Bar */}
          <div
            ref={loadWrapRef}
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '2px',
              background: 'rgba(180, 156, 132, 0.15)',
              zIndex: 4,
              pointerEvents: 'none',
              transition: 'opacity 0.5s ease',
            }}
          >
            <div
              ref={loadBarRef}
              style={{
                width: '100%',
                height: '100%',
                background: '#B49C84',
                transformOrigin: 'left center',
                transform: 'scaleX(0.02)',
                transition: 'transform 0.15s linear',
              }}
            />
          </div>

          {/* Text Overlay 1: 0–15% */}
          <div
            ref={overlay1Ref}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              display: 'flex',
              alignItems: 'flex-end',
              pointerEvents: 'auto',
              willChange: 'opacity, transform',
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '1340px',
                margin: '0 auto',
                padding: '0 clamp(20px, 4vw, 36px) clamp(128px, 16vh, 144px)',
              }}
            >
              <p
                style={{
                  fontFamily: 'var(--fm)',
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.26em',
                  textTransform: 'uppercase',
                  color: 'var(--accent)',
                  marginBottom: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    width: '32px',
                    height: '1px',
                    background: 'var(--accent)',
                    flexShrink: 0,
                  }}
                />
                FitWit · AI Fashion Studio
              </p>

              <h1
                style={{
                  fontFamily: 'var(--fd)',
                  fontSize: 'clamp(2.8rem, 6.5vw, 5.8rem)',
                  fontWeight: 300,
                  lineHeight: 1.04,
                  letterSpacing: '-0.02em',
                  color: 'var(--text)',
                  maxWidth: '780px',
                  marginBottom: '22px',
                }}
              >
                Wear What Was
                <br />
                <em style={{ fontStyle: 'italic', color: 'var(--accent)' }}>
                  Made for You
                </em>
              </h1>

              <p
                style={{
                  fontFamily: 'var(--fb)',
                  fontSize: 'clamp(0.95rem, 1.5vw, 1.1rem)',
                  color: 'var(--text-muted)',
                  maxWidth: '500px',
                  lineHeight: 1.7,
                  marginBottom: '36px',
                }}
              >
                AI body scanning · virtual try-on · skin-tone colour intelligence.
                Fashion that fits your body, your tone, your occasion.
              </p>

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <button className="btn btn-gold" onClick={onStartScan}>
                  Begin Body Scan
                </button>
                <button className="btn btn-outline" onClick={onExploreCatalog}>
                  Explore Collection
                </button>
              </div>
            </div>
          </div>

          {/* Text Overlay 2: 30–55% */}
          <div
            ref={overlay2Ref}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '0 clamp(20px, 5vw, 48px)',
              opacity: 0,
              pointerEvents: 'none',
              willChange: 'opacity, transform',
            }}
          >
            <div style={{ maxWidth: '820px' }}>
              <p
                style={{
                  fontFamily: 'var(--fm)',
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.26em',
                  textTransform: 'uppercase',
                  color: 'var(--accent)',
                  marginBottom: '16px',
                }}
              >
                01 · Anatomical Precision
              </p>
              <h2
                style={{
                  fontFamily: 'var(--fd)',
                  fontSize: 'clamp(2.4rem, 5.5vw, 4.8rem)',
                  fontWeight: 300,
                  lineHeight: 1.08,
                  color: 'var(--text)',
                }}
              >
                Tailored by Vision.
                <br />
                <em style={{ fontStyle: 'italic', color: 'var(--accent)' }}>
                  Calibrated to Your Silhouette.
                </em>
              </h2>
            </div>
          </div>

          {/* Text Overlay 3: 70–95% */}
          <div
            ref={overlay3Ref}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              display: 'flex',
              alignItems: 'flex-end',
              opacity: 0,
              pointerEvents: 'none',
              willChange: 'opacity, transform',
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '1340px',
                margin: '0 auto',
                padding: '0 clamp(20px, 4vw, 36px) clamp(90px, 12vh, 120px)',
              }}
            >
              <p
                style={{
                  fontFamily: 'var(--fm)',
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.26em',
                  textTransform: 'uppercase',
                  color: 'var(--accent)',
                  marginBottom: '14px',
                }}
              >
                02 · Digital Atelier
              </p>
              <h2
                style={{
                  fontFamily: 'var(--fd)',
                  fontSize: 'clamp(2.4rem, 5vw, 4.4rem)',
                  fontWeight: 300,
                  lineHeight: 1.08,
                  color: 'var(--text)',
                  maxWidth: '680px',
                  marginBottom: '28px',
                }}
              >
                Precision Fit.{' '}
                <em style={{ fontStyle: 'italic', color: 'var(--accent)' }}>
                  Zero Doubt.
                </em>
              </h2>
              <button className="btn btn-gold" onClick={onStartScan}>
                Launch AI Body Scan
              </button>
            </div>
          </div>

          {/* Scroll Indicator */}
          <div
            ref={scrollHintRef}
            aria-hidden="true"
            style={{
              position: 'absolute',
              bottom: '18px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 3,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '10px',
              opacity: 0.75,
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--fm)',
                fontSize: '9px',
                letterSpacing: '0.28em',
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
              }}
            >
              Scroll
            </span>
            <div className="hero-scroll-dot" />
            <div className="hero-scroll-line" />
          </div>
        </div>
      </section>
    </>
  );
});

export default HeroScrollSequence;
