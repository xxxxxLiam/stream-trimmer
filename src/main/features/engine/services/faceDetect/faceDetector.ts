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
import { decodeFaces, pickFace, suppressOverlapping, YUNET_INPUT_SIZE, type Point, type YunetOutputs } from "./yunetDecode";
import { fitToYunetInput, faceCenterToSourceFraction, sourceFractionToYunetInput } from "./letterbox";

const MODEL_FILENAME = "face_detection_yunet_2023mar.onnx";

/** Model's default is tuned for precision; 0.6 trades a little of that for not losing the face. */
const DEFAULT_SCORE_THRESHOLD = 0.6;
/**
 * `decodeFaces`'s own un-suppressed cluster of adjacent grid cells around one real face
 * typically spans under 15px at 640x640 (confirmed against a real two-person clip); two actual
 * people's faces are almost always hundreds of pixels apart. 60px collapses one face's cluster
 * to a single point with a wide margin, well short of ever merging two distinct faces.
 */
const NMS_MIN_DISTANCE_PX = 60;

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
    kps: results[`kps_${stride}`].data as Float32Array,
  };
}

export interface FaceCenter {
  x: number;
  y: number;
}

export interface DetectedFace {
  /** Source-fraction center (0-1), same space as FaceCenter — for crop tracking/continuity. */
  x: number;
  y: number;
  score: number;
  /** The 5 landmarks in the model's own 640x640 input space, for extracting a mouth box against the sampled BGR640 buffer directly (no further coordinate conversion needed there). */
  landmarks640?: [Point, Point, Point, Point, Point];
}

/**
 * Every real face in `bgr640` (not just one picked center) — for speaker-crop's multiple face
 * tracks (speaker-crop brief item 1), which need more than the single dominant face
 * `detectFaceCenter` resolves to. Same padding-region rejection as `detectFaceCenter`.
 */
export async function detectFaces(bgr640: Buffer, sourceWidth: number, sourceHeight: number, scoreThreshold = DEFAULT_SCORE_THRESHOLD): Promise<DetectedFace[]> {
  const expected = YUNET_INPUT_SIZE * YUNET_INPUT_SIZE * 3;
  if (bgr640.length !== expected) {
    throw new Error(`detectFaces: expected a ${expected}-byte 640x640 BGR24 buffer, got ${bgr640.length}`);
  }
  const session = await loadSession();
  const results = await session.run({ input: toInputTensor(bgr640) });
  const outputs: YunetOutputs = { 8: toStrideOutputs(results, 8), 16: toStrideOutputs(results, 16), 32: toStrideOutputs(results, 32) };
  const box = fitToYunetInput(sourceWidth, sourceHeight);
  return suppressOverlapping(decodeFaces(outputs, scoreThreshold), NMS_MIN_DISTANCE_PX)
    .filter((f) => f.cx <= box.fitWidth && f.cy <= box.fitHeight)
    .map((f) => {
      const { x, y } = faceCenterToSourceFraction(f.cx, f.cy, sourceWidth, sourceHeight, box);
      return { x, y, score: f.score, landmarks640: f.landmarks };
    });
}

/**
 * `bgr640` must be exactly 640*640*3 bytes: the source frame letterboxed into YuNet's fixed input
 * size per `letterbox.ts`'s `fitToYunetInput(sourceWidth, sourceHeight)` (scaled to fit, padded
 * with black at the bottom/right — never stretched, never centered). Returns null when no face
 * clears `scoreThreshold`.
 *
 * `previous` is the last sample's own center (source fraction, 0-1): when given, a frame with more
 * than one candidate face picks whichever is nearest to it rather than whichever scores highest,
 * so the crop keeps following the SAME person instead of flickering between two similarly-scored
 * faces (see `pickFace` in yunetDecode.ts). Omit it for the track's first detection, where there's
 * nothing yet to stay near.
 */
export async function detectFaceCenter(
  bgr640: Buffer,
  sourceWidth: number,
  sourceHeight: number,
  scoreThreshold = DEFAULT_SCORE_THRESHOLD,
  previous?: FaceCenter | null,
): Promise<FaceCenter | null> {
  const expected = YUNET_INPUT_SIZE * YUNET_INPUT_SIZE * 3;
  if (bgr640.length !== expected) {
    throw new Error(`detectFaceCenter: expected a ${expected}-byte 640x640 BGR24 buffer, got ${bgr640.length}`);
  }
  const session = await loadSession();
  const results = await session.run({ input: toInputTensor(bgr640) });
  const outputs: YunetOutputs = { 8: toStrideOutputs(results, 8), 16: toStrideOutputs(results, 16), 32: toStrideOutputs(results, 32) };
  const box = fitToYunetInput(sourceWidth, sourceHeight);
  // A "face" centered in the black letterbox padding (beyond the real, scaled-down content) is
  // spurious — there's no source pixel there to have detected. Drop these before picking, rather
  // than handing faceCropSmoothing.ts a center outside [0,1] that would skew its EMA state.
  const faces = decodeFaces(outputs, scoreThreshold).filter((f) => f.cx <= box.fitWidth && f.cy <= box.fitHeight);
  const previousPx = previous ? sourceFractionToYunetInput(previous.x, previous.y, sourceWidth, sourceHeight, box) : null;
  const face = pickFace(faces, previousPx);
  if (!face) return null;
  return faceCenterToSourceFraction(face.cx, face.cy, sourceWidth, sourceHeight, box);
}
