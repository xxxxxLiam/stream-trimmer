/**
 * File: detectSilences.test.ts
 * Path: src/main/features/engine/services/wordTiming/detectSilences.test.ts
 * Description: detectSilences against real ffmpeg on synthetic audio with tone bursts at known times.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { detectSilences } from "./whisperRunner";
import { snapWordsToSilence } from "../../../../../common/utils/silenceSnap";

test("real ffmpeg finds the quiet between tone bursts, and snapping then puts stretched words on the tones", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "silence-"));
  const wav = path.join(dir, "a.wav");
  const ffmpeg = path.resolve(process.cwd(), "resources", "bin", "ffmpeg");
  const r = spawnSync(ffmpeg, ["-y", "-f", "lavfi", "-i", "aevalsrc=0.6*sin(2*PI*600*t)*(between(t\\,1\\,2)+between(t\\,3\\,4)):s=16000:d=5", "-ac", "1", wav]);
  assert.equal(r.status, 0);
  const spans = await detectSilences(wav);
  assert.equal(spans.length, 3, JSON.stringify(spans));
  const near = (a: number, b: number) => Math.abs(a - b) < 0.1;
  assert.ok(near(spans[0].end, 1) && near(spans[1].start, 2) && near(spans[1].end, 3) && near(spans[2].start, 4) && near(spans[2].end, 5), JSON.stringify(spans));
  // whisper-style stretched words: each runs through the quiet after it
  const snapped = snapWordsToSilence([{ text: "a", start: 0.4, end: 2.9 }, { text: "b", start: 2.9, end: 4.8 }], spans);
  assert.ok(near(snapped[0].start, 1) && near(snapped[0].end, 2) && near(snapped[1].start, 3) && near(snapped[1].end, 4), JSON.stringify(snapped));
});
