/**
 * FitWit Real-Time Pose Engine (Orchestrator)
 * Wraps the ML PoseDetector with video streaming lifecycle management.
 * Now delegates all ML logic to /ml/pose/poseDetector.js
 */

import { PoseDetector } from '../ml/pose/poseDetector';

export class RealtimePoseEngine {
  constructor(onBodyTransformCallback, onStateChangeCallback) {
    this.onBodyTransform = onBodyTransformCallback;
    this.onStateChange = onStateChangeCallback;

    this._detector = new PoseDetector({
      smoothingAlpha: 0.55,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    this.currentState = 'INITIALIZING';
    this.isInitialized = false;
  }

  setState(state, detail = '') {
    if (this.currentState !== state) {
      this.currentState = state;
      if (this.onStateChange) this.onStateChange(state, detail);
    }
  }

  async initialize() {
    this.setState('INITIALIZING', 'Loading MediaPipe Pose Model...');
    try {
      const ok = await this._detector.initialize();
      if (!ok) throw new Error('PoseDetector.initialize() returned false');

      this._detector.onResults((result) => {
        if (!result) {
          this.setState('TRACKING_LOST', 'Step into the frame');
          if (this.onBodyTransform) this.onBodyTransform(null, this._detector.fps);
          return;
        }
        this.setState('TRACKING', 'Body Detected · Real-Time AR Active');
        if (this.onBodyTransform) {
          this.onBodyTransform({
            ...result.bodyTransform,
            landmarks: result.landmarks
          }, result.fps);
        }
      });

      this.isInitialized = true;
      this.setState('DETECTING_PERSON', 'Stand in frame to begin tracking');
      return true;
    } catch (err) {
      console.error('[RealtimePoseEngine] Init error:', err);
      this.setState('ERROR', 'Pose model initialization failed');
      return false;
    }
  }

  async sendFrame(video) {
    if (!this.isInitialized) return;
    await this._detector.detect(video);
  }

  get currentFps() {
    return this._detector.fps;
  }

  destroy() {
    this._detector.destroy();
    this.isInitialized = false;
  }
}
