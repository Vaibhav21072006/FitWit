# FitWit 3D AI Virtual Try-On (`src/tryon3d/`)

Real-time 3D virtual try-on built with **React + TypeScript + Three.js / React Three Fiber + `@mediapipe/tasks-vision` PoseLandmarker**. Zero backend or external 3D assets required — all 6 sample dresses are procedurally generated as `THREE.SkinnedMesh` rigs in code, with automatic `.glb` loading when custom models are placed in `public/garments/`.

## Structure
- `catalog.ts` — `SAMPLE_CATALOG` (6 dresses), colour swatches, and `garments.json` manifest loader.
- `dressGenerator.ts` — `generateDress(params)` procedural lathe-tube `SkinnedMesh` generator (`48` radial × `60` vertical rings, necklines, tapered sleeves, smoothstep skin weights, procedural fabric normal map) + `loadDressOrProcedural()`.
- `dressThumbnails.ts` — Offscreen Three.js renderer generating thumbnail previews for the bottom carousel.
- `oneEuroFilter.ts` — One Euro adaptive low-pass filter for 2D & 3D landmarks.
- `poseLandmarkerService.ts` — `@mediapipe/tasks-vision` `PoseLandmarker` (`VIDEO` mode, GPU delegate, `outputSegmentationMasks: true`, 10-frame pose hold).
- `DressRigScene.tsx` — Transparent R3F `<Canvas>` driving `Hips`, `Spine`, `Chest`, `UpperArmL/R`, `ForeArmL/R`, and spring-damper `SkirtL1..3` / `SkirtR1..3` bones from landmarks.
- `FitWitDressTryOn.tsx` — Full-screen mirrored webcam, 3D canvas, 2px-feathered head/neck/hands occlusion canvas, FPS counter, Screenshot button, colour swatches, catalog carousel, and `"Step back, full body must be visible"` guide.

## Bone Naming Convention
Any `.glb` placed at `public/garments/<id>.glb` must use these exact bone names:
`Hips`, `Spine`, `Chest`, `ShoulderL`, `UpperArmL`, `ForeArmL`, `ShoulderR`, `UpperArmR`, `ForeArmR`, `SkirtL1`, `SkirtL2`, `SkirtL3`, `SkirtR1`, `SkirtR2`, `SkirtR3`.

## Manifest (`public/garments/garments.json`)
Add entries with `id`, `name`, `length` (`mini | knee | midi | maxi`), `flare`, `sleeve` (`none | short | long`), `neckline` (`scoop | v | round | collar | square`), `color`, and optional `glbUrl`.
