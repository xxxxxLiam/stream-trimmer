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
}

export interface YunetOutputs {
  8: YunetStrideOutputs;
  16: YunetStrideOutputs;
  32: YunetStrideOutputs;
}

export interface FaceDetection {
  /** Center, in the model's own 640x640 input space (pixels). */
  cx: number;
  cy: number;
  score: number;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/**
 * Finds the single highest-confidence face across all three strides. Returns null when nothing
 * clears `scoreThreshold` (OpenCV's own `FaceDetectorYN` default is 0.9; callers typically want
 * lower, since that default is tuned for precision over recall).
 */
export function decodeBestFace(outputs: YunetOutputs, scoreThreshold: number): FaceDetection | null {
  let best: FaceDetection | null = null;
  for (const stride of STRIDES) {
    const { cls, obj, bbox } = outputs[stride];
    const grid = YUNET_INPUT_SIZE / stride;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const idx = r * grid + c;
        const score = Math.sqrt(clamp01(cls[idx]) * clamp01(obj[idx]));
        if (score < scoreThreshold) continue;
        if (best && score <= best.score) continue;
        const bi = idx * 4;
        const cx = (c + bbox[bi]) * stride;
        const cy = (r + bbox[bi + 1]) * stride;
        best = { cx, cy, score };
      }
    }
  }
  return best;
}
