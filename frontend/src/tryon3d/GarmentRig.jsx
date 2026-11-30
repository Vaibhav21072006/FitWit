/**
 * GarmentRig — Rigged 3D SkinnedMesh Garment driven by MediaPipe Pose 3D landmarks.
 *
 * Bone naming convention (shared by Blender .glb exports & built-in procedural fallback):
 *   Spine -> Chest
 *     ├── LeftShoulder  -> LeftUpperArm  -> LeftForeArm
 *     └── RightShoulder -> RightUpperArm -> RightForeArm
 *
 * - Attempts to load /models/<garmentId>.glb via GLTFLoader.
 * - If /models/<garmentId>.glb is not yet present, builds a procedural THREE.SkinnedMesh
 *   with the exact same skeleton & bone weights + woven fabric normal map so 3D try-on
 *   works immediately out-of-the-box.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const GARMENT_CATALOG_3D = [
  { id: 'shirt', label: 'Tailored Shirt', modelUrl: '/models/shirt.glb', color: '#F3EEE4', roughness: 0.72, torsoScaleY: 1.0 },
  { id: 'coat', label: 'Atelier Coat', modelUrl: '/models/coat.glb', color: '#3A3126', roughness: 0.85, torsoScaleY: 1.32 },
  { id: 'hoodie', label: 'Studio Hoodie', modelUrl: '/models/hoodie.glb', color: '#6C543C', roughness: 0.90, torsoScaleY: 1.06 },
];

/** Generate a subtle woven fabric normal map (CanvasTexture) */
function createFabricNormalMap() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const weaveX = Math.sin(x * 0.8) * 18;
      const weaveY = Math.cos(y * 0.8) * 18;
      img.data[idx] = 128 + weaveX;
      img.data[idx + 1] = 128 + weaveY;
      img.data[idx + 2] = 245;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

/**
 * Procedural SkinnedMesh builder using the exact Blender bone hierarchy.
 * Ensures sleeves bend smoothly at the shoulder and elbow joints.
 */
function buildProceduralSkinnedGarment(garmentConfig, normalMap) {
  const root = new THREE.Group();

  // Bone hierarchy (canonical unit height = 1.0 torso, 0.5 shoulder width)
  const spine = new THREE.Bone();
  spine.name = 'Spine';
  spine.position.set(0, -0.35, 0);

  const chest = new THREE.Bone();
  chest.name = 'Chest';
  chest.position.set(0, 0.45, 0);
  spine.add(chest);

  const leftShoulder = new THREE.Bone();
  leftShoulder.name = 'LeftShoulder';
  leftShoulder.position.set(-0.22, 0.18, 0);
  chest.add(leftShoulder);

  const leftUpperArm = new THREE.Bone();
  leftUpperArm.name = 'LeftUpperArm';
  leftUpperArm.position.set(-0.08, 0, 0);
  leftShoulder.add(leftUpperArm);

  const leftForeArm = new THREE.Bone();
  leftForeArm.name = 'LeftForeArm';
  leftForeArm.position.set(0, -0.32, 0);
  leftUpperArm.add(leftForeArm);

  const rightShoulder = new THREE.Bone();
  rightShoulder.name = 'RightShoulder';
  rightShoulder.position.set(0.22, 0.18, 0);
  chest.add(rightShoulder);

  const rightUpperArm = new THREE.Bone();
  rightUpperArm.name = 'RightUpperArm';
  rightUpperArm.position.set(0.08, 0, 0);
  rightShoulder.add(rightUpperArm);

  const rightForeArm = new THREE.Bone();
  rightForeArm.name = 'RightForeArm';
  rightForeArm.position.set(0, -0.32, 0);
  rightUpperArm.add(rightForeArm);

  const bones = [
    spine,         // 0
    chest,         // 1
    leftShoulder,  // 2
    leftUpperArm,  // 3
    leftForeArm,   // 4
    rightShoulder, // 5
    rightUpperArm, // 6
    rightForeArm,  // 7
  ];

  // Merge torso cylinder + left sleeve + right sleeve into a single SkinnedMesh
  const parts = [];
  const torsoH = 0.72 * (garmentConfig.torsoScaleY || 1.0);
  const torsoGeo = new THREE.CylinderGeometry(0.26, 0.24, torsoH, 20, 12, true);
  torsoGeo.translate(0, -torsoH * 0.08, 0);
  parts.push({ geo: torsoGeo, type: 'torso' });

  const makeSleeve = (sideSign, upperIdx, lowerIdx) => {
    const segLen = 0.60;
    const sleeveGeo = new THREE.CylinderGeometry(0.085, 0.068, segLen, 14, 12, true);
    // Align top of sleeve near shoulder x = sideSign * 0.30, y = 0.28 - segLen/2
    sleeveGeo.translate(sideSign * 0.30, 0.28 - segLen / 2, 0);
    parts.push({ geo: sleeveGeo, type: 'sleeve', upperIdx, lowerIdx });
  };
  makeSleeve(-1, 3, 4);
  makeSleeve(1, 6, 7);

  // Merge geometries manually with skinIndex / skinWeight attributes
  let totalVerts = 0;
  let totalIndices = 0;
  parts.forEach((p) => {
    totalVerts += p.geo.attributes.position.count;
    totalIndices += p.geo.index.count;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const skinIndices = new Uint16Array(totalVerts * 4);
  const skinWeights = new Float32Array(totalVerts * 4);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;

  parts.forEach(({ geo, type, upperIdx, lowerIdx }) => {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    const idx = geo.index;

    for (let i = 0; i < pos.count; i++) {
      const vi = vOffset + i;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      positions[vi * 3] = x;
      positions[vi * 3 + 1] = y;
      positions[vi * 3 + 2] = z;
      normals[vi * 3] = norm.getX(i);
      normals[vi * 3 + 1] = norm.getY(i);
      normals[vi * 3 + 2] = norm.getZ(i);
      uvs[vi * 2] = uv.getX(i);
      uvs[vi * 2 + 1] = uv.getY(i);

      if (type === 'torso') {
        // Blend between Spine (0) and Chest (1) vertically
        const t = THREE.MathUtils.clamp((y + 0.35) / 0.65, 0, 1);
        skinIndices[vi * 4] = 1;
        skinIndices[vi * 4 + 1] = 0;
        skinWeights[vi * 4] = t;
        skinWeights[vi * 4 + 1] = 1 - t;
      } else {
        // Sleeve: top -> upperArm bone, mid -> blend, bottom -> foreArm bone
        const armT = THREE.MathUtils.clamp((0.28 - y) / 0.60, 0, 1);
        if (armT < 0.45) {
          skinIndices[vi * 4] = upperIdx;
          skinWeights[vi * 4] = 1.0;
        } else if (armT < 0.65) {
          const blend = (armT - 0.45) / 0.20;
          skinIndices[vi * 4] = upperIdx;
          skinIndices[vi * 4 + 1] = lowerIdx;
          skinWeights[vi * 4] = 1 - blend;
          skinWeights[vi * 4 + 1] = blend;
        } else {
          skinIndices[vi * 4] = lowerIdx;
          skinWeights[vi * 4] = 1.0;
        }
      }
    }

    for (let i = 0; i < idx.count; i++) {
      indices[iOffset + i] = idx.getX(i) + vOffset;
    }

    vOffset += pos.count;
    iOffset += idx.count;
    geo.dispose();
  });

  const mergedGeo = new THREE.BufferGeometry();
  mergedGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  mergedGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  mergedGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  mergedGeo.setIndex(new THREE.BufferAttribute(indices, 1));

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(garmentConfig.color),
    roughness: garmentConfig.roughness,
    metalness: 0.05,
    normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    side: THREE.DoubleSide,
  });

  const skinnedMesh = new THREE.SkinnedMesh(mergedGeo, mat);
  skinnedMesh.castShadow = true;
  skinnedMesh.receiveShadow = true;
  skinnedMesh.frustumCulled = false;

  const skeleton = new THREE.Skeleton(bones);
  skinnedMesh.add(spine);
  skinnedMesh.bind(skeleton);
  root.add(skinnedMesh);

  return { root, bones: mapBonesByName(bones) };
}

function mapBonesByName(boneList) {
  const map = {};
  boneList.forEach((b) => {
    map[b.name] = b;
  });
  return map;
}

/**
 * Sets a bone's local quaternion so its rest-pose axis (default -Y) points along worldDir.
 */
function aimBoneWorldDirection(bone, worldDir, restAxis, slerpAlpha = 0.45) {
  if (!bone || worldDir.lengthSq() < 1e-6) return;
  const targetDir = worldDir.clone().normalize();
  const parentWorldQuat = new THREE.Quaternion();
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parentWorldQuat);
  }
  const worldQuat = new THREE.Quaternion().setFromUnitVectors(restAxis, targetDir);
  const localQuat = parentWorldQuat.clone().invert().multiply(worldQuat);
  bone.quaternion.slerp(localQuat, slerpAlpha);
}

export default function GarmentRig({
  garmentId = 'shirt',
  poseRef,
  mirrored = true,
}) {
  const { viewport } = useThree();
  const groupRef = useRef(null);
  const rigRef = useRef(null);
  const [rigVersion, setRigVersion] = useState(0);

  const normalMap = useMemo(() => createFabricNormalMap(), []);
  const garmentConfig = useMemo(
    () => GARMENT_CATALOG_3D.find((g) => g.id === garmentId) || GARMENT_CATALOG_3D[0],
    [garmentId]
  );

  // Load .glb (with automatic procedural SkinnedMesh fallback if .glb isn't exported yet)
  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();

    const mountRig = (rigObj) => {
      if (cancelled || !groupRef.current) return;
      while (groupRef.current.children.length > 0) {
        groupRef.current.remove(groupRef.current.children[0]);
      }
      groupRef.current.add(rigObj.root);
      rigRef.current = rigObj;
      setRigVersion((v) => v + 1);
    };

    loader.load(
      garmentConfig.modelUrl,
      (gltf) => {
        if (cancelled) return;
        const foundBones = [];
        gltf.scene.traverse((obj) => {
          if (obj.isBone) foundBones.push(obj);
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            if (obj.material) {
              obj.material.normalMap = obj.material.normalMap || normalMap;
              obj.material.needsUpdate = true;
            }
          }
        });
        mountRig({ root: gltf.scene, bones: mapBonesByName(foundBones) });
      },
      undefined,
      () => {
        // Fallback: procedural SkinnedMesh with identical bone hierarchy
        if (!cancelled) {
          mountRig(buildProceduralSkinnedGarment(garmentConfig, normalMap));
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [garmentConfig, normalMap, rigVersion === -1]);

  useEffect(() => {
    return () => normalMap.dispose();
  }, [normalMap]);

  // Pre-allocated vectors to avoid GC pressure in 60fps useFrame
  const restDown = useMemo(() => new THREE.Vector3(0, -1, 0), []);
  const tmpVecA = useMemo(() => new THREE.Vector3(), []);
  const tmpVecB = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const group = groupRef.current;
    const rig = rigRef.current;
    const pose = poseRef.current;
    if (!group || !rig) return;

    if (!pose?.upperBodyVisible || !pose.landmarks2D || !pose.landmarks3D) {
      group.visible = false;
      return;
    }
    group.visible = true;

    const lm2 = pose.landmarks2D;
    const lm3 = pose.landmarks3D;

    // Convert 2D normalized coordinates to Three.js world space on z = 0 plane
    const toSceneXY = (idx) => {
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
    const torsoCenter = shoulderMid.clone().add(hipMid).multiplyScalar(0.5);

    const shoulderWidth = sLeft.distanceTo(sRight);
    const torsoLength = shoulderMid.distanceTo(hipMid);
    if (shoulderWidth < 0.05 || torsoLength < 0.05) return;

    // 1. Torso position, rotation & scale
    group.position.lerp(torsoCenter, 0.5);
    const scaleX = shoulderWidth / 0.56;
    const scaleY = torsoLength / 0.62;
    const scaleZ = scaleX;
    group.scale.lerp(tmpVecA.set(scaleX, scaleY, scaleZ), 0.4);

    const shoulderAngle = Math.atan2(sRight.y - sLeft.y, sRight.x - sLeft.x);
    group.rotation.set(0, 0, THREE.MathUtils.clamp(shoulderAngle, -0.5, 0.5));

    // 2. Map 3D arm directions (using worldLandmarks for real Z depth!)
    const getWorldDir = (fromIdx, toIdx) => {
      const a = lm3[fromIdx];
      const b = lm3[toIdx];
      if (!a || !b) return null;
      const dx = (b.x - a.x) * (mirrored ? -1 : 1);
      const dy = -(b.y - a.y); // MediaPipe +Y is down -> Three.js +Y is up
      const dz = -(b.z - a.z);
      return tmpVecB.set(dx, dy, dz).clone();
    };

    const { bones } = rig;
    const lUpperIdx = leftIs11 ? [11, 13] : [12, 14];
    const lForeIdx = leftIs11 ? [13, 15] : [14, 16];
    const rUpperIdx = leftIs11 ? [12, 14] : [11, 13];
    const rForeIdx = leftIs11 ? [14, 16] : [13, 15];

    const lUpperDir = getWorldDir(...lUpperIdx);
    const lForeDir = getWorldDir(...lForeIdx);
    const rUpperDir = getWorldDir(...rUpperIdx);
    const rForeDir = getWorldDir(...rForeIdx);

    if (lUpperDir) aimBoneWorldDirection(bones.LeftUpperArm, lUpperDir, restDown);
    if (lForeDir) aimBoneWorldDirection(bones.LeftForeArm, lForeDir, restDown);
    if (rUpperDir) aimBoneWorldDirection(bones.RightUpperArm, rUpperDir, restDown);
    if (rForeDir) aimBoneWorldDirection(bones.RightForeArm, rForeDir, restDown);
  });

  return <group ref={groupRef} />;
}
