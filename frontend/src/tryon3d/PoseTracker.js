/**
 * PoseTracker — Real-time MediaPipe Pose (2D + 3D worldLandmarks) + Selfie Segmentation
 *
 * Features:
 *  - Outputs One-Euro-filtered 2D normalized landmarks & 3D world landmarks (meters)
 *  - Outputs Selfie Segmentation foreground mask canvas for head/neck/hands occlusion
 *  - Graceful missing-landmark handling: holds last valid pose for up to 8 frames
 *  - Validates full upper-body visibility (both shoulders + both hips in frame)
 */

import { PoseLandmarkFilter } from './oneEuroFilter';

const MAX_GRACE_FRAMES = 8;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function isLandmarkInFrame(lm) {
  if (!lm) return false;
  return (
    (lm.visibility ?? 1.0) >= 0.45 &&
    lm.x >= 0.02 &&
    lm.x <= 0.98 &&
    lm.y >= 0.02 &&
    lm.y <= 0.98
  );
}

export class PoseTracker {
  constructor({ onPose, onMask, onStatus } = {}) {
    this.onPose = onPose;
    this.onMask = onMask;
    this.onStatus = onStatus;

    this.pose = null;
    this.segmenter = null;
    this.ready = false;

    this.filter2D = new PoseLandmarkFilter(33, { minCutoff: 1.4, beta: 0.05 });
    this.filter3D = new PoseLandmarkFilter(33, { minCutoff: 1.2, beta: 0.04 });

    this.lastValidResult = null;
    this.missedFrames = 0;

    this._poseBusy = false;
    this._segBusy = false;
    this._frameCount = 0;
    this._fpsTimer = performance.now();
    this.fps = 0;

    this._maskCanvas = document.createElement('canvas');
    this._maskCtx = this._maskCanvas.getContext('2d');
  }

  async initialize() {
    if (this.ready) return true;
    this.onStatus?.('LOADING_MODELS');

    await Promise.all([
      loadScriptOnce('https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js'),
      loadScriptOnce('https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js'),
    ]);

    const PoseClass = window.Pose;
    const SegClass = window.SelfieSegmentation;
    if (!PoseClass || !SegClass) {
      this.onStatus?.('ERROR');
      return false;
    }

    this.pose = new PoseClass({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });
    this.pose.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      enableSegmentation: false,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    this.pose.onResults((res) => this._handlePoseResults(res));

    this.segmenter = new SegClass({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`,
    });
    this.segmenter.setOptions({ modelSelection: 1 });
    this.segmenter.onResults((res) => this._handleSegResults(res));

    this.ready = true;
    this.onStatus?.('READY');
    return true;
  }

  async processFrame(video) {
    if (!this.ready || !video || video.readyState < 2) return;

    this._frameCount += 1;
    const now = performance.now();
    if (now - this._fpsTimer >= 1000) {
      this.fps = Math.round((this._frameCount * 1000) / (now - this._fpsTimer));
      this._frameCount = 0;
      this._fpsTimer = now;
    }

    if (!this._poseBusy && this.pose) {
      this._poseBusy = true;
      this.pose.send({ image: video }).catch(() => {}).finally(() => {
        this._poseBusy = false;
      });
    }

    if (!this._segBusy && this.segmenter) {
      this._segBusy = true;
      this.segmenter.send({ image: video }).catch(() => {}).finally(() => {
        this._segBusy = false;
      });
    }
  }

  _handlePoseResults(results) {
    const raw2D = results?.poseLandmarks;
    const raw3D = results?.poseWorldLandmarks;

    const hasUpperBody =
      raw2D &&
      raw3D &&
      isLandmarkInFrame(raw2D[11]) &&
      isLandmarkInFrame(raw2D[12]);

    if (!hasUpperBody) {
      this.missedFrames += 1;
      // Hold last valid pose for a few grace frames to prevent flicker
      if (this.lastValidResult && this.missedFrames <= MAX_GRACE_FRAMES) {
        this.onPose?.({
          ...this.lastValidResult,
          held: true,
          fps: this.fps,
        });
        return;
      }
      this.onPose?.({
        upperBodyVisible: false,
        landmarks2D: raw2D || null,
        landmarks3D: raw3D || null,
        fps: this.fps,
      });
      return;
    }

    this.missedFrames = 0;
    const ts = performance.now();
    const landmarks2D = this.filter2D.filterAll(raw2D, ts);
    const landmarks3D = this.filter3D.filterAll(raw3D, ts);

    const payload = {
      upperBodyVisible: true,
      held: false,
      landmarks2D,
      landmarks3D,
      fps: this.fps,
    };
    this.lastValidResult = payload;
    this.onPose?.(payload);
  }

  _handleSegResults(results) {
    const segMask = results?.segmentationMask;
    if (!segMask) return;
    const w = segMask.width || 640;
    const h = segMask.height || 480;
    if (this._maskCanvas.width !== w || this._maskCanvas.height !== h) {
      this._maskCanvas.width = w;
      this._maskCanvas.height = h;
    }
    this._maskCtx.clearRect(0, 0, w, h);
    this._maskCtx.drawImage(segMask, 0, 0, w, h);
    this.onMask?.(this._maskCanvas);
  }

  destroy() {
    this.ready = false;
    try { this.pose?.close(); } catch (_) {}
    try { this.segmenter?.close(); } catch (_) {}
    this.pose = null;
    this.segmenter = null;
    this.lastValidResult = null;
  }
}
