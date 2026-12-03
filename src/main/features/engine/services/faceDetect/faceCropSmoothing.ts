/**
 * File: faceCropSmoothing.ts
 * Path: src/main/features/engine/services/faceDetect/faceCropSmoothing.ts
 * Description: Auto-edit phase 1 item 6: turns raw, per-frame face-position samples (from
 *   frameSampler.ts, which runs the YuNet detector via onnxruntime-node) into a smoothed,
 *   clamped set of vertical-crop keyframes. Deliberately detector-agnostic in its own math
 *   (only needs a face CENTER as a fraction of the source frame, 0-1, not pixels) — it was
 *   built and tested before the detector was picked, and lives in the main process (not
 *   renderer, where it first landed in PR #360) because both frame-sampling and detection
 *   only ever run there; the renderer only ever receives the finished CropKeyframe[].
 */

export interface FaceSample {
  /** Seconds from the clip's own start. */
  t: number;
  /** Face center as a fraction of the source frame's width/height, 0-1. */
  x: number;
  y: number;
}

export interface CropKeyframe {
  t: number;
  /** The crop box's own center, already clamped so the box never runs off the source frame. */
  x: number;
  y: number;
}

export interface SmoothFaceTrackOptions {
  /** Source frame's own width/height (pixels) — needed to clamp the crop box to the frame. */
  sourceWidth: number;
  sourceHeight: number;
  /** The vertical crop's own aspect, width/height (e.g. 1080/1920). */
  cropAspect: number;
  /**
   * Exponential smoothing factor, 0-1. Lower = smoother/slower to follow a cut; higher =
   * snappier but jitterier. 0.15 roughly halves a jump every ~4-5 samples at 30fps.
   */
  smoothing?: number;
  /** The crop center may move at most this many frame-widths per second (caps whip-pans). */
  maxSpeed?: number;
}

const DEFAULT_SMOOTHING = 0.15;
const DEFAULT_MAX_SPEED = 0.6; // frame-widths/second

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * The crop box's own size as a fraction of the source frame, given the crop's aspect. A crop
 * narrower than the source (the usual vertical-in-landscape case) fills the source's height; a
 * crop as wide as the source (or wider) fills its width instead. Shared with verticalCropRender.ts
 * so the render's pixel crop box matches exactly what this smoothing clamped the center into.
 */
export function cropBoxFraction(sourceWidth: number, sourceHeight: number, cropAspect: number): { widthFrac: number; heightFrac: number } {
  const sourceAspect = sourceWidth / sourceHeight;
  const widthFrac = cropAspect <= sourceAspect ? (cropAspect * sourceHeight) / sourceWidth : 1;
  const heightFrac = cropAspect <= sourceAspect ? 1 : sourceWidth / cropAspect / sourceHeight;
  return { widthFrac, heightFrac };
}

/**
 * How far the crop box's own center may move from each frame edge, as a fraction of the
 * source frame, given the crop box's own size within it. A crop narrower than the source
 * (the usual vertical-in-landscape case) needs this; a crop as wide as the source leaves
 * no room to pan and clamps to the middle.
 */
function centerBounds(sourceWidth: number, sourceHeight: number, cropAspect: number): { minX: number; maxX: number; minY: number; maxY: number } {
  const { widthFrac: cropWidthFrac, heightFrac: cropHeightFrac } = cropBoxFraction(sourceWidth, sourceHeight, cropAspect);
  const halfW = cropWidthFrac / 2;
  const halfH = cropHeightFrac / 2;
  return { minX: Math.min(0.5, halfW), maxX: Math.max(0.5, 1 - halfW), minY: Math.min(0.5, halfH), maxY: Math.max(0.5, 1 - halfH) };
}

/**
 * Smooths jittery face-position samples into crop keyframes: an exponential moving average
 * (so a brief mis-detection doesn't yank the crop), a per-second speed cap (so a cut to a new
 * speaker pans instead of whip-panning), and clamped to the source frame so the crop box never
 * shows letterboxing. Samples must be given in time order; an empty input gives no keyframes.
 */
export function smoothFaceTrack(samples: readonly FaceSample[], opts: SmoothFaceTrackOptions): CropKeyframe[] {
  if (samples.length === 0) return [];
  const bounds = centerBounds(opts.sourceWidth, opts.sourceHeight, opts.cropAspect);
  const alpha = opts.smoothing ?? DEFAULT_SMOOTHING;
  const maxSpeed = opts.maxSpeed ?? DEFAULT_MAX_SPEED;
  const out: CropKeyframe[] = [];
  let smoothedX = samples[0].x;
  let smoothedY = samples[0].y;
  let prevT = samples[0].t;
  for (const s of samples) {
    const dt = Math.max(0, s.t - prevT);
    // EMA toward this sample.
    smoothedX += (s.x - smoothedX) * alpha;
    smoothedY += (s.y - smoothedY) * alpha;
    // Then cap how far that step may have moved the center, given the elapsed time.
    if (out.length > 0 && dt > 0) {
      const last = out[out.length - 1];
      const maxStep = maxSpeed * dt;
      const dx = clamp(smoothedX - last.x, -maxStep, maxStep);
      const dy = clamp(smoothedY - last.y, -maxStep, maxStep);
      smoothedX = last.x + dx;
      smoothedY = last.y + dy;
    }
    out.push({ t: s.t, x: clamp(smoothedX, bounds.minX, bounds.maxX), y: clamp(smoothedY, bounds.minY, bounds.maxY) });
    prevT = s.t;
  }
  return out;
}
