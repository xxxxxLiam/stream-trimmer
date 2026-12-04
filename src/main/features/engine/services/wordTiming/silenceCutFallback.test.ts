import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { resolvedFfmpeg } from "../binaries";
import { silenceCutRanges } from "./silenceCutFallback";

const fakeStderr = (lines: string[]) => async () => ({ code: 0, stderr: lines.join("\n") });

test("parses silence_start/silence_end pairs into kept ranges, padded 0.1s on each side", async () => {
  const result = await silenceCutRanges(
    "ffmpeg",
    "v.mp4",
    4,
    "natural",
    fakeStderr(["[silencedetect] silence_start: 1", "[silencedetect] silence_end: 2.9 | silence_duration: 1.9"]),
  );
  assert.deepEqual(result, [{ start: 0, end: 1.1 }, { start: 2.8, end: 4 }]);
});

test("no silence found: returns undefined, same as nothing to cut", async () => {
  const result = await silenceCutRanges("ffmpeg", "v.mp4", 4, "natural", fakeStderr(["nothing here"]));
  assert.equal(result, undefined);
});

test("negative control: a cut shorter than the two 0.1s pads leave is dropped, not turned into a zero/negative-length range", async () => {
  // 0.15s of silence leaves only 0.15 - 0.2 = negative after padding both sides.
  const result = await silenceCutRanges(
    "ffmpeg",
    "v.mp4",
    4,
    "natural",
    fakeStderr(["silence_start: 2", "silence_end: 2.15"]),
  );
  assert.equal(result, undefined, "a single too-short cut leaves only the original one range, which is 'nothing to cut'");
});

test("real ffmpeg: finds the real 2s silence in a generated clip and keeps the two non-silent ends", async () => {
  if (!resolvedFfmpeg) return test.skip?.();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "silence-fallback-"));
  const file = path.join(dir, "clip.mp4");
  try {
    // 1s of tone, 2s of silence, 1s of tone — anullsrc for the silent middle, sine for the tone ends.
    execFileSync(
      resolvedFfmpeg as string,
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=440:duration=1",
        "-f",
        "lavfi",
        "-i",
        "aevalsrc=0:duration=2",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=440:duration=1",
        "-f",
        "lavfi",
        "-i",
        "testsrc=duration=4:size=64x64:rate=10",
        "-filter_complex",
        "[0:a][1:a][2:a]concat=n=3:v=0:a=1[aout]",
        "-map",
        "[aout]",
        "-map",
        "3:v",
        "-shortest",
        file,
      ],
      { windowsHide: true },
    );
    const result = await silenceCutRanges(resolvedFfmpeg as string, file, 4, "natural");
    assert.ok(result, "real silencedetect found the generated 2s gap");
    assert.equal(result!.length, 2, `expected two kept ranges around the silence, got ${JSON.stringify(result)}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
