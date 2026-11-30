import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { DressSpec } from './catalog';
import { loadDressOrProcedural, type RiggedDressInstance } from './dressGenerator';
import type { PoseFrameData } from './poseLandmarkerService';

interface DressRigMeshProps {
  spec: DressSpec;
  poseRef: React.MutableRefObject<PoseFrameData | null>;
  mirrored?: boolean;
}

/**
 * Sets a bone's local quaternion so its rest-pose axis (-Y) aligns with a world-space direction.
 */
function rotateBoneTowardWorldDir(
  bone: THREE.Bone | undefined,
  worldDir: THREE.Vector3,
  restAxis: THREE.Vector3,
  alpha = 0.5
): void {
  if (!bone || worldDir.lengthSq() < 1e-6) return;
  const dir = worldDir.clone().normalize();
  const parentQuat = new THREE.Quaternion();
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parentQuat);
  }
  const targetWorldQuat = new THREE.Quaternion().setFromUnitVectors(restAxis, dir);
  const localQuat = parentQuat.clone().invert().multiply(targetWorldQuat);
  bone.quaternion.slerp(localQuat, alpha);
}

function DressRigMesh({ spec, poseRef, mirrored = true }: DressRigMeshProps) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const dressRef = useRef<RiggedDressInstance | null>(null);

  // Spring-damper state for skirt sway driven by hip velocity
  const prevHipPosRef = useRef(new THREE.Vector3());
  const skirtSwayRef = useRef({ x: 0, z: 0, vx: 0, vz: 0 });
  const restDown = useMemo(() => new THREE.Vector3(0, -1, 0), []);
  const tmpScale = useMemo(() => new THREE.Vector3(), []);

  // Load .glb if available, or generate procedural SkinnedMesh dress
  useEffect(() => {
    let cancelled = false;
    loadDressOrProcedural(spec).then((instance) => {
      if (cancelled) {
        instance.dispose();
        return;
      }
      if (dressRef.current) {
        groupRef.current?.remove(dressRef.current.root);
        dressRef.current.dispose();
      }
      dressRef.current = instance;
      groupRef.current?.add(instance.root);
    });
    return () => {
      cancelled = true;
    };
  }, [spec.id, spec.length, spec.flare, spec.sleeve, spec.neckline, spec.glbUrl]);

  // Instant color swatch update without rebuilding mesh
  useEffect(() => {
    if (dressRef.current) {
      dressRef.current.material.color.set(spec.color);
    }
  }, [spec.color]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    const dress = dressRef.current;
    const pose = poseRef.current;
    if (!group || !dress) return;

    if (!pose?.fullBodyVisible || !pose.landmarks2D || !pose.landmarks3D) {
      group.visible = false;
      return;
    }
    group.visible = true;

    const lm2 = pose.landmarks2D;
    const lm3 = pose.landmarks3D;

    // Helper: map normalized [0..1] 2D landmark to Three.js scene coordinates at z = 0
    const toSceneXY = (idx: number) => {
      const p = lm2[idx];
      const nx = mirrored ? 1 - p.x : p.x;
      return new THREE.Vector3(
        (nx - 0.5) * viewport.width,
        (0.5 - p.y) * viewport.height,
        0
      );
    };

    const ls2 = toSceneXY(11);
    const rs2 = toSceneXY(12);
    const lh2 = toSceneXY(23);
    const rh2 = toSceneXY(24);

    // Resolve screen-left vs screen-right
    const leftIs11 = ls2.x < rs2.x;
    const sLeft = leftIs11 ? ls2 : rs2;
    const sRight = leftIs11 ? rs2 : ls2;
    const hLeft = leftIs11 ? lh2 : rh2;
    const hRight = leftIs11 ? rh2 : lh2;

    const shoulderMid = sLeft.clone().add(sRight).multiplyScalar(0.5);
    const hipMid = hLeft.clone().add(hRight).multiplyScalar(0.5);

    const shoulderWidth = sLeft.distanceTo(sRight);
    const torsoLength = shoulderMid.distanceTo(hipMid);
    if (shoulderWidth < 0.05 || torsoLength < 0.05) return;

    // ── 1. ROOT (Hips) POSITION & SCALE FROM HIP CENTER + SHOULDER WIDTH / TORSO LENGTH ──
    group.position.lerp(hipMid, 0.55);
    const scaleX = shoulderWidth / 0.34;
    const scaleY = torsoLength / 0.44;
    group.scale.lerp(tmpScale.set(scaleX, scaleY, scaleX), 0.45);

    // ── 2. SPINE & CHEST ROTATION FROM HIP LINE + SHOULDER LINE ──
    const hipAngle = Math.atan2(hRight.y - hLeft.y, hRight.x - hLeft.x);
    const shoulderAngle = Math.atan2(sRight.y - sLeft.y, sRight.x - sLeft.x);
    const { bones } = dress;

    if (bones.Hips) {
      bones.Hips.rotation.set(0, 0, THREE.MathUtils.clamp(hipAngle, -0.35, 0.35));
    }
    if (bones.Spine) {
      const spineTilt = THREE.MathUtils.clamp((shoulderAngle - hipAngle) * 0.5, -0.3, 0.3);
      bones.Spine.rotation.set(0, 0, spineTilt);
    }
    if (bones.Chest) {
      const chestTilt = THREE.MathUtils.clamp((shoulderAngle - hipAngle) * 0.5, -0.3, 0.3);
      // Add subtle yaw from 3D world shoulder Z difference
      const wLs = lm3[11];
      const wRs = lm3[12];
      const yaw = THREE.MathUtils.clamp((wRs.z - wLs.z) * (mirrored ? -1.4 : 1.4), -0.45, 0.45);
      bones.Chest.rotation.set(0, yaw, chestTilt);
    }

    // ── 3. ARM BONE ROTATIONS (setFromUnitVectors FROM SHOULDER->ELBOW & ELBOW->WRIST) ──
    const getWorldDir = (fromIdx: number, toIdx: number) => {
      const a = lm3[fromIdx];
      const b = lm3[toIdx];
      if (!a || !b) return null;
      return new THREE.Vector3(
        (b.x - a.x) * (mirrored ? -1 : 1),
        -(b.y - a.y),
        -(b.z - a.z)
      );
    };

    const lUpperIdx: [number, number] = leftIs11 ? [11, 13] : [12, 14];
    const lForeIdx: [number, number] = leftIs11 ? [13, 15] : [14, 16];
    const rUpperIdx: [number, number] = leftIs11 ? [12, 14] : [11, 13];
    const rForeIdx: [number, number] = leftIs11 ? [14, 16] : [13, 15];

    const lUpperDir = getWorldDir(...lUpperIdx);
    const lForeDir = getWorldDir(...lForeIdx);
    const rUpperDir = getWorldDir(...rUpperIdx);
    const rForeDir = getWorldDir(...rForeIdx);

    if (lUpperDir) rotateBoneTowardWorldDir(bones.UpperArmL, lUpperDir, restDown);
    if (lForeDir) rotateBoneTowardWorldDir(bones.ForeArmL, lForeDir, restDown);
    if (rUpperDir) rotateBoneTowardWorldDir(bones.UpperArmR, rUpperDir, restDown);
    if (rForeDir) rotateBoneTowardWorldDir(bones.ForeArmR, rForeDir, restDown);

    // ── 4. SKIRT SECONDARY MOTION (SPRING-DAMPER DRIVEN BY HIP VELOCITY) ──
    const dt = Math.min(delta, 0.05);
    const hipVelX = (hipMid.x - prevHipPosRef.current.x) / Math.max(dt, 0.008);
    const hipVelY = (hipMid.y - prevHipPosRef.current.y) / Math.max(dt, 0.008);
    prevHipPosRef.current.copy(hipMid);

    const stiffness = 28.0;
    const damping = 5.2;
    const sway = skirtSwayRef.current;

    const targetSwayX = THREE.MathUtils.clamp(-hipVelX * 0.22, -0.45, 0.45);
    const targetSwayZ = THREE.MathUtils.clamp(hipVelY * 0.14, -0.25, 0.25);

    const ax = (targetSwayX - sway.x) * stiffness - sway.vx * damping;
    const az = (targetSwayZ - sway.z) * stiffness - sway.vz * damping;
    sway.vx += ax * dt;
    sway.vz += az * dt;
    sway.x += sway.vx * dt;
    sway.z += sway.vz * dt;

    [bones.SkirtL1, bones.SkirtL2, bones.SkirtL3].forEach((b, idx) => {
      if (b) b.rotation.set(sway.z * (0.35 + idx * 0.25), 0, sway.x * (0.4 + idx * 0.3));
    });
    [bones.SkirtR1, bones.SkirtR2, bones.SkirtR3].forEach((b, idx) => {
      if (b) b.rotation.set(sway.z * (0.35 + idx * 0.25), 0, sway.x * (0.4 + idx * 0.3));
    });
  });

  return <group ref={groupRef} />;
}

interface DressRigSceneProps {
  spec: DressSpec;
  poseRef: React.MutableRefObject<PoseFrameData | null>;
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>;
}

export default function DressRigScene({ spec, poseRef, canvasRef }: DressRigSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
      camera={{ position: [0, 0, 2.8], fov: 42 }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        if (canvasRef) canvasRef.current = gl.domElement;
      }}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 2,
      }}
    >
      {/* Ambient + single directional light with soft shadow */}
      <ambientLight intensity={0.85} color="#F6E6BE" />
      <directionalLight
        position={[1.6, 2.6, 3.0]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <DressRigMesh spec={spec} poseRef={poseRef} mirrored />

      {/* Transparent shadow receiver behind the dress for soft contact shadow */}
      <mesh position={[0, -0.35, -0.25]} receiveShadow>
        <planeGeometry args={[5, 5]} />
        <shadowMaterial transparent opacity={0.22} />
      </mesh>
    </Canvas>
  );
}
