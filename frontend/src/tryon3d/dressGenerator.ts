import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { DressLength, DressSpec } from './catalog';

export type DressBoneMap = {
  Hips?: THREE.Bone;
  Spine?: THREE.Bone;
  Chest?: THREE.Bone;
  ShoulderL?: THREE.Bone;
  UpperArmL?: THREE.Bone;
  ForeArmL?: THREE.Bone;
  ShoulderR?: THREE.Bone;
  UpperArmR?: THREE.Bone;
  ForeArmR?: THREE.Bone;
  SkirtL1?: THREE.Bone;
  SkirtL2?: THREE.Bone;
  SkirtL3?: THREE.Bone;
  SkirtR1?: THREE.Bone;
  SkirtR2?: THREE.Bone;
  SkirtR3?: THREE.Bone;
  [key: string]: THREE.Bone | undefined;
};

export interface RiggedDressInstance {
  mesh: THREE.SkinnedMesh;
  root: THREE.Group;
  bones: DressBoneMap;
  material: THREE.MeshStandardMaterial;
  dispose: () => void;
}

const LENGTH_HEM_Y: Record<DressLength, number> = {
  mini: -0.24,
  knee: -0.44,
  midi: -0.66,
  maxi: -0.92,
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

let sharedNormalMap: THREE.CanvasTexture | null = null;
export function getFabricNormalMap(): THREE.CanvasTexture {
  if (sharedNormalMap) return sharedNormalMap;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const wx = Math.sin(x * 0.9) * 16;
      const wy = Math.cos(y * 0.9) * 16;
      img.data[idx] = 128 + wx;
      img.data[idx + 1] = 128 + wy;
      img.data[idx + 2] = 246;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  sharedNormalMap = tex;
  return tex;
}

/**
 * Generates a rigged THREE.SkinnedMesh dress in code with 48 radial x 60 vertical lathe rings,
 * neckline sculpting, optional tapered sleeves, and smoothstep-blended skin weights.
 */
export function generateDress(params: DressSpec): RiggedDressInstance {
  const root = new THREE.Group();

  // ── 1. Build Skeleton matching exact bone naming convention ──
  // 0: Hips (root at y = 0)
  const hips = new THREE.Bone();
  hips.name = 'Hips';
  hips.position.set(0, 0, 0);

  // 1: Spine
  const spine = new THREE.Bone();
  spine.name = 'Spine';
  spine.position.set(0, 0.16, 0);
  hips.add(spine);

  // 2: Chest
  const chest = new THREE.Bone();
  chest.name = 'Chest';
  chest.position.set(0, 0.22, 0);
  spine.add(chest);

  // 3..5: Left Arm chain
  const shoulderL = new THREE.Bone();
  shoulderL.name = 'ShoulderL';
  shoulderL.position.set(-0.14, 0.10, 0);
  chest.add(shoulderL);

  const upperArmL = new THREE.Bone();
  upperArmL.name = 'UpperArmL';
  upperArmL.position.set(-0.07, 0, 0);
  shoulderL.add(upperArmL);

  const foreArmL = new THREE.Bone();
  foreArmL.name = 'ForeArmL';
  foreArmL.position.set(0, -0.26, 0);
  upperArmL.add(foreArmL);

  // 6..8: Right Arm chain
  const shoulderR = new THREE.Bone();
  shoulderR.name = 'ShoulderR';
  shoulderR.position.set(0.14, 0.10, 0);
  chest.add(shoulderR);

  const upperArmR = new THREE.Bone();
  upperArmR.name = 'UpperArmR';
  upperArmR.position.set(0.07, 0, 0);
  shoulderR.add(upperArmR);

  const foreArmR = new THREE.Bone();
  foreArmR.name = 'ForeArmR';
  foreArmR.position.set(0, -0.26, 0);
  upperArmR.add(foreArmR);

  // 9..11: Left Skirt secondary-motion chain
  const skirtL1 = new THREE.Bone();
  skirtL1.name = 'SkirtL1';
  skirtL1.position.set(-0.08, -0.05, 0);
  hips.add(skirtL1);

  const skirtL2 = new THREE.Bone();
  skirtL2.name = 'SkirtL2';
  skirtL2.position.set(0, -0.24, 0);
  skirtL1.add(skirtL2);

  const skirtL3 = new THREE.Bone();
  skirtL3.name = 'SkirtL3';
  skirtL3.position.set(0, -0.28, 0);
  skirtL2.add(skirtL3);

  // 12..14: Right Skirt secondary-motion chain
  const skirtR1 = new THREE.Bone();
  skirtR1.name = 'SkirtR1';
  skirtR1.position.set(0.08, -0.05, 0);
  hips.add(skirtR1);

  const skirtR2 = new THREE.Bone();
  skirtR2.name = 'SkirtR2';
  skirtR2.position.set(0, -0.24, 0);
  skirtR1.add(skirtR2);

  const skirtR3 = new THREE.Bone();
  skirtR3.name = 'SkirtR3';
  skirtR3.position.set(0, -0.28, 0);
  skirtR2.add(skirtR3);

  const boneList: THREE.Bone[] = [
    hips,       // 0
    spine,      // 1
    chest,      // 2
    shoulderL,  // 3
    upperArmL,  // 4
    foreArmL,   // 5
    shoulderR,  // 6
    upperArmR,  // 7
    foreArmR,   // 8
    skirtL1,    // 9
    skirtL2,    // 10
    skirtL3,    // 11
    skirtR1,    // 12
    skirtR2,    // 13
    skirtR3,    // 14
  ];

  // ── 2. Lathe Body Tube (48 radial x 60 vertical rings) ──
  const radialSegs = 48;
  const verticalSegs = 60;
  const topY = 0.46;
  const hemY = LENGTH_HEM_Y[params.length] ?? -0.66;
  const totalH = topY - hemY;

  const positions: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  // Radius profile function: neckline -> bust -> waist -> hip -> flared hem
  const radiusProfile = (y: number, theta: number): { rx: number; rz: number; yDrop: number } => {
    const bustY = 0.32;
    const waistY = 0.16;
    const hipY = 0.0;

    let rx = 0.175;
    if (y >= bustY) {
      const t = (y - bustY) / (topY - bustY);
      rx = THREE.MathUtils.lerp(0.188, 0.155, t);
    } else if (y >= waistY) {
      const t = (y - waistY) / (bustY - waistY);
      rx = THREE.MathUtils.lerp(0.145, 0.188, smoothstep(0, 1, t));
    } else if (y >= hipY) {
      const t = (y - hipY) / (waistY - hipY);
      rx = THREE.MathUtils.lerp(0.195, 0.145, smoothstep(0, 1, t));
    } else {
      const skirtT = THREE.MathUtils.clamp((hipY - y) / Math.max(0.1, hipY - hemY), 0, 1);
      const flareGrow = params.flare * 0.28 * Math.pow(skirtT, 1.15);
      const pleat = 1 + 0.035 * params.flare * Math.sin(theta * 8) * skirtT;
      rx = (0.195 + flareGrow) * pleat;
    }

    // Elliptical torso depth (flattened front-to-back at bust/waist, rounder at hem)
    const skirtFactor = y < 0 ? smoothstep(0, -0.3, y) : 0;
    const rz = rx * THREE.MathUtils.lerp(0.68, 0.88, skirtFactor);

    // Sculpt front neckline on the upper chest rings (front faces +Z => sin(theta) > 0)
    let yDrop = 0;
    const frontness = Math.max(0, Math.sin(theta));
    const topBlend = smoothstep(0.30, topY, y);
    if (frontness > 0.15 && topBlend > 0) {
      const centerFront = Math.pow(frontness, 1.6);
      if (params.neckline === 'v') yDrop = 0.15 * centerFront * topBlend;
      else if (params.neckline === 'scoop') yDrop = 0.11 * centerFront * topBlend;
      else if (params.neckline === 'square') yDrop = (frontness > 0.55 ? 0.095 : 0.01) * topBlend;
      else if (params.neckline === 'round') yDrop = 0.065 * centerFront * topBlend;
      else if (params.neckline === 'collar') yDrop = 0.04 * centerFront * topBlend;
    }

    return { rx, rz, yDrop };
  };

  const bodyCols = radialSegs + 1;
  for (let iy = 0; iy <= verticalSegs; iy++) {
    const v = iy / verticalSegs; // 0 at top, 1 at hem
    const baseY = THREE.MathUtils.lerp(topY, hemY, v);

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const { rx, rz, yDrop } = radiusProfile(baseY, theta);
      const x = Math.cos(theta) * rx;
      const z = Math.sin(theta) * rz;
      const y = baseY - yDrop;

      positions.push(x, y, z);
      uvs.push(u * 2, v * 2);

      // Assign smoothstep skin weights by ring height & left/right side
      const isLeft = x < 0;
      const sideBlend = smoothstep(-0.04, 0.04, x); // 0 = left, 1 = right
      if (y >= 0.28) {
        const wChest = smoothstep(0.18, 0.36, y);
        skinIndices.push(2, 1, 0, 0);
        skinWeights.push(wChest, 1 - wChest, 0, 0);
      } else if (y >= 0.05) {
        const wSpine = smoothstep(0.02, 0.22, y);
        skinIndices.push(1, 0, 0, 0);
        skinWeights.push(wSpine, 1 - wSpine, 0, 0);
      } else if (y >= -0.08) {
        skinIndices.push(0, isLeft ? 9 : 12, 0, 0);
        const wSkirt = smoothstep(0.02, -0.08, y) * 0.45;
        skinWeights.push(1 - wSkirt, wSkirt, 0, 0);
      } else {
        // Skirt chains L1..L3 (9,10,11) & R1..R3 (12,13,14)
        const d = THREE.MathUtils.clamp((0 - y) / Math.max(0.2, -hemY), 0, 1);
        const l1 = 9, l2 = 10, l3 = 11;
        const r1 = 12, r2 = 13, r3 = 14;
        if (d < 0.5) {
          const t = smoothstep(0, 0.5, d);
          skinIndices.push(l1, l2, r1, r2);
          skinWeights.push(
            (1 - t) * (1 - sideBlend),
            t * (1 - sideBlend),
            (1 - t) * sideBlend,
            t * sideBlend
          );
        } else {
          const t = smoothstep(0.5, 1.0, d);
          skinIndices.push(l2, l3, r2, r3);
          skinWeights.push(
            (1 - t) * (1 - sideBlend),
            t * (1 - sideBlend),
            (1 - t) * sideBlend,
            t * sideBlend
          );
        }
      }
    }
  }

  for (let iy = 0; iy < verticalSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * bodyCols + ix;
      const b = a + 1;
      const c = (iy + 1) * bodyCols + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // ── 3. Tapered Sleeves (when sleeve !== 'none') ──
  if (params.sleeve !== 'none') {
    const sleeveLen = params.sleeve === 'short' ? 0.20 : 0.49;
    const sleeveRings = params.sleeve === 'short' ? 12 : 24;
    const sleeveRad = 18;

    const addSleeve = (sideSign: -1 | 1, upperIdx: number, foreIdx: number) => {
      const startVertex = positions.length / 3;
      const shoulderX = sideSign * 0.21;
      const shoulderY = 0.42;

      for (let iy = 0; iy <= sleeveRings; iy++) {
        const t = iy / sleeveRings; // 0 at shoulder, 1 at cuff
        const dist = t * sleeveLen;
        const r = THREE.MathUtils.lerp(0.068, params.sleeve === 'short' ? 0.056 : 0.044, t);
        const y = shoulderY - dist;

        for (let ix = 0; ix <= sleeveRad; ix++) {
          const u = ix / sleeveRad;
          const theta = u * Math.PI * 2;
          const x = shoulderX + Math.cos(theta) * r;
          const z = Math.sin(theta) * r;

          positions.push(x, y, z);
          uvs.push(u, t);

          if (params.sleeve === 'short') {
            const wUpper = smoothstep(0.0, 0.08, dist);
            skinIndices.push(upperIdx, 2, 0, 0);
            skinWeights.push(wUpper, 1 - wUpper, 0, 0);
          } else {
            // Blend Chest -> UpperArm -> ForeArm smoothly across shoulder & elbow (dist ~0.26)
            if (dist < 0.08) {
              const wUpper = smoothstep(0, 0.08, dist);
              skinIndices.push(upperIdx, 2, 0, 0);
              skinWeights.push(wUpper, 1 - wUpper, 0, 0);
            } else if (dist < 0.20) {
              skinIndices.push(upperIdx, 0, 0, 0);
              skinWeights.push(1, 0, 0, 0);
            } else if (dist < 0.32) {
              const wFore = smoothstep(0.20, 0.32, dist);
              skinIndices.push(foreIdx, upperIdx, 0, 0);
              skinWeights.push(wFore, 1 - wFore, 0, 0);
            } else {
              skinIndices.push(foreIdx, 0, 0, 0);
              skinWeights.push(1, 0, 0, 0);
            }
          }
        }
      }

      const cols = sleeveRad + 1;
      for (let iy = 0; iy < sleeveRings; iy++) {
        for (let ix = 0; ix < sleeveRad; ix++) {
          const a = startVertex + iy * cols + ix;
          const b = a + 1;
          const c = startVertex + (iy + 1) * cols + ix;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    };

    addSleeve(-1, 4, 5); // Left sleeve: UpperArmL (4) -> ForeArmL (5)
    addSleeve(1, 7, 8);  // Right sleeve: UpperArmR (7) -> ForeArmR (8)
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.color),
    roughness: 0.78,
    metalness: 0.06,
    normalMap: getFabricNormalMap(),
    normalScale: new THREE.Vector2(0.45, 0.45),
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const skeleton = new THREE.Skeleton(boneList);
  mesh.add(hips);
  mesh.bind(skeleton);
  root.add(mesh);

  const bones: DressBoneMap = {};
  boneList.forEach((b) => {
    bones[b.name] = b;
  });

  return {
    mesh,
    root,
    bones,
    material,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Attempts to load public/garments/<id>.glb if present; otherwise generates the dress procedurally.
 */
export async function loadDressOrProcedural(spec: DressSpec): Promise<RiggedDressInstance> {
  const url = spec.glbUrl || `/garments/${spec.id}.glb`;
  try {
    const head = await fetch(url, { method: 'HEAD' });
    const contentType = head.headers.get('content-type') || '';
    if (head.ok && !contentType.includes('text/html')) {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(url);
      const bones: DressBoneMap = {};
      let firstMesh: THREE.SkinnedMesh | null = null;
      let firstMat: THREE.MeshStandardMaterial | null = null;

      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Bone).isBone) {
          bones[obj.name] = obj as THREE.Bone;
        }
        if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
          const sm = obj as THREE.SkinnedMesh;
          sm.castShadow = true;
          sm.receiveShadow = true;
          sm.frustumCulled = false;
          if (!firstMesh) firstMesh = sm;
          if (sm.material instanceof THREE.MeshStandardMaterial) {
            sm.material.color.set(spec.color);
            sm.material.normalMap = sm.material.normalMap || getFabricNormalMap();
            sm.material.needsUpdate = true;
            if (!firstMat) firstMat = sm.material;
          }
        }
      });

      if (firstMesh && firstMat) {
        return {
          mesh: firstMesh,
          root: gltf.scene,
          bones,
          material: firstMat,
          dispose: () => {
            gltf.scene.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                (obj as THREE.Mesh).geometry?.dispose();
              }
            });
          },
        };
      }
    }
  } catch {
    // Fallback to procedural dress generator
  }

  return generateDress(spec);
}
