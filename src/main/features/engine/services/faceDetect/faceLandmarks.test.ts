import assert from "node:assert/strict";
import test from "node:test";
import { mouthBoxFromLandmarks, clampBoxToFrame } from "./faceLandmarks";
import type { Point } from "./yunetDecode";

// A plausible frontal face, landmarks in order [rightEye, leftEye, nose, rightMouth, leftMouth].
const FACE: [Point, Point, Point, Point, Point] = [
  { x: 100, y: 100 }, // right eye
  { x: 140, y: 100 }, // left eye
  { x: 120, y: 130 }, // nose tip
  { x: 105, y: 150 }, // right mouth corner
  { x: 135, y: 150 }, // left mouth corner
];

test("mouthBoxFromLandmarks centers on the mouth, between the nose and the mouth corners", () => {
  const box = mouthBoxFromLandmarks(FACE);
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  assert.ok(Math.abs(centerX - 120) < 1, `expected centerX ~120, got ${centerX}`);
  assert.ok(centerY > 130 && centerY < 150, `expected centerY between nose (130) and mouth corners (150), got ${centerY}`);
  assert.ok(box.width > 0 && box.height > 0);
});

test("mouthBoxFromLandmarks never collapses to zero width even with near-touching mouth corners", () => {
  const closedMouth: [Point, Point, Point, Point, Point] = [...FACE.slice(0, 3), { x: 119, y: 150 }, { x: 121, y: 150 }] as typeof FACE;
  const box = mouthBoxFromLandmarks(closedMouth);
  assert.ok(box.width > 5, `expected a sane floor on width even with near-zero mouth span, got ${box.width}`);
});

test("clampBoxToFrame keeps a box fully inside the frame, shifting rather than shrinking it", () => {
  const box = clampBoxToFrame({ x: -10, y: 630, width: 40, height: 40 }, 640);
  assert.ok(box.x >= 0 && box.x + box.width <= 640);
  assert.ok(box.y >= 0 && box.y + box.height <= 640);
  assert.equal(box.width, 40);
  assert.equal(box.height, 40);
});

test("clampBoxToFrame never returns a zero-size box even for a box entirely outside the frame", () => {
  const box = clampBoxToFrame({ x: 1000, y: 1000, width: 40, height: 40 }, 640);
  assert.ok(box.width > 0 && box.height > 0);
  assert.ok(box.x + box.width <= 640 && box.y + box.height <= 640);
});
