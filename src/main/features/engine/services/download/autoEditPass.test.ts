/**
 * File: autoEditPass.test.ts
 * Path: src/main/features/engine/services/download/autoEditPass.test.ts
 * Description: applyAutoEdit against the app's real bundled ffmpeg (same reasoning as
 *   clipBuild.ts's own tests: its deps are built from the real binaries, not injected, so this
 *   is a small real-ffmpeg integration test, not a faked unit test).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { resolvedFfmpeg } from "../binaries";
import { probeDurationSec, probeVideoDimensions } from "../segments";
import { applyAutoEdit, hasAutoEditWork } from "./autoEditPass";
import { getOrCreateJob } from "../progressChannel";
import { DownloadCtx } from "./jobContext";
import { Workspace } from "./workspace";

function fakeCtx(overrides: Partial<DownloadCtx>): DownloadCtx {
  return {
    jobId: "job_test",
    job: { cancelled: false },
    trackChild: () => undefined,
    totalSec: 4,
    ext: "mp4",
    ...overrides,
  } as unknown as DownloadCtx;
}

function fakeWorkspace(clipDir: string, outputPath: string): Workspace {
  return { clipDir, outputPath } as unknown as Workspace;
}

// A short real, readable video (bars, silent) so ffprobe/ffmpeg can trim and join it for real.
function makeRealClip(dir: string): string {
  const file = path.join(dir, "clip.mp4");
  execFileSync(
    resolvedFfmpeg as string,
    ["-y", "-f", "lavfi", "-i", "testsrc=duration=4:size=64x64:rate=10", "-pix_fmt", "yuv420p", file],
    { windowsHide: true },
  );
  return file;
}

test("hasAutoEditWork is false for absent, empty, or a single full-span range with no captions", () => {
  assert.equal(hasAutoEditWork(undefined), false);
  assert.equal(hasAutoEditWork({}), false);
  assert.equal(hasAutoEditWork({ keptRanges: [{ start: 0, end: 4 }] }), false);
});

test("hasAutoEditWork is true for a real cut, for captions alone, or for vertical alone", () => {
  assert.equal(hasAutoEditWork({ keptRanges: [{ start: 0, end: 1 }, { start: 2, end: 4 }] }), true);
  assert.equal(hasAutoEditWork({ captionsAss: "[Script Info]\n" }), true);
  assert.equal(hasAutoEditWork({ vertical: true }), true);
});

test("applyAutoEdit is a no-op (outputPath untouched) when there is nothing to do", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-edit-pass-"));
  const outputPath = makeRealClip(dir);
  const before = fs.readFileSync(outputPath);
  await applyAutoEdit(fakeCtx({ autoEdit: undefined }), fakeWorkspace(dir, outputPath));
  assert.deepEqual(fs.readFileSync(outputPath), before);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("applyAutoEdit cuts the kept ranges out of outputPath's own bytes and replaces it in place", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-edit-pass-"));
  const outputPath = makeRealClip(dir);
  const ctx = fakeCtx({ autoEdit: { keptRanges: [{ start: 0, end: 1 }, { start: 2, end: 4 }] } });
  await applyAutoEdit(ctx, fakeWorkspace(dir, outputPath));
  assert.ok(fs.existsSync(outputPath), "outputPath still exists, now holding the cut result");
  // Only the final file remains in clipDir; no leftover temp from the bake.
  assert.deepEqual(fs.readdirSync(dir), ["clip.mp4"]);
  // Kept 1s + 2s = 3s out of the original 4s.
  const duration = probeDurationSec(resolvedFfmpeg as string, outputPath);
  assert.ok(duration !== undefined && Math.abs(duration - 3) < 0.3, `expected ~3s, got ${duration}`);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("applyAutoEdit crops to the brief's fixed 1080x1920 when vertical is on, leaving no extra files", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-edit-pass-"));
  const outputPath = makeRealClip(dir);
  const ctx = fakeCtx({ autoEdit: { vertical: true } });
  await applyAutoEdit(ctx, fakeWorkspace(dir, outputPath));
  assert.ok(fs.existsSync(outputPath));
  assert.deepEqual(fs.readdirSync(dir), ["clip.mp4"]);
  const dims = probeVideoDimensions(resolvedFfmpeg as string, outputPath);
  assert.deepEqual(dims, { width: 1080, height: 1920 });
  fs.rmSync(dir, { recursive: true, force: true });
});

test("vertical sits alongside a pause cut: both apply, and the result is still 1080x1920", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-edit-pass-"));
  const outputPath = makeRealClip(dir);
  const ctx = fakeCtx({ autoEdit: { keptRanges: [{ start: 0, end: 1 }, { start: 2, end: 4 }], vertical: true } });
  await applyAutoEdit(ctx, fakeWorkspace(dir, outputPath));
  assert.deepEqual(fs.readdirSync(dir), ["clip.mp4"]);
  const dims = probeVideoDimensions(resolvedFfmpeg as string, outputPath);
  assert.deepEqual(dims, { width: 1080, height: 1920 });
  const duration = probeDurationSec(resolvedFfmpeg as string, outputPath);
  assert.ok(duration !== undefined && Math.abs(duration - 3) < 0.3, `expected ~3s, got ${duration}`);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("word-timing step 5 fallback: pauseSetting with no keptRanges tries to time the clip's own audio; when whisper-cli isn't bundled (this sandbox), it fails safely to a no-op rather than crashing the download", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-edit-pass-"));
  const outputPath = makeRealClip(dir);
  const before = fs.readFileSync(outputPath);
  const ctx = fakeCtx({ autoEdit: { pauseSetting: "natural" } });
  await applyAutoEdit(ctx, fakeWorkspace(dir, outputPath));
  // No whisper-cli bundled here -> computeAutoEditFromAudio returns undefined -> effectiveAutoEdit
  // stays as the renderer sent it (no real keptRanges) -> hasAutoEditWork is false -> no-op, same
  // bytes, same as "nothing to do" above. Never throws.
  assert.deepEqual(fs.readFileSync(outputPath), before);
  assert.equal(ctx.autoEditWords, undefined, "no words saved when nothing was actually computed");
  // Confirms the fallback was actually ATTEMPTED (not just that the end result happens to match
  // the no-op case) — "Timing words" is the last progress message published, since nothing else
  // ran after the (failed) attempt.
  assert.equal(getOrCreateJob(ctx.jobId).last.message, "Timing words");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("every auto-edited clip with pause cuts on re-times via Whisper, even one the renderer already cut well — but a failed/unbundled re-time never leaves the clip worse off than the renderer's own good result", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-edit-pass-"));
  const outputPath = makeRealClip(dir);
  // Same pauseSetting as the fallback test above, but this time keptRanges ALREADY carries real
  // work (as if the renderer's own transcript had reliable timing) — Liam's card means this now
  // STILL attempts a Whisper re-time (so repeat-cuts could run on it too), but since whisper-cli
  // isn't bundled in this sandbox, the attempt fails and must fall back to the renderer's own
  // already-good keptRanges, not a cruder/worse silencedetect guess.
  const ctx = fakeCtx({ autoEdit: { pauseSetting: "natural", keptRanges: [{ start: 0, end: 1 }, { start: 2, end: 4 }] } });
  // Capture every progress message published during the run (more happen after it, since the
  // real cut still proceeds) — a fake SSE client is the only way getOrCreateJob exposes history.
  const seen: (string | undefined)[] = [];
  const fakeClient = { write: (chunk: string) => seen.push(/"message":"([^"]*)"/.exec(chunk)?.[1]) } as unknown as import("express").Response;
  getOrCreateJob(ctx.jobId).clients.add(fakeClient);
  await applyAutoEdit(ctx, fakeWorkspace(dir, outputPath));
  // Confirms the re-time was actually ATTEMPTED (this is the behavior change under test, not just
  // that the end result happens to match the old "never triggers" assumption).
  assert.ok(seen.includes("Timing words"), `expected a "Timing words" step among ${JSON.stringify(seen)}`);
  const duration = probeDurationSec(resolvedFfmpeg as string, outputPath);
  assert.ok(duration !== undefined && Math.abs(duration - 3) < 0.3, `expected the renderer's own cut (~3s) preserved, got ${duration}`);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("a failed bake throws and leaves nothing extra behind in the clip folder", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-edit-pass-"));
  const outputPath = makeRealClip(dir);
  // Deleting the input ffmpeg is about to burn from forces a real, deterministic failure.
  fs.rmSync(outputPath);
  const ctx = fakeCtx({ autoEdit: { captionsAss: "[Script Info]\n" } });
  await assert.rejects(
    applyAutoEdit(ctx, fakeWorkspace(dir, outputPath)),
    (e: any) => e.autoEditFailed === true,
  );
  assert.equal(fs.existsSync(outputPath), false, "nothing was put back at outputPath");
  assert.deepEqual(fs.readdirSync(dir), [], "the failed bake's temp ASS file was cleaned up, nothing else written");
  fs.rmSync(dir, { recursive: true, force: true });
});
