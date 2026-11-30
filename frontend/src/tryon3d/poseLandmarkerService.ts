/**
 * PoseLandmarkerService — @mediapipe/tasks-vision PoseLandmarker (VIDEO mode, GPU delegate)
 *
 * - Outputs One-Euro-filtered 2D normalized landmarks & 3D world landmarks
 * - Outputs segmentation mask for 2px-feathered head/neck/hands occlusion
 * - Holds the last valid pose for up to 10 frames if tracking drops
 * - Checks full body visibility (shoulders 11/12, hips 23/24, knees 25/26)
 */

import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { PoseLandmarkFilter, type FilteredLandmark } from './oneEuroFilter';

const MAX_HOLD_FRAMES = 10;

export interface PoseFrameData {
  fullBodyVisible: boolean;
  held: boolean;
  landmarks2D: FilteredLandmark[] | null;
  landmarks3D: FilteredLandmark[] | null;
  fps: number;
}

function isInFrame(lm?: { x: number; y: number; visibility?: number }): boolean {
  if (!lm) return false;
  return (
    (lm.visibility ?? 1.0) >= 0.45 &&
    lm.x >= 0.02 &&
    lm.x <= 0.98 &&
    lm.y >= 0.02 &&
    lm.y <= 0.98
  );
}

export class PoseLandmarkerService {
  private landmarker: PoseLandmarker | null = null;
  private filter2D = new PoseLandmarkFilter(33, { minCutoff: 1.4, beta: 0.05 });
  private filter3D = new PoseLandmarkFilter(33, { minCutoff: 1.2, beta: 0.04 });
  private lastValid: PoseFrameData | null = null;
  private missedFrames = 0;
  private lastVideoTime = -1;
  private frameCounter = 0;
  private fpsTimer = performance.now();
  public fps = 0;
  public ready = false;

  private maskCanvas = document.createElement('canvas');
  private maskCtx = this.maskCanvas.getContext('2d');

  async initialize(): Promise<boolean> {
    if (this.ready) return true;
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

    const createOptions = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
        delegate,
      },
      runningMode: 'VIDEO' as const,
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
      outputSegmentationMasks: true,
    });

    try {
      this.landmarker = await PoseLandmarker.createFromOptions(vision, createOptions('GPU'));
    } catch {
      this.landmarker = await PoseLandmarker.createFromOptions(vision, createOptions('CPU'));
    }

    this.ready = true;
    return true;
  }

  detectFrame(video: HTMLVideoElement): {
    pose: PoseFrameData | null;
    maskCanvas: HTMLCanvasElement | null;
  } {
    if (!this.ready || !this.landmarker || video.readyState < 2) {
      return { pose: this.lastValid, maskCanvas: null };
    }

    if (video.currentTime === this.lastVideoTime) {
      return { pose: this.lastValid, maskCanvas: this.maskCanvas };
    }
    this.lastVideoTime = video.currentTime;

    const now = performance.now();
    this.frameCounter += 1;
    if (now - this.fpsTimer >= 1000) {
      this.fps = Math.round((this.frameCounter * 1000) / (now - this.fpsTimer));
      this.frameCounter = 0;
      this.fpsTimer = now;
    }

    const result = this.landmarker.detectForVideo(video, now);
    const raw2D = result.landmarks?.[0];
    const raw3D = result.worldLandmarks?.[0];

    // Copy segmentation mask onto offscreen canvas for head/neck/hands occlusion
    let hasMask = false;
    const segMask = result.segmentationMasks?.[0];
    if (segMask) {
      const mw = segMask.width;
      const mh = segMask.height;
      if (this.maskCanvas.width !== mw || this.maskCanvas.height !== mh) {
        this.maskCanvas.width = mw;
        this.maskCanvas.height = mh;
      }
      if (this.maskCtx) {
        const floatData = segMask.getAsFloat32Array();
        const imgData = this.maskCtx.createImageData(mw, mh);
        const out = imgData.data;
        for (let i = 0; i < floatData.length; i++) {
          const a = Math.max(0, Math.min(255, Math.round(floatData[i] * 255)));
          const p = i * 4;
          out[p] = 255;
          out[p + 1] = 255;
          out[p + 2] = 255;
          out[p + 3] = a;
        }
        this.maskCtx.putImageData(imgData, 0, 0);
        hasMask = true;
      }
      segMask.close();
    }

    // Require shoulders (11,12), hips (23,24), and knees (25,26) in frame
    const fullBodyVisible = Boolean(
      raw2D &&
        raw3D &&
        isInFrame(raw2D[11]) &&
        isInFrame(raw2D[12]) &&
        isInFrame(raw2D[23]) &&
        isInFrame(raw2D[24]) &&
        isInFrame(raw2D[25]) &&
        isInFrame(raw2D[26])
    );

    if (!fullBodyVisible) {
      this.missedFrames += 1;
      if (this.lastValid && this.missedFrames <= MAX_HOLD_FRAMES) {
        return {
          pose: { ...this.lastValid, held: true, fps: this.fps },
          maskCanvas: hasMask ? this.maskCanvas : null,
        };
      }
      return {
        pose: {
          fullBodyVisible: false,
          held: false,
          landmarks2D: raw2D ? this.filter2D.filterAll(raw2D, now) : null,
          landmarks3D: raw3D ? this.filter3D.filterAll(raw3D, now) : null,
          fps: this.fps,
        },
        maskCanvas: hasMask ? this.maskCanvas : null,
      };
    }

    this.missedFrames = 0;
    const pose: PoseFrameData = {
      fullBodyVisible: true,
      held: false,
      landmarks2D: this.filter2D.filterAll(raw2D, now),
      landmarks3D: this.filter3D.filterAll(raw3D, now),
      fps: this.fps,
    };
    this.lastValid = pose;
    return { pose, maskCanvas: hasMask ? this.maskCanvas : null };
  }

  destroy(): void {
    this.ready = false;
    try {
      this.landmarker?.close();
    } catch {
      // Ignore cleanup error
    }
    this.landmarker = null;
    this.lastValid = null;
  }
}
