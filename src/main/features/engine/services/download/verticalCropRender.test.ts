/**
 * File: verticalCropRender.test.ts
 * Path: src/main/features/engine/services/download/verticalCropRender.test.ts
 * Description: Pure arg/script builders are pinned with hand-built keyframes; the real ffmpeg
 *   binary then runs an actual render on a synthetic video and this checks that the crop
 *   genuinely MOVES over time — not just that ffmpeg exits 0 — by sampling a frame from each
 *   half of the keyframe track and checking they're meaningfully different (the same technique
 *   that was used by hand against the real binary to confirm sendcmd+crop works at all).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { cropBoxPixelsFor, cropSendCmdScript, verticalCropArgs, renderVerticalCrop, type CropBoxPixels } from "./verticalCropRender";
import type { CropKeyframe } from "../faceDetect/faceCropSmoothing";
import { runProcess } from "../segments";

test("the crop box fills the source's height for a vertical-out-of-landscape crop, even dimensions", () => {
  const box = cropBoxPixelsFor(1920, 1080, 1080 / 1920);
  assert.equal(box.height, 1080);
  assert.equal(box.width % 2, 0);
  assert.ok(Math.abs(box.width - (1080 / 1920) * 1080) < 2);
});

test("the sendcmd script has one x/y pair per keyframe, clamped inside the source frame", () => {
  const box: CropBoxPixels = { width: 200, height: 400 };
  const keyframes: CropKeyframe[] = [
    { t: 0, x: 0.01, y: 0.5 }, // near the left edge: clamped, not negative
    { t: 1, x: 0.99, y: 0.5 }, // near the right edge: clamped to sourceWidth - box.width
  ];
  const script = cropSendCmdScript(keyframes, box, 1000, 1000);
  const lines = script.split("\n");
  assert.equal(lines.length, 4);
  assert.match(lines[0], /^0\.000 crop@mycrop x '0';$/);
  assert.match(lines[2], /^1\.000 crop@mycrop x '800';$/); // 1000 - 200
});

test("verticalCropArgs builds a crop-then-scale filter and never mutates the source path in place", () => {
  const args = verticalCropArgs("/clip/in.mp4", "/work/cmds.txt", { width: 608, height: 1080 }, 1080, 1920, "/clip/out.mp4");
  const filterIdx = args.indexOf("-filter_complex");
  assert.ok(filterIdx >= 0);
  assert.match(args[filterIdx + 1], /crop@mycrop=608:1080:0:0/);
  assert.match(args[filterIdx + 1], /scale=1080:1920/);
  assert.equal(args[args.length - 1], "/clip/out.mp4");
  assert.notEqual(args[args.indexOf("-i") + 1], "/clip/out.mp4");
});

// --- real ffmpeg, real crop movement ---------------------------------------------------------

const ffmpegBin = path.resolve(process.cwd(), "resources", "bin", "ffmpeg");
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "vertical-crop-test-"));
const sourceVideo = path.join(workDir, "source.mp4");
const output = path.join(workDir, "out.mp4");

test.before(() => {
  // A spatial gradient that never changes over time (geq's expression has no `T`), unlike
  // ffmpeg's own testsrc pattern, which animates on its own — using that would let the SSIM
  // check below pass even with a broken, non-moving crop, just from the pattern's own motion.
  const res = spawnSync(
    ffmpegBin,
    ["-y", "-f", "lavfi", "-i", "color=c=black:s=640x360:d=2:r=10", "-vf", "geq=r='255*X/W':g='255*Y/H':b=128", sourceVideo],
    { windowsHide: true },
  );
  assert.equal(res.status, 0, `could not generate the synthetic source video: ${res.stderr?.toString()}`);
});

test.after(() => {
  fs.rmSync(workDir, { recursive: true, force: true });
});

test("rendering with real ffmpeg: the crop actually pans, not just a no-op that exits 0", async () => {
  const keyframes: CropKeyframe[] = [
    { t: 0, x: 0.15, y: 0.5 },
    { t: 1.5, x: 0.85, y: 0.5 },
  ];
  await renderVerticalCrop(sourceVideo, output, workDir, keyframes, 640, 360, 108, 192, { run: (args) => runProcess(ffmpegBin, args) });
  assert.ok(fs.existsSync(output));

  const frameAt = (t: number, out: string) => {
    const r = spawnSync(ffmpegBin, ["-y", "-i", output, "-ss", String(t), "-update", "1", "-frames:v", "1", out], { windowsHide: true });
    assert.equal(r.status, 0, r.stderr?.toString());
  };
  const frameA = path.join(workDir, "frame-a.png");
  const frameB = path.join(workDir, "frame-b.png");
  frameAt(0.05, frameA);
  frameAt(1.45, frameB);

  const ssim = spawnSync(ffmpegBin, ["-i", frameA, "-i", frameB, "-lavfi", "ssim", "-f", "null", "-"], { windowsHide: true, encoding: "utf8" });
  const m = ssim.stderr.match(/All:([\d.]+)/);
  assert.ok(m, `no SSIM reported: ${ssim.stderr}`);
  // A genuinely different crop window of the static gradient scores well under 1.0 (measured
  // ~0.79 by hand against the real binary); a no-op crop (same window both times, since the
  // source itself never changes) scores ~0.99. 0.95 cleanly separates the two.
  assert.ok(Number(m![1]) < 0.95, `frames too similar (SSIM ${m![1]}) for the crop to have actually moved`);
});
