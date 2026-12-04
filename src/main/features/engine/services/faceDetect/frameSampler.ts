/**
 * File: frameSampler.ts
 * Path: src/main/features/engine/services/faceDetect/frameSampler.ts
 * Description: Samples a video at a fixed rate via a single ffmpeg process — scaled/letterboxed
 *   to YuNet's fixed 640x640 BGR24 input in the same ffmpeg filter graph, so no separate
 *   image-resizing library is ever needed — runs face detection on each sampled frame, and
 *   returns the FaceSample[] track faceCropSmoothing.ts expects. Frames are processed one at a
 *   time as they stream off ffmpeg's stdout (never buffered as a whole video's worth of raw
 *   frames at once: at 640x640x3 bytes each, a 10-minute clip at even 2fps would be well over a
 *   gigabyte in memory if collected up front).
 */
import { spawn } from "node:child_process";
import type { Readable } from "node:stream";
import { detectFaceCenter } from "./faceDetector";
import type { FaceSample } from "./faceCropSmoothing";
import { YUNET_INPUT_SIZE } from "./yunetDecode";

const FRAME_BYTES = YUNET_INPUT_SIZE * YUNET_INPUT_SIZE * 3;
const DEFAULT_FPS = 2;
const DEFAULT_SCORE_THRESHOLD = 0.6;

/** Yields each complete 640x640 BGR24 frame as ffmpeg's stdout fills it, keeping only the remainder in memory. */
async function* frameBuffers(stdout: Readable): AsyncGenerator<Buffer> {
  let pending: Buffer = Buffer.alloc(0);
  for await (const chunk of stdout as AsyncIterable<Buffer>) {
    pending = Buffer.concat([pending, chunk]);
    while (pending.length >= FRAME_BYTES) {
      yield pending.subarray(0, FRAME_BYTES);
      pending = pending.subarray(FRAME_BYTES);
    }
  }
}

export interface SampleFaceTrackOptions {
  fps?: number;
  scoreThreshold?: number;
}

/**
 * Runs ffmpeg once over the whole video, sampling at `fps` (default 2/sec — plenty for a crop
 * that's already smoothed and speed-capped downstream) and scaling/padding each sampled frame
 * into YuNet's input in the same pass. `sourceWidth`/`sourceHeight` must be the real source
 * frame's own dimensions (for mapping a detection back to a 0-1 fraction of it).
 */
export async function sampleFaceTrack(ffmpegBin: string, videoPath: string, sourceWidth: number, sourceHeight: number, opts: SampleFaceTrackOptions = {}): Promise<FaceSample[]> {
  const fps = opts.fps ?? DEFAULT_FPS;
  const scoreThreshold = opts.scoreThreshold ?? DEFAULT_SCORE_THRESHOLD;
  const args = [
    "-i",
    videoPath,
    "-vf",
    `fps=${fps},scale=${YUNET_INPUT_SIZE}:${YUNET_INPUT_SIZE}:force_original_aspect_ratio=decrease,pad=${YUNET_INPUT_SIZE}:${YUNET_INPUT_SIZE}:0:0:black`,
    "-pix_fmt",
    "bgr24",
    "-f",
    "rawvideo",
    "-",
  ];
  const child = spawn(ffmpegBin, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let stderr = "";
  child.stderr?.on("data", (c: Buffer) => {
    stderr = (stderr + c.toString()).slice(-4000);
  });

  const samples: FaceSample[] = [];
  let frameIndex = 0;
  // Carried across frames (and across any gap where nothing was detected) so a shot with more than
  // one person keeps tracking the SAME face instead of re-picking whichever scores highest each
  // sample — see pickFace in yunetDecode.ts.
  let previous: { x: number; y: number } | null = null;
  let readErr: unknown;
  try {
    for await (const frame of frameBuffers(child.stdout!)) {
      const center = await detectFaceCenter(Buffer.from(frame), sourceWidth, sourceHeight, scoreThreshold, previous);
      if (center) {
        samples.push({ t: frameIndex / fps, x: center.x, y: center.y });
        previous = center;
      }
      frameIndex++;
    }
  } catch (e) {
    readErr = e;
  }

  const exitCode: number | null = await new Promise((resolve) => {
    child.on("close", resolve);
    child.on("error", () => resolve(-1));
  });
  if (readErr) throw readErr;
  if (exitCode !== 0 && frameIndex === 0) {
    throw new Error(`ffmpeg produced no frames to sample for faces (exit ${exitCode}): ${stderr.trim().split(/\r?\n/).slice(-6).join("\n")}`);
  }
  return samples;
}
