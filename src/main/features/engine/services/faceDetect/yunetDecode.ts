/**
 * File: yunetDecode.ts
 * Path: src/main/features/engine/services/faceDetect/yunetDecode.ts
 * Description: Pure decode of the YuNet (`face_detection_yunet_2023mar.onnx`) model's raw output
 *   tensors into a face center, with no onnxruntime dependency — so it's testable with hand-built
 *   tensors. The model is anchor-free (FCOS-style): three strides (8/16/32), each cell its own
 *   anchor, no external prior-box table. Verified against OpenCV's own `FaceDetectorYN` C++ source
 *   (modules/objdetect/src/face_detect.cpp) and cross-checked against an independent, OpenCV-free
 *   port (the `od_opencv` Rust crate's face_detection.rs), both decoding the same cls_s/obj_s/
 *   bbox_s/kps_s tensor names this model actually exports (confirmed by inspecting the .onnx file).
 *
 * We only need the dominant face's CENTER (for the vertical-crop keyframes in faceCropSmoothing.ts),
 * not every face or its landmarks — so this deliberately skips NMS and the landmark decode. Taking
 * the single highest-scoring grid cell across all three strides already gives a center within one
 * grid cell's stride of the true face center (8px at worst, at 640x640 input), which is well inside
 * the smoothing math's own tolerance; suppressing neighbouring boxes only matters when you need to
 * tell separate faces apart, which this use case doesn't.
 */

export const YUNET_INPUT_SIZE = 640;
const STRIDES = [8, 16, 32] as const;

export interface YunetStrideOutputs {
  /** Flattened, row-major (index = row * cols + col), one score per cell. Length rows*cols. */
  cls: Float32Array;
  obj: Float32Array;
  /** Flattened [dx, dy, dw, dh] per cell. Length rows*cols*4. */
  bbox: Float32Array;
  /**
   * Flattened [dx0,dy0, dx1,dy1, ..., dx4,dy4] per cell — 5 landmarks, each an offset decoded
   * the same way as bbox's own dx/dy (added to the cell then scaled by stride). The model's own
   * export (confirmed via `onnx.load(...).graph.output`, shape [1, cells, 10]) and OpenCV's
   * FaceDetectorYN both order these right eye, left eye, nose tip, right mouth corner, left
   * mouth corner — see FaceLandmarks5 in faceLandmarks.ts for the named indices. Optional because
   * decodeFaces/decodeBestFace's existing callers (center-only tracking) never read it.
   */
  kps?: Float32Array;
}

export interface YunetOutputs {
  8: YunetStrideOutputs;
  16: YunetStrideOutputs;
  32: YunetStrideOutputs;
}

export interface Point {
  x: number;
  y: number;
}

export interface FaceDetection {
  /** Center, in the model's own 640x640 input space (pixels). */
  cx: number;
  cy: number;
  score: number;
  /** 5 landmarks (right eye, left eye, nose tip, right mouth corner, left mouth corner), same 640x640 input space as cx/cy — present only when the stride's `kps` tensor was supplied. */
  landmarks?: [Point, Point, Point, Point, Point];
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/**
 * Every face across all three strides that clears `scoreThreshold` (OpenCV's own `FaceDetectorYN`
 * default is 0.9; callers typically want lower, since that default is tuned for precision over
 * recall). No NMS (see the file header) — cells next to a real face's own all tend to clear
 * threshold too, so a real face usually shows up as a small cluster of nearby entries rather than
 * exactly one; a caller that only wants a single point (`decodeBestFace`, or `pickFace` favouring
 * continuity with a previous frame) resolves the cluster itself.
 */
export function decodeFaces(outputs: YunetOutputs, scoreThreshold: number): FaceDetection[] {
  const out: FaceDetection[] = [];
  for (const stride of STRIDES) {
    const { cls, obj, bbox, kps } = outputs[stride];
    const grid = YUNET_INPUT_SIZE / stride;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const idx = r * grid + c;
        const score = Math.sqrt(clamp01(cls[idx]) * clamp01(obj[idx]));
        if (score < scoreThreshold) continue;
        const bi = idx * 4;
        const cx = (c + bbox[bi]) * stride;
        const cy = (r + bbox[bi + 1]) * stride;
        const face: FaceDetection = { cx, cy, score };
        if (kps) {
          const ki = idx * 10;
          const pts: Point[] = [];
          for (let p = 0; p < 5; p++) {
            pts.push({ x: (c + kps[ki + p * 2]) * stride, y: (r + kps[ki + p * 2 + 1]) * stride });
          }
          face.landmarks = pts as [Point, Point, Point, Point, Point];
        }
        out.push(face);
      }
    }
  }
  return out;
}

/**
 * Collapses `decodeFaces`'s own raw cluster of nearby entries (the file header's "small cluster
 * of nearby entries rather than exactly one" per real face) down to one detection per real face —
 * needed once a caller actually counts faces (speaker-crop brief item 1's multiple tracks), unlike
 * `decodeBestFace`/`pickFace`, which only ever needed the single best point anyway. Greedy: highest
 * score first, keeping it and dropping every other candidate within `minDistance` (model's own
 * 640x640 pixel space) of it, then repeating on what's left — so two people's faces, which are far
 * apart, each keep their own detection, while the handful of adjacent grid cells around ONE real
 * face collapse to its single highest-scoring cell.
 */
export function suppressOverlapping(faces: readonly FaceDetection[], minDistance: number): FaceDetection[] {
  const remaining = [...faces].sort((a, b) => b.score - a.score);
  const kept: FaceDetection[] = [];
  while (remaining.length > 0) {
    const best = remaining.shift()!;
    kept.push(best);
    for (let i = remaining.length - 1; i >= 0; i--) {
      const d = Math.hypot(remaining[i].cx - best.cx, remaining[i].cy - best.cy);
      if (d <= minDistance) remaining.splice(i, 1);
    }
  }
  return kept;
}

/** The single highest-confidence face across all three strides. Returns null when nothing clears `scoreThreshold`. */
export function decodeBestFace(outputs: YunetOutputs, scoreThreshold: number): FaceDetection | null {
  const faces = decodeFaces(outputs, scoreThreshold);
  let best: FaceDetection | null = null;
  for (const f of faces) {
    if (!best || f.score > best.score) best = f;
  }
  return best;
}

/**
 * Resolves a frame's candidate faces to the single one to track: nearest to `previous` (by
 * straight-line distance in the model's own 640x640 input space) when one is given, so a shot
 * with more than one person in frame keeps following the SAME face from one sample to the next
 * instead of flickering onto whichever face happens to score highest that instant — two people of
 * similar prominence can otherwise swap the "best" pick almost every sample, which averages out to
 * a crop centered on neither (reported against a real two-person clip, phase 1 item 6). Falls back
 * to the highest-scoring face when there's no `previous` yet (the track's very first detection) or
 * no candidates at all.
 */
export function pickFace(faces: readonly FaceDetection[], previous?: { cx: number; cy: number } | null): FaceDetection | null {
  if (faces.length === 0) return null;
  if (!previous) return faces.reduce((best, f) => (f.score > best.score ? f : best));
  const distSq = (f: FaceDetection) => (f.cx - previous.cx) ** 2 + (f.cy - previous.cy) ** 2;
  return faces.reduce((best, f) => (distSq(f) < distSq(best) ? f : best));
}
