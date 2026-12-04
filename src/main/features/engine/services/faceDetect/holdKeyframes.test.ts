import assert from "node:assert/strict";
import test from "node:test";
import { insertHoldKeyframes } from "./holdKeyframes";
import type { CropKeyframe } from "./faceCropSmoothing";

const FRAME = 1 / 30;

test("inserts a hold keyframe one frame before the switch, at the OLD speaker's position", () => {
  const keyframes: CropKeyframe[] = [
    { t: 0, x: 0.2, y: 0.5 },
    { t: 1, x: 0.2, y: 0.5 },
    { t: 3, x: 0.8, y: 0.5 }, // new speaker's position, starting at the switch
    { t: 4, x: 0.8, y: 0.5 },
  ];
  const result = insertHoldKeyframes(keyframes, [3], FRAME);
  const hold = result.find((k) => Math.abs(k.t - (3 - FRAME)) < 1e-9);
  assert.ok(hold, "expected a hold keyframe one frame before the switch");
  assert.equal(hold!.x, 0.2, "the hold keyframe must freeze the OLD speaker's x, not the new one's");
  assert.equal(hold!.y, 0.5);
});

test("negative control: without a hold keyframe inserted, an interpolator would glide straight through the switch with nothing to flatten the move", () => {
  const keyframes: CropKeyframe[] = [
    { t: 0, x: 0.2, y: 0.5 },
    { t: 3, x: 0.8, y: 0.5 },
  ];
  const noHold = keyframes; // the "forgot the fix" case
  const withHold = insertHoldKeyframes(keyframes, [3], FRAME);
  assert.equal(noHold.length, 2, "without the fix there is nothing between the two real points");
  assert.ok(withHold.length > noHold.length, "the fix must add a point the naive track lacks");
});

test("keyframes stay in time order after inserting a hold point", () => {
  const keyframes: CropKeyframe[] = [
    { t: 0, x: 0.2, y: 0.5 },
    { t: 2, x: 0.2, y: 0.5 },
    { t: 5, x: 0.8, y: 0.5 },
  ];
  const result = insertHoldKeyframes(keyframes, [5], FRAME);
  for (let i = 1; i < result.length; i++) assert.ok(result[i].t >= result[i - 1].t, "keyframes must stay sorted by time");
});

test("a switch with no prior sample to hold (right at the track's own start) is skipped, not inserted with a bogus value", () => {
  const keyframes: CropKeyframe[] = [{ t: 0, x: 0.5, y: 0.5 }];
  const result = insertHoldKeyframes(keyframes, [0], FRAME);
  assert.equal(result.length, 1, "nothing to hold before the very first sample, so no point should be added");
});

test("multiple switches each get their own hold keyframe", () => {
  const keyframes: CropKeyframe[] = [
    { t: 0, x: 0.2, y: 0.5 },
    { t: 2, x: 0.2, y: 0.5 },
    { t: 4, x: 0.8, y: 0.5 },
    { t: 6, x: 0.8, y: 0.5 },
    { t: 8, x: 0.2, y: 0.5 },
    { t: 10, x: 0.2, y: 0.5 },
  ];
  const result = insertHoldKeyframes(keyframes, [4, 8], FRAME);
  assert.ok(result.some((k) => Math.abs(k.t - (4 - FRAME)) < 1e-9 && k.x === 0.2));
  assert.ok(result.some((k) => Math.abs(k.t - (8 - FRAME)) < 1e-9 && k.x === 0.8));
});
