/**
 * File: yunetDecode.test.ts
 * Path: src/main/features/engine/services/faceDetect/yunetDecode.test.ts
 * Description: Hand-built tensors with known expected decodes — no onnxruntime or real model
 *   needed, so these pin the formula itself (score = sqrt(cls*obj), cx = (col + dx) * stride).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { decodeBestFace, decodeFaces, pickFace, suppressOverlapping, YUNET_INPUT_SIZE, type FaceDetection, type YunetOutputs, type YunetStrideOutputs } from "./yunetDecode";

// Backing arrays are Float32Array (as the real model's outputs are), so values written as a JS
// double get rounded to float32 precision on the way in — compare with a float32-sized tolerance.
function closeTo(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `expected ~${expected}, got ${actual}`);
}

function emptyStride(stride: number): YunetStrideOutputs {
  const grid = YUNET_INPUT_SIZE / stride;
  const n = grid * grid;
  return { cls: new Float32Array(n), obj: new Float32Array(n), bbox: new Float32Array(n * 4), kps: new Float32Array(n * 10) };
}

/** Sets cell (r,c)'s 5 landmark offsets, each [dx,dy] — e.g. [[rightEyeDx,rightEyeDy], ...]. */
function setKps(s: YunetStrideOutputs, grid: number, r: number, c: number, offsets: readonly [number, number][]) {
  const idx = r * grid + c;
  const ki = idx * 10;
  offsets.forEach(([dx, dy], p) => {
    s.kps![ki + p * 2] = dx;
    s.kps![ki + p * 2 + 1] = dy;
  });
}

function emptyOutputs(): YunetOutputs {
  return { 8: emptyStride(8), 16: emptyStride(16), 32: emptyStride(32) };
}

function setCell(s: YunetStrideOutputs, grid: number, r: number, c: number, cls: number, obj: number, dx: number, dy: number, dw = 0, dh = 0) {
  const idx = r * grid + c;
  s.cls[idx] = cls;
  s.obj[idx] = obj;
  s.bbox[idx * 4] = dx;
  s.bbox[idx * 4 + 1] = dy;
  s.bbox[idx * 4 + 2] = dw;
  s.bbox[idx * 4 + 3] = dh;
}

test("no cell clears the threshold: no face", () => {
  const out = emptyOutputs();
  assert.equal(decodeBestFace(out, 0.5), null);
});

test("a single clear cell decodes to the expected center and score", () => {
  const out = emptyOutputs();
  // stride 16, grid 40x40, cell (row 10, col 5), offset (0.25, -0.1)
  setCell(out[16], 40, 10, 5, 0.9, 0.9, 0.25, -0.1);
  const face = decodeBestFace(out, 0.5);
  assert.ok(face);
  closeTo(face!.score, Math.sqrt(0.9 * 0.9));
  closeTo(face!.cx, (5 + 0.25) * 16);
  closeTo(face!.cy, (10 - 0.1) * 16);
});

test("a cell below threshold is ignored even if it's the only one", () => {
  const out = emptyOutputs();
  setCell(out[8], 80, 0, 0, 0.5, 0.5, 0, 0); // score = 0.5
  assert.equal(decodeBestFace(out, 0.6), null);
});

test("the highest-scoring cell wins, even across different strides", () => {
  const out = emptyOutputs();
  setCell(out[8], 80, 1, 1, 0.6, 0.6, 0, 0); // score 0.6
  setCell(out[32], 20, 2, 2, 0.95, 0.95, 0, 0); // score 0.95 — this one should win
  const face = decodeBestFace(out, 0.5);
  assert.ok(face);
  assert.equal(face!.cx, 2 * 32);
  assert.equal(face!.cy, 2 * 32);
});

test("cls/obj are clamped to [0,1] before combining (a raw logit > 1 can't inflate the score)", () => {
  const out = emptyOutputs();
  setCell(out[8], 80, 0, 0, 5, 5, 0, 0); // would give score 5 unclamped
  const face = decodeBestFace(out, 0.5);
  assert.ok(face);
  assert.equal(face!.score, 1);
});

test("decodeFaces returns every cell clearing the threshold, not just the best", () => {
  const out = emptyOutputs();
  setCell(out[8], 80, 1, 1, 0.6, 0.6, 0, 0); // score 0.6
  setCell(out[32], 20, 2, 2, 0.95, 0.95, 0, 0); // score 0.95
  setCell(out[16], 40, 0, 0, 0.3, 0.3, 0, 0); // score 0.3, below threshold
  const faces = decodeFaces(out, 0.5);
  assert.equal(faces.length, 2);
  assert.deepEqual(
    faces.map((f) => f.cx).sort((a, b) => a - b),
    [1 * 8, 2 * 32].sort((a, b) => a - b),
  );
});

test("decodeFaces finds nothing below threshold, same as decodeBestFace", () => {
  const out = emptyOutputs();
  assert.deepEqual(decodeFaces(out, 0.5), []);
});

const face = (cx: number, cy: number, score: number): FaceDetection => ({ cx, cy, score });

test("pickFace with no previous takes the highest-scoring face, same as decodeBestFace", () => {
  const faces = [face(10, 10, 0.6), face(500, 500, 0.95), face(300, 300, 0.7)];
  assert.equal(pickFace(faces), faces[1]);
  assert.equal(pickFace(faces, null), faces[1]);
});

test("pickFace with no candidates is null regardless of a previous center", () => {
  assert.equal(pickFace([], { cx: 10, cy: 10 }), null);
});

test("pickFace with a previous center picks the NEAREST candidate, even when it scores lower — this is the fix for a two-person shot flickering between faces every sample", () => {
  const left = face(100, 100, 0.95); // higher score, but far from where we were tracking
  const right = face(900, 100, 0.6); // lower score, but right where the previous sample was
  assert.equal(pickFace([left, right], { cx: 880, cy: 100 }), right);
  assert.equal(pickFace([left, right], { cx: 120, cy: 100 }), left);
});

test("decodeFaces decodes the 5 landmarks (right eye, left eye, nose, right mouth, left mouth) the same way as bbox's own cx/cy", () => {
  const out = emptyOutputs();
  // stride 16, grid 40x40, cell (row 10, col 5) — same cell/stride as the single-cell test above.
  setCell(out[16], 40, 10, 5, 0.9, 0.9, 0.25, -0.1);
  setKps(out[16], 40, 10, 5, [
    [-0.1, -0.1], // right eye
    [0.1, -0.1], // left eye
    [0, 0], // nose tip
    [-0.08, 0.1], // right mouth corner
    [0.08, 0.1], // left mouth corner
  ]);
  const [face0] = decodeFaces(out, 0.5);
  assert.ok(face0.landmarks, "landmarks should decode when the stride's kps tensor is set");
  const [rightEye, leftEye, nose, rightMouth, leftMouth] = face0.landmarks!;
  closeTo(rightEye.x, (5 - 0.1) * 16);
  closeTo(rightEye.y, (10 - 0.1) * 16);
  closeTo(leftEye.x, (5 + 0.1) * 16);
  closeTo(nose.x, 5 * 16);
  closeTo(nose.y, 10 * 16);
  closeTo(rightMouth.x, (5 - 0.08) * 16);
  closeTo(rightMouth.y, (10 + 0.1) * 16);
  closeTo(leftMouth.x, (5 + 0.08) * 16);
});

test("decodeFaces leaves landmarks undefined when a stride's kps tensor isn't supplied (center-only callers unaffected)", () => {
  const out = emptyOutputs();
  setCell(out[16], 40, 10, 5, 0.9, 0.9, 0, 0);
  delete (out[16] as { kps?: Float32Array }).kps;
  const [face0] = decodeFaces(out, 0.5);
  assert.equal(face0.landmarks, undefined);
});

function fd(cx: number, cy: number, score: number): FaceDetection {
  return { cx, cy, score };
}

test("suppressOverlapping collapses a tight cluster of nearby detections (one real face's own adjacent grid cells) down to its single highest-scoring member", () => {
  const cluster = [fd(100, 100, 0.8), fd(102, 101, 0.9), fd(99, 103, 0.85)];
  const result = suppressOverlapping(cluster, 60);
  assert.equal(result.length, 1);
  assert.equal(result[0].score, 0.9);
});

test("two real faces far apart each keep their own detection", () => {
  const faces = [fd(100, 100, 0.9), fd(500, 100, 0.85)];
  const result = suppressOverlapping(faces, 60);
  assert.equal(result.length, 2, "two faces hundreds of pixels apart must not be merged into one");
});

test("negative control: without suppression (or too small a distance), the same tight cluster this brief's multi-track code depends on stays as several separate 'faces' instead of collapsing to one — exactly the bug a real two-person clip hit", () => {
  const cluster = [fd(100, 100, 0.8), fd(102, 101, 0.9), fd(99, 103, 0.85)];
  const unsuppressed = suppressOverlapping(cluster, 0); // distance 0 never merges anything
  assert.equal(unsuppressed.length, 3, "with no effective suppression, one real face still looks like three candidates");
});
