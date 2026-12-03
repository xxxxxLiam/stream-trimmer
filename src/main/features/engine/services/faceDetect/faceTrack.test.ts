/**
 * File: faceTrack.test.ts
 * Path: src/main/features/engine/services/faceDetect/faceTrack.test.ts
 * Description: The shared probe-sample-smooth pipeline (faceTrack.ts), against the real ffmpeg
 *   binary on a synthetic test video. No real-face fixture here (see frameSampler.test.ts), so
 *   this only proves the plumbing — a readable file always yields at least one keyframe (the
 *   centered fallback, at worst) and an unreadable one throws the plain-words error.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { faceTrackKeyframes } from "./faceTrack";

const ffmpegBin = path.resolve(process.cwd(), "resources", "bin", "ffmpeg");
const scratchVideo = path.join(os.tmpdir(), `faceTrack-test-${process.pid}.mp4`);

test.before(() => {
  const res = spawnSync(ffmpegBin, ["-y", "-f", "lavfi", "-i", "testsrc=duration=2:size=320x240:rate=10", scratchVideo], { windowsHide: true });
  assert.equal(res.status, 0, `could not generate the synthetic test video: ${res.stderr?.toString()}`);
});

test.after(() => {
  fs.rmSync(scratchVideo, { force: true });
});

test("a readable clip always returns at least one keyframe, each center clamped into [0,1]", async () => {
  const keyframes = await faceTrackKeyframes(scratchVideo, 1080 / 1920, { ffmpegBin });
  assert.ok(keyframes.length > 0, "even with no face found, the centered fallback keyframe must come back");
  for (const k of keyframes) {
    assert.ok(k.x >= 0 && k.x <= 1, `x out of range: ${k.x}`);
    assert.ok(k.y >= 0 && k.y <= 1, `y out of range: ${k.y}`);
  }
});

test("a file ffmpeg can't probe throws a plain-words error rather than a face track for nothing", async () => {
  await assert.rejects(
    faceTrackKeyframes(path.join(os.tmpdir(), "faceTrack-does-not-exist.mp4"), 1080 / 1920, { ffmpegBin }),
    /frame size/,
  );
});
