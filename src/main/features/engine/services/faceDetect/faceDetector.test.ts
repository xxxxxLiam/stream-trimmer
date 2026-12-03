/**
 * File: faceDetector.test.ts
 * Path: src/main/features/engine/services/faceDetect/faceDetector.test.ts
 * Description: Runs the REAL vendored ONNX model through onnxruntime-node — this is what actually
 *   catches a tensor-name or shape mismatch against the model file (the pure decode math in
 *   yunetDecode.test.ts can't). It can't assert a real face position: there's no fixture photo and
 *   no way to look at one in this environment (not verified against a real face — only the
 *   plumbing: load, run, decode, range-check). A positive-control check against a real photo is
 *   still open; see the phase 1 item 6 status notes.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { detectFaceCenter } from "./faceDetector";

const BLANK_640_BGR = Buffer.alloc(640 * 640 * 3); // all-black frame, no face

test("a wrong-sized buffer is rejected rather than fed to the model", async () => {
  await assert.rejects(() => detectFaceCenter(Buffer.alloc(10), 1920, 1080), /640x640 BGR24/);
});

test("the real model loads and runs end-to-end on a blank frame", async () => {
  const result = await detectFaceCenter(BLANK_640_BGR, 1920, 1080);
  // A blank frame should not score as a face at the default threshold, but the real assertion
  // here is that inference ran at all without throwing (a tensor-name/shape mismatch would throw).
  if (result) {
    assert.ok(result.x >= 0 && result.x <= 1);
    assert.ok(result.y >= 0 && result.y <= 1);
  }
});

test("a 'face' found only in the black letterbox padding is rejected, not reported out of [0,1]", async () => {
  // A 1920x1080 source only fills the top 360 rows of the 640x640 input; the rest is padding.
  // At threshold 0 the decoder always finds *some* cell, so this also proves the plumbing runs —
  // the real assertion is that a result, if any, never lands outside the actual source frame.
  const result = await detectFaceCenter(BLANK_640_BGR, 1920, 1080, 0);
  if (result) {
    assert.ok(result.x >= 0 && result.x <= 1);
    assert.ok(result.y >= 0 && result.y <= 1);
  }
});

test("a source frame with no padding (square, same as the model's input) keeps threshold 0 meaningful", async () => {
  const result = await detectFaceCenter(BLANK_640_BGR, 640, 640, 0);
  assert.ok(result, "no padding region to reject, so threshold 0 always finds something here");
  assert.ok(result!.x >= 0 && result!.x <= 1);
  assert.ok(result!.y >= 0 && result!.y <= 1);
});
