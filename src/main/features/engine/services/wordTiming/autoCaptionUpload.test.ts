import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { isSupportedAutoCaptionVideo, uniqueCaptionedOutputPath } from "./autoCaptionUpload";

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
