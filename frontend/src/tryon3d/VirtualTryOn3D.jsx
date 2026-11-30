/**
 * VirtualTryOn3D — Real-time 3D SkinnedMesh Virtual Try-On Studio
 * Uses React Three Fiber + Three.js + MediaPipe Pose (3D worldLandmarks) + Selfie Segmentation.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PoseTracker } from './PoseTracker';
import VideoBackground from './VideoBackground';
import GarmentRig, { GARMENT_CATALOG_3D } from './GarmentRig';

export default function VirtualTryOn3D({ initialGarment = 'shirt' }) {
  const [activeGarment, setActiveGarment] = useState(initialGarment);
  const [upperBodyVisible, setUpperBodyVisible] = useState(false);
  const [status, setStatus] = useState('STARTING_CAMERA');
  const [fps, setFps] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);

  const videoRef = useRef(null);
  const poseRef = useRef(null);
  const maskCanvasRef = useRef(null);
  const trackerRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    let active = true;
    let stream = null;

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: false,
        });
        if (!active || !videoRef.current) return;

        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);

        const tracker = new PoseTracker({
          onPose: (poseData) => {
            poseRef.current = poseData;
            setUpperBodyVisible(Boolean(poseData?.upperBodyVisible));
            if (poseData?.fps !== undefined) setFps(poseData.fps);
          },
          onMask: (maskCanvas) => {
            maskCanvasRef.current = maskCanvas;
          },
          onStatus: (s) => setStatus(s),
        });
        trackerRef.current = tracker;
        await tracker.initialize();

        const loop = () => {
          if (!active) return;
          if (videoRef.current && trackerRef.current?.ready) {
            trackerRef.current.processFrame(videoRef.current);
          }
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch (err) {
        console.error('[VirtualTryOn3D] Camera/Tracker error:', err);
        setStatus('CAMERA_ERROR');
      }
    };

    start();

    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      trackerRef.current?.destroy();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '540px',
        background: '#0A0908',
        borderRadius: '10px',
        overflow: 'hidden',
        border: '1px solid #3A3126',
      }}
    >
      {/* Hidden webcam source video */}
      <video
        ref={videoRef}
        playsInline
        muted
        style={{ display: 'none' }}
      />

      {/* Three.js / React Three Fiber 3D Scene */}
      {cameraReady && (
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0, 3.2], fov: 42 }}
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <ambientLight intensity={0.75} />
          <directionalLight
            position={[1.8, 2.8, 3.2]}
            intensity={1.55}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-2.2, 1.2, 1.5]} intensity={0.55} color="#CDB596" />

          <VideoBackground
            videoRef={videoRef}
            maskCanvasRef={maskCanvasRef}
            poseRef={poseRef}
            mirrored
          />

          <GarmentRig
            garmentId={activeGarment}
            poseRef={poseRef}
            mirrored
          />
        </Canvas>
      )}

      {/* Top HUD: Status + FPS */}
      <div
        style={{
          position: 'absolute',
          top: '14px',
          left: '14px',
          right: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
          zIndex: 30,
        }}
      >
        <div
          style={{
            padding: '6px 12px',
            background: 'rgba(28, 24, 18, 0.86)',
            border: '1px solid #3A3126',
            borderRadius: '4px',
            fontFamily: 'var(--fm)',
            fontSize: '10px',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: upperBodyVisible ? '#B49C84' : '#A89C8A',
          }}
        >
          {upperBodyVisible ? '3D Rigged Try-On Active' : `Status: ${status}`}
        </div>

        <div
          style={{
            padding: '6px 10px',
            background: 'rgba(28, 24, 18, 0.86)',
            border: '1px solid #3A3126',
            borderRadius: '4px',
            fontFamily: 'var(--fm)',
            fontSize: '10px',
            color: '#F3EEE4',
          }}
        >
          {fps} FPS
        </div>
      </div>

      {/* Bottom Garment Switcher (Shirt, Coat, Hoodie) */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '8px',
          padding: '6px',
          background: 'rgba(28, 24, 18, 0.92)',
          border: '1px solid #3A3126',
          borderRadius: '6px',
          zIndex: 30,
        }}
      >
        {GARMENT_CATALOG_3D.map((g) => {
          const selected = activeGarment === g.id;
          return (
            <button
              key={g.id}
              onClick={() => setActiveGarment(g.id)}
              style={{
                padding: '8px 16px',
                borderRadius: '4px',
                fontFamily: 'var(--fm)',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                background: selected ? '#B49C84' : 'transparent',
                color: selected ? '#0A0908' : '#F3EEE4',
                border: selected ? '1px solid #B49C84' : '1px solid transparent',
                transition: 'all 0.2s ease',
              }}
            >
              {g.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
