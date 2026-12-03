/**
 * File: yunetDecode.test.ts
 * Path: src/main/features/engine/services/faceDetect/yunetDecode.test.ts
 * Description: Hand-built tensors with known expected decodes — no onnxruntime or real model
 *   needed, so these pin the formula itself (score = sqrt(cls*obj), cx = (col + dx) * stride).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { decodeBestFace, YUNET_INPUT_SIZE, type YunetOutputs, type YunetStrideOutputs } from "./yunetDecode";

// Backing arrays are Float32Array (as the real model's outputs are), so values written as a JS
// double get rounded to float32 precision on the way in — compare with a float32-sized tolerance.
function closeTo(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `expected ~${expected}, got ${actual}`);
}

function emptyStride(stride: number): YunetStrideOutputs {
  const grid = YUNET_INPUT_SIZE / stride;
  const n = grid * grid;
  return { cls: new Float32Array(n), obj: new Float32Array(n), bbox: new Float32Array(n * 4) };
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
