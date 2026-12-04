/**
 * File: mouthMovement.ts
 * Path: src/main/features/engine/services/faceDetect/mouthMovement.ts
 * Description: Speaker-crop brief item 2 (second half) — scores how much a face's mouth moved
 *   between two sampled frames, for picking which tracked face is actually talking. Pure pixel
 *   math on raw BGR24 buffers (no onnxruntime here), so it's testable with hand-built frames.
 */
import type { Box } from "./faceLandmarks";
import { clampBoxToFrame } from "./faceLandmarks";

/** Sum of per-channel absolute pixel difference inside `box`, between two same-sized BGR24 frames of `frameSize` x `frameSize`. */
function boxPixelDiff(frameA: Buffer, frameB: Buffer, box: Box, frameSize: number): number {
  const clamped = clampBoxToFrame(box, frameSize);
  let total = 0;
  for (let row = 0; row < clamped.height; row++) {
    const rowStart = ((clamped.y + row) * frameSize + clamped.x) * 3;
    const rowBytes = clamped.width * 3;
    for (let i = 0; i < rowBytes; i++) {
      total += Math.abs(frameA[rowStart + i] - frameB[rowStart + i]);
    }
  }
  return total;
}

/**
 * Mouth-movement score for one face between two consecutive samples: the raw pixel change inside
 * its mouth box, normalized per pixel (so box size doesn't bias the score), MINUS the face's own
 * frame-to-frame movement (a head turn or camera shake shifts the box's content even with a
 * closed mouth — `faceMovementPixels` is the face center's own displacement in the same 640x640
 * space, used here as a rough per-pixel "this much change is just motion, not talking" estimate).
 * Can go negative (pure head motion, no mouth change); callers compare scores relatively, not
 * against zero.
 */
export function mouthMovementScore(frameA: Buffer, frameB: Buffer, box: Box, frameSize: number, faceMovementPixels: number): number {
  const clamped = clampBoxToFrame(box, frameSize);
  const pixelCount = clamped.width * clamped.height;
  if (pixelCount === 0) return 0;
  const rawDiffPerPixel = boxPixelDiff(frameA, frameB, box, frameSize) / (pixelCount * 3);
  // Calibrated so that pure translation of the whole box by `faceMovementPixels` (every pixel's
  // content just shifts, worst case ~full-scale per-channel difference at the box's edges,
  // averaging out over the box) is roughly cancelled rather than read as mouth movement.
  return rawDiffPerPixel - faceMovementPixels * 2;
}
