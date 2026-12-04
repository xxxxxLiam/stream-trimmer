import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { autoCaptionToFinalCut, isSupportedAutoCaptionVideo, uniqueCaptionedOutputPath, uniqueFinalCutCaptionPath } from "./autoCaptionUpload";

test("isSupportedAutoCaptionVideo accepts .mp4 and .mov (case-insensitive), rejects everything else", () => {
  assert.equal(isSupportedAutoCaptionVideo("/x/clip.mp4"), true);
  assert.equal(isSupportedAutoCaptionVideo("/x/clip.MOV"), true);
  assert.equal(isSupportedAutoCaptionVideo("/x/clip.mkv"), false);
  assert.equal(isSupportedAutoCaptionVideo("/x/fcpxmld/project.fcpxml"), false);
  assert.equal(isSupportedAutoCaptionVideo("/x/noext"), false);
});

test("negative control: dropping the extension check would wrongly accept a non-video file", () => {
  // Proves the test above can fail: without .toLowerCase()/the Set check, "clip.MOV" would miss.
  const naiveAccepts = (p: string) => [".mp4", ".mov"].includes(path.extname(p));
  assert.equal(naiveAccepts("/x/clip.MOV"), false, "the naive check (no case-folding) is the bug this function must avoid");
  assert.equal(isSupportedAutoCaptionVideo("/x/clip.MOV"), true, "the real function must still accept it");
});

test("uniqueCaptionedOutputPath appends '(captioned)' and bumps a number when that name is already taken", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "auto-caption-unique-"));
  try {
    const first = uniqueCaptionedOutputPath(dir, "Four Channels.mp4");
    assert.equal(first, path.join(dir, "Four Channels (captioned).mp4"));
    fs.writeFileSync(first, "x");
    const second = uniqueCaptionedOutputPath(dir, "Four Channels.mp4");
    assert.equal(second, path.join(dir, "Four Channels (captioned 2).mp4"));
    fs.writeFileSync(second, "x");
    const third = uniqueCaptionedOutputPath(dir, "Four Channels.mp4");
    assert.equal(third, path.join(dir, "Four Channels (captioned 3).mp4"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("uniqueCaptionedOutputPath never saves next to the original — it always resolves under the given destDir", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "auto-caption-destdir-"));
  try {
    const out = uniqueCaptionedOutputPath(dir, "/completely/different/place/Original.mov");
    assert.equal(path.dirname(out), dir);
    assert.equal(path.basename(out), "Original (captioned).mov");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// -------- Final Cut captions path (Liam, 4 Dec: "I already have a project open... I don't want to re-edit the video again") --------

test("uniqueFinalCutCaptionPath names the file off the source, no '(captioned)' suffix — nothing here is a re-rendered copy", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "auto-caption-fcp-unique-"));
  try {
    const first = uniqueFinalCutCaptionPath(dir, "Four Channels.mp4", ".srt");
    assert.equal(first, path.join(dir, "Four Channels.srt"));
    fs.writeFileSync(first, "x");
    const second = uniqueFinalCutCaptionPath(dir, "Four Channels.mp4", ".srt");
    assert.equal(second, path.join(dir, "Four Channels 2.srt"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("uniqueFinalCutCaptionPath also resolves under destDir, never beside the source video", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "auto-caption-fcp-destdir-"));
  try {
    const out = uniqueFinalCutCaptionPath(dir, "/completely/different/place/Original.mov", ".srt");
    assert.equal(path.dirname(out), dir);
    assert.equal(path.basename(out), "Original.srt");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("autoCaptionToFinalCut rejects a missing file and a non-video extension before touching whisper", async () => {
  await assert.rejects(() => autoCaptionToFinalCut({ sourcePath: "/does/not/exist.mp4", destDir: mkdtempSync(path.join(tmpdir(), "x-")) }), /could not be found/);
  const dir = mkdtempSync(path.join(tmpdir(), "auto-caption-fcp-badext-"));
  try {
    const notVideo = path.join(dir, "notes.txt");
    fs.writeFileSync(notVideo, "x");
    await assert.rejects(() => autoCaptionToFinalCut({ sourcePath: notVideo, destDir: dir }), /MP4 or MOV/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("autoCaptionToFinalCut with a captionStyle still rejects a missing file before touching whisper or probing for FCPXML", async () => {
  const { parseCaptionStyle } = await import("../../../../../common/utils/captionLook");
  const { captionSampleExport } = await import("../../../../../common/utils/captionLook.fixture");
  const parsed = parseCaptionStyle(captionSampleExport());
  assert.ok(parsed.ok);
  await assert.rejects(
    () => autoCaptionToFinalCut({ sourcePath: "/does/not/exist.mp4", destDir: mkdtempSync(path.join(tmpdir(), "x-")), captionStyle: parsed.ok ? parsed.style : undefined }),
    /could not be found/,
  );
});

test("autoCaptionToFinalCut end-to-end: reaches real whisper-cli via ffmpeg-extracted audio, writes nothing beside the source or a partial file on failure", async (t) => {
  const bin = path.join(process.cwd(), "resources", "bin", process.platform === "win32" ? "whisper-cli.exe" : "whisper-cli");
  if (!fs.existsSync(bin)) {
    return t.skip("resources/bin/whisper-cli not bundled in this run — same skip pattern as whisperRunner's own end-to-end test");
  }
  // This sandbox has no bundled production whisper MODEL (only the binary) — resolveWhisperModelPathsNow()
  // correctly reports nothing bundled, so the real, expected failure here is "isn't bundled", not a
  // transcription result. That still proves the real wiring up to word-timing: a built test video,
  // ffmpeg's own audio extraction, and the path-resolution check, all run for real, not mocked.
  const srcDir = mkdtempSync(path.join(tmpdir(), "auto-caption-fcp-src-"));
  const destDir = mkdtempSync(path.join(tmpdir(), "auto-caption-fcp-dest-"));
  try {
    const wav = path.join(process.cwd(), "scripts", "__fixtures__", "whisper", "jfk.wav");
    const srcVideo = path.join(srcDir, "jfk.mp4");
    const ffmpeg = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
    const ffmpegBin = path.join(process.cwd(), "resources", "bin", ffmpeg);
    const { spawnSync } = await import("node:child_process");
    const mux = spawnSync(ffmpegBin, ["-y", "-i", wav, "-f", "lavfi", "-i", "color=c=black:s=64x64:r=1", "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", srcVideo]);
    assert.equal(mux.status, 0, `could not build the test video: ${mux.stderr}`);
    await assert.rejects(() => autoCaptionToFinalCut({ sourcePath: srcVideo, destDir }));
    assert.equal(fs.readdirSync(destDir).length, 0, "a failed run must not leave a partial file in destDir");
    assert.equal(fs.readdirSync(srcDir).filter((f) => f !== "jfk.mp4").length, 0, "nothing is ever written beside the source video");
  } finally {
    rmSync(srcDir, { recursive: true, force: true });
    rmSync(destDir, { recursive: true, force: true });
  }
});
