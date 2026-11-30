/**
 * VideoBackground — Webcam background plane + Segmentation occlusion foreground plane.
 *
 * Layer 1 (z = -5, renderOrder = -10): Full-viewport mirrored webcam VideoTexture.
 * Layer 2 (z =  2, renderOrder =  20): Foreground occlusion layer built from MediaPipe
 *   SelfieSegmentation mask + pose landmarks so the user's head, neck, and hands
 *   composite IN FRONT of the 3D garment.
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export default function VideoBackground({
  videoRef,
  maskCanvasRef,
  poseRef,
  mirrored = true,
}) {
  const { viewport } = useThree();
  const bgMatRef = useRef(null);
  const fgMatRef = useRef(null);

  // Offscreen canvas for head/neck + hands foreground occlusion cutout
  const fgCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 480;
    return c;
  }, []);

  const fgTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(fgCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [fgCanvas]);

  const videoTexture = useMemo(() => {
    const video = videoRef.current;
    if (!video) return null;
    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [videoRef.current]);

  useEffect(() => {
    return () => {
      fgTexture.dispose();
      videoTexture?.dispose();
    };
  }, [fgTexture, videoTexture]);

  useFrame(() => {
    const video = videoRef.current;
    const maskCanvas = maskCanvasRef.current;
    const pose = poseRef.current;
    if (!video || video.readyState < 2) return;

    if (videoTexture) {
      videoTexture.needsUpdate = true;
    }

    // Build head/neck + hands foreground occlusion cutout
    if (maskCanvas && pose?.upperBodyVisible && pose.landmarks2D) {
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      if (fgCanvas.width !== vw || fgCanvas.height !== vh) {
        fgCanvas.width = vw;
        fgCanvas.height = vh;
      }

      const ctx = fgCanvas.getContext('2d');
      ctx.clearRect(0, 0, vw, vh);

      // 1. Draw mirrored video
      ctx.save();
      if (mirrored) {
        ctx.translate(vw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, vw, vh);
      ctx.restore();

      // 2. Keep only person pixels using feathered SelfieSegmentation mask
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.filter = 'blur(2.5px)';
      if (mirrored) {
        ctx.translate(vw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(maskCanvas, 0, 0, vw, vh);
      ctx.restore();

      // 3. Keep only head/neck region + hand/wrist circles above the garment
      const lm = pose.landmarks2D;
      const toX = (nx) => (mirrored ? 1 - nx : nx) * vw;
      const toY = (ny) => ny * vh;
      const ls = lm[11];
      const rs = lm[12];
      const lw = lm[15];
      const rw = lm[16];
      const shoulderMidY = ((ls.y + rs.y) / 2) * vh;
      const shoulderPx = Math.hypot(toX(rs.x) - toX(ls.x), toY(rs.y) - toY(ls.y));

      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.beginPath();

      // Head & neck zone above collar line
      const collarY = shoulderMidY - shoulderPx * 0.04;
      ctx.rect(0, 0, vw, Math.max(0, collarY));

      // Hand / wrist zones (when raised in front of torso)
      const handRadius = Math.max(28, shoulderPx * 0.24);
      [lw, rw].forEach((wrist) => {
        if (wrist && (wrist.visibility ?? 1) >= 0.45) {
          const wx = toX(wrist.x);
          const wy = toY(wrist.y);
          ctx.moveTo(wx + handRadius, wy);
          ctx.arc(wx, wy, handRadius, 0, Math.PI * 2);
        }
      });

      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.restore();

      fgTexture.needsUpdate = true;
    }
  });

  // Compute plane size to cover viewport at z = -5 and z = 2
  const bgScaleX = mirrored ? -1 : 1;

  return (
    <>
      {/* Background webcam layer */}
      {videoTexture && (
        <mesh position={[0, 0, -5]} scale={[bgScaleX, 1, 1]} renderOrder={-10}>
          <planeGeometry args={[viewport.width * 2.2, viewport.height * 2.2]} />
          <meshBasicMaterial
            ref={bgMatRef}
            map={videoTexture}
            depthWrite={false}
            depthTest={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Foreground head/neck/hands occlusion layer */}
      <mesh position={[0, 0, 1.8]} renderOrder={20}>
        <planeGeometry args={[viewport.width * 0.64, viewport.height * 0.64]} />
        <meshBasicMaterial
          ref={fgMatRef}
          map={fgTexture}
          transparent
          depthWrite={false}
          depthTest={false}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
