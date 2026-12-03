/**
 * File: faceDetector.ts
 * Path: src/main/features/engine/services/faceDetect/faceDetector.ts
 * Description: Runs the vendored YuNet ONNX model via onnxruntime-node and returns the dominant
 *   face's center as a 0-1 fraction of the source frame — the `{t, x, y}` shape faceCropSmoothing.ts
 *   already expects (item 6, vertical crop). Takes a raw BGR24 640x640x3 buffer rather than doing
 *   its own resize: the frame-sampling pipeline (not yet built) asks ffmpeg for exactly that —
 *   scaled to fit 640x640 without distortion and padded with black, matching letterbox.ts's own
 *   geometry — so this module never needs an image-resizing library of its own, and the colour
 *   order ffmpeg hands back is already what the model wants.
 */
import fs from "node:fs";
import path from "node:path";
import { InferenceSession, Tensor } from "onnxruntime-node";
import { decodeBestFace, YUNET_INPUT_SIZE, type YunetOutputs } from "./yunetDecode";
import { fitToYunetInput, faceCenterToSourceFraction } from "./letterbox";

const MODEL_FILENAME = "face_detection_yunet_2023mar.onnx";

/** Model's default is tuned for precision; 0.6 trades a little of that for not losing the face. */
const DEFAULT_SCORE_THRESHOLD = 0.6;

function resolveModelPath(): string {
  if (process.env.ELECTRON_RESOURCES) {
    const packaged = path.join(process.env.ELECTRON_RESOURCES, "models", MODEL_FILENAME);
    if (fs.existsSync(packaged)) return packaged;
  }
  return path.resolve(process.cwd(), "resources", "models", MODEL_FILENAME);
}

let sessionPromise: Promise<InferenceSession> | null = null;

function loadSession(): Promise<InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = InferenceSession.create(resolveModelPath()).catch((err) => {
      sessionPromise = null; // a transient load failure shouldn't be cached forever
      throw err;
    });
  }
  return sessionPromise;
}

/** NHWC uint8 BGR -> NCHW float32, no normalization (the model expects raw 0-255 values). */
function toInputTensor(bgr: Buffer): Tensor {
  const n = YUNET_INPUT_SIZE * YUNET_INPUT_SIZE;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    data[i] = bgr[i * 3]; // B plane
    data[n + i] = bgr[i * 3 + 1]; // G plane
    data[2 * n + i] = bgr[i * 3 + 2]; // R plane
  }
  return new Tensor("float32", data, [1, 3, YUNET_INPUT_SIZE, YUNET_INPUT_SIZE]);
}

function toStrideOutputs(results: InferenceSession.ReturnType, stride: 8 | 16 | 32) {
  return {
    cls: results[`cls_${stride}`].data as Float32Array,
    obj: results[`obj_${stride}`].data as Float32Array,
    bbox: results[`bbox_${stride}`].data as Float32Array,
  };
}

export interface FaceCenter {
  x: number;
  y: number;
}

/**
 * `bgr640` must be exactly 640*640*3 bytes: the source frame letterboxed into YuNet's fixed input
 * size per `letterbox.ts`'s `fitToYunetInput(sourceWidth, sourceHeight)` (scaled to fit, padded
 * with black at the bottom/right — never stretched, never centered). Returns null when no face
 * clears `scoreThreshold`.
 */
export async function detectFaceCenter(bgr640: Buffer, sourceWidth: number, sourceHeight: number, scoreThreshold = DEFAULT_SCORE_THRESHOLD): Promise<FaceCenter | null> {
  const expected = YUNET_INPUT_SIZE * YUNET_INPUT_SIZE * 3;
  if (bgr640.length !== expected) {
    throw new Error(`detectFaceCenter: expected a ${expected}-byte 640x640 BGR24 buffer, got ${bgr640.length}`);
  }
  const session = await loadSession();
  const results = await session.run({ input: toInputTensor(bgr640) });
  const outputs: YunetOutputs = { 8: toStrideOutputs(results, 8), 16: toStrideOutputs(results, 16), 32: toStrideOutputs(results, 32) };
  const face = decodeBestFace(outputs, scoreThreshold);
  if (!face) return null;
  const box = fitToYunetInput(sourceWidth, sourceHeight);
  // A "face" centered in the black letterbox padding (beyond the real, scaled-down content) is
  // spurious — there's no source pixel there to have detected. Treat it as no detection rather
  // than handing faceCropSmoothing.ts a center outside [0,1] that would skew its EMA state.
  if (face.cx > box.fitWidth || face.cy > box.fitHeight) return null;
  return faceCenterToSourceFraction(face.cx, face.cy, sourceWidth, sourceHeight, box);
}
