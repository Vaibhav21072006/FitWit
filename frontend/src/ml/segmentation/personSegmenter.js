/**
 * FitWit ML — Person Segmenter
 * Real ML-based person segmentation using MediaPipe Selfie Segmentation.
 * Separates the user's foreground body from background in real time.
 * Used for occlusion rendering (hands in front of garment) and clean HD compositing.
 */

export class PersonSegmenter {
  /**
   * @param {Object} options
   * @param {number} [options.modelSelection=1] — 0=general (faster), 1=landscape (more accurate)
   */
  constructor(options = {}) {
    this.modelSelection = options.modelSelection ?? 1;
    this._segmenter = null;
    this._ready = false;
    this._mask = null;       // Latest raw segmentation mask (ImageData)
    this._maskCanvas = null; // Offscreen canvas for mask rendering
    this._maskCtx = null;
    this._onMask = null;
  }

  get isReady() { return this._ready; }

  /** The latest binary foreground mask as an ImageData, or null. */
  get currentMask() { return this._mask; }

  /**
   * Load MediaPipe Selfie Segmentation model.
   * @returns {Promise<boolean>}
   */
  async initialize() {
    if (this._ready) return true;
    try {
      // Load MediaPipe Selfie Segmentation via CDN (most reliable approach)
      await this._injectScript('https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js');

      // Wait for SelfieSegmentation global to be available
      let waited = 0;
      while (typeof window.SelfieSegmentation === 'undefined' && waited < 8000) {
        await new Promise(r => setTimeout(r, 100));
        waited += 100;
      }

      if (typeof window.SelfieSegmentation === 'undefined') {
        throw new Error('SelfieSegmentation global not found after loading script');
      }

      this._segmenter = new window.SelfieSegmentation({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
      });

      this._segmenter.setOptions({
        modelSelection: this.modelSelection
      });

      this._segmenter.onResults((results) => this._handleResults(results));

      // Pre-create offscreen mask canvas
      this._maskCanvas = document.createElement('canvas');
      this._maskCtx = this._maskCanvas.getContext('2d');

      this._ready = true;
      return true;
    } catch (err) {
      console.error('[PersonSegmenter] Initialization failed:', err);
      return false;
    }
  }

  /**
   * Process a frame for segmentation.
   * Results arrive asynchronously via the callback set with `onMask()`.
   * @param {HTMLVideoElement|HTMLCanvasElement} frame
   */
  async segment(frame) {
    if (!this._ready || !this._segmenter) return;
    if (frame instanceof HTMLVideoElement && frame.readyState < 2) return;
    try {
      await this._segmenter.send({ image: frame });
    } catch (_) {
      // Transient frame skip
    }
  }

  /**
   * Set callback to receive new segmentation masks.
   * Callback: (maskCanvas: HTMLCanvasElement) => void
   * The maskCanvas contains greyscale foreground confidence (white=person, black=background).
   * @param {Function} cb
   */
  onMask(cb) {
    this._onMask = cb;
  }

  /**
   * Apply the current segmentation mask to a canvas context.
   * Pixels classified as background are made transparent.
   * Use this to composite user over custom backgrounds.
   * 
   * @param {CanvasRenderingContext2D} ctx — destination canvas context
   * @param {HTMLVideoElement} videoFrame — source camera frame
   * @param {number} w — canvas width
   * @param {number} h — canvas height
   * @param {number} [edgeSoftness=8] — pixels of feathering at mask edge
   */
  applyForegroundMask(ctx, videoFrame, w, h, edgeSoftness = 8) {
    if (!this._mask || !this._maskCanvas) return false;

    // Draw the original video frame
    ctx.save();
    ctx.drawImage(videoFrame, 0, 0, w, h);

    // Use mask to cut out background: destination-in compositing
    // Scale mask to canvas size
    ctx.globalCompositeOperation = 'destination-in';
    ctx.filter = edgeSoftness > 0 ? `blur(${edgeSoftness}px)` : 'none';
    ctx.drawImage(this._maskCanvas, 0, 0, w, h);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    return true;
  }

  /**
   * Draw the foreground-only video onto ctx, leaving background transparent.
   * Returns an ImageData you can use for further compositing.
   * 
   * @param {HTMLVideoElement} video
   * @param {number} w
   * @param {number} h
   * @returns {HTMLCanvasElement|null} — canvas with isolated person (RGBA)
   */
  getPersonCanvas(video, w, h) {
    if (!this._mask || !this._maskCanvas) return null;

    // Temporary canvas for isolated person
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = w;
    tempCanvas.height = h;
    const tempCtx = tempCanvas.getContext('2d');

    // Draw mirrored video
    tempCtx.save();
    tempCtx.translate(w, 0);
    tempCtx.scale(-1, 1);
    tempCtx.drawImage(video, 0, 0, w, h);
    tempCtx.restore();

    // Apply mask: keep only foreground
    tempCtx.globalCompositeOperation = 'destination-in';
    tempCtx.filter = 'blur(4px)';
    tempCtx.drawImage(this._maskCanvas, 0, 0, w, h);
    tempCtx.filter = 'none';
    tempCtx.globalCompositeOperation = 'source-over';

    return tempCanvas;
  }

  destroy() {
    this._ready = false;
    if (this._segmenter) {
      try { this._segmenter.close(); } catch (_) {}
      this._segmenter = null;
    }
    this._mask = null;
    this._maskCanvas = null;
    this._maskCtx = null;
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  _handleResults(results) {
    if (!results?.segmentationMask) return;

    // segmentationMask is an HTMLCanvasElement from MediaPipe
    // White pixels = foreground (person), dark = background
    // We store this canvas so we can use it for compositing
    const maskSrc = results.segmentationMask;

    // Resize mask canvas to match source
    this._maskCanvas.width = maskSrc.width;
    this._maskCanvas.height = maskSrc.height;
    this._maskCtx.drawImage(maskSrc, 0, 0);

    this._mask = maskSrc;

    if (this._onMask) {
      this._onMask(this._maskCanvas);
    }
  }

  _injectScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
}
