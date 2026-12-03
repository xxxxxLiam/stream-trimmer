/**
 * File: faceCropSmoothing.test.ts
 * Path: src/main/features/engine/services/faceDetect/faceCropSmoothing.test.ts
 * Description: smoothFaceTrack smooths jitter, caps pan speed, and clamps the crop box to the
 *   source frame — all pure, so these run without any real detector wired in (phase 1 item 6).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { smoothFaceTrack, type FaceSample } from "./faceCropSmoothing";

// A 1920x1080 landscape source, cropped to a 1080x1920 (9:16) vertical box.
const OPTS = { sourceWidth: 1920, sourceHeight: 1080, cropAspect: 1080 / 1920 };

test("no samples gives no keyframes", () => {
  assert.deepEqual(smoothFaceTrack([], OPTS), []);
});

test("a perfectly still face gives a perfectly still crop", () => {
  const samples: FaceSample[] = Array.from({ length: 10 }, (_, i) => ({ t: i / 30, x: 0.5, y: 0.5 }));
  const out = smoothFaceTrack(samples, OPTS);
  assert.ok(out.every((k) => k.x === 0.5 && k.y === 0.5));
});

test("a single jittery mis-detection is damped, not followed", () => {
  const samples: FaceSample[] = [
    { t: 0, x: 0.5, y: 0.5 },
    { t: 1 / 30, x: 0.5, y: 0.5 },
    { t: 2 / 30, x: 0.9, y: 0.5 }, // one bad frame
    { t: 3 / 30, x: 0.5, y: 0.5 },
    { t: 4 / 30, x: 0.5, y: 0.5 },
  ];
  const out = smoothFaceTrack(samples, OPTS);
  const spike = out[2].x;
  assert.ok(spike > 0.5 && spike < 0.9, `the spike should be damped toward 0.5, got ${spike}`);
  assert.ok(out[4].x - 0.5 < 0.05, "settles back close to 0.5 once the jitter passes");
});

test("the EMA itself damps a spike, even with the speed cap effectively disabled", () => {
  // 0.7 stays within this crop's own clamp bounds (~0.158-0.842), so a result close to 0.7
  // can only come from skipping the EMA, not from the frame-bounds clamp.
  const samples: FaceSample[] = [
    { t: 0, x: 0.5, y: 0.5 },
    { t: 1 / 30, x: 0.5, y: 0.5 },
    { t: 2 / 30, x: 0.7, y: 0.5 },
    { t: 3 / 30, x: 0.5, y: 0.5 },
  ];
  const out = smoothFaceTrack(samples, { ...OPTS, maxSpeed: 1000, smoothing: 0.15 });
  assert.ok(out[2].x > 0.5 && out[2].x < 0.65, `EMA alone should damp the spike toward 0.5, got ${out[2].x}`);
});

test("a real move (new speaker, same side for a while) is still followed, just gradually", () => {
  const samples: FaceSample[] = [];
  for (let i = 0; i < 60; i++) samples.push({ t: i / 30, x: i < 30 ? 0.3 : 0.7, y: 0.5 });
  const out = smoothFaceTrack(samples, OPTS);
  assert.ok(Math.abs(out[29].x - 0.3) < 0.01, "settled at the first position before the cut");
  assert.ok(Math.abs(out[out.length - 1].x - 0.7) < 0.02, "eventually reaches the new position");
  assert.notEqual(out[30].x, 0.7, "does not jump there in one frame");
});

test("the pan speed cap: a huge single-frame jump is capped by elapsed time, not followed instantly", () => {
  const samples: FaceSample[] = [
    { t: 0, x: 0.2, y: 0.5 },
    { t: 1, x: 0.9, y: 0.5 }, // a full second later, far away
  ];
  const out = smoothFaceTrack(samples, { ...OPTS, maxSpeed: 0.3, smoothing: 1 });
  // With smoothing=1 the EMA alone would jump straight to 0.9; the speed cap must hold it back.
  assert.ok(out[1].x < 0.9, "the speed cap held the pan back");
  assert.ok(out[1].x - out[0].x <= 0.3 + 1e-9, "moved at most maxSpeed * elapsed seconds");
});

test("the crop box clamps to the source frame: a face at the very edge doesn't push the crop off-frame", () => {
  // cropAspect 1080/1920 on a 1920x1080 source: the crop box is narrower than the source,
  // so its center can only move within [halfW, 1-halfW], not all the way to 0 or 1.
  const samples: FaceSample[] = Array.from({ length: 20 }, (_, i) => ({ t: i / 30, x: 0.02, y: 0.02 }));
  const out = smoothFaceTrack(samples, OPTS);
  const last = out[out.length - 1];
  assert.ok(last.x > 0, "never clamps to the literal edge, since the crop box has real width");
  assert.ok(last.x < 0.3, "but still pulls close to the face's own side");
  assert.ok(last.y >= 0 && last.y <= 1);
});

test("a crop as wide as the source (no room to pan) clamps the center to the middle", () => {
  const square = { sourceWidth: 1080, sourceHeight: 1080, cropAspect: 1 };
  const out = smoothFaceTrack([{ t: 0, x: 0.1, y: 0.9 }], square);
  assert.equal(out[0].x, 0.5);
  assert.equal(out[0].y, 0.5);
});

test("keyframes keep every sample's own timestamp, in order", () => {
  const samples: FaceSample[] = [{ t: 0, x: 0.5, y: 0.5 }, { t: 0.5, x: 0.5, y: 0.5 }, { t: 1.2, x: 0.5, y: 0.5 }];
  const out = smoothFaceTrack(samples, OPTS);
  assert.deepEqual(out.map((k) => k.t), [0, 0.5, 1.2]);
});
