/**
 * File: faceLandmarks.ts
 * Path: src/main/features/engine/services/faceDetect/faceLandmarks.ts
 * Description: Speaker-crop brief item 2 (first half) — pure geometry turning YuNet's 5 decoded
 *   landmarks into a mouth box to measure movement in. No pixel reading here (that's
 *   mouthMovement.ts); this only computes WHERE to look, in whatever space the landmarks are
 *   already in (640x640 model space, same as yunetDecode.ts's FaceDetection.landmarks).
 */
import type { Point } from "./yunetDecode";

/** yunetDecode.ts's landmark order: right eye, left eye, nose tip, right mouth corner, left mouth corner. */
export const enum Landmark {
  RightEye = 0,
  LeftEye = 1,
  NoseTip = 2,
  RightMouth = 3,
  LeftMouth = 4,
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A box around the mouth, sized relative to the face (inter-eye distance, a standard
 * scale-invariant face measurement) so it stays proportioned whether the face is near or far
 * from the camera. Centered on the midpoint between the nose tip and the mouth corners (roughly
 * the upper lip), wide enough to cover both corners with a margin, tall enough to cover open-
 * mouth movement without pulling in the chin or nose.
 */
export function mouthBoxFromLandmarks(landmarks: readonly [Point, Point, Point, Point, Point]): Box {
  const rightEye = landmarks[Landmark.RightEye];
  const leftEye = landmarks[Landmark.LeftEye];
  const nose = landmarks[Landmark.NoseTip];
  const rightMouth = landmarks[Landmark.RightMouth];
  const leftMouth = landmarks[Landmark.LeftMouth];
  const eyeDist = Math.hypot(leftEye.x - rightEye.x, leftEye.y - rightEye.y);
  const mouthWidth = Math.hypot(leftMouth.x - rightMouth.x, leftMouth.y - rightMouth.y);
  const centerX = (rightMouth.x + leftMouth.x) / 2;
  const centerY = (nose.y + (rightMouth.y + leftMouth.y) / 2) / 2;
  // Mouth-corner span plus a margin, floored by a fraction of inter-eye distance so a
  // near-closed/neutral mouth (corners close together) doesn't collapse the box to nothing.
  const width = Math.max(mouthWidth * 1.8, eyeDist * 0.9);
  const height = width * 0.8;
  return { x: centerX - width / 2, y: centerY - height / 2, width, height };
}

/** Clamps `box` to lie fully inside a `frameSize` x `frameSize` square (the model's own 640x640 input), rounding to integer pixels for buffer indexing. */
export function clampBoxToFrame(box: Box, frameSize: number): Box {
  const width = Math.max(1, Math.min(Math.round(box.width), frameSize));
  const height = Math.max(1, Math.min(Math.round(box.height), frameSize));
  const x = Math.min(Math.max(0, Math.round(box.x)), frameSize - width);
  const y = Math.min(Math.max(0, Math.round(box.y)), frameSize - height);
  return { x, y, width, height };
}
