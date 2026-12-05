/**
 * File: scriptCutFrames.test.ts
 * Path: src/main/features/engine/services/download/scriptCutFrames.test.ts
 * Description: Script-cut plan §4 "frames" row, with real ffmpeg. A synthetic clip has a tone burst
 *   for every "word" at a known, deliberately not frame-aligned time. The script cut's kept ranges
 *   are rendered on BOTH paths (the baked MP4's renderAutoEdit, and the pieces Final Cut gets from
 *   buildFcpxml) and the decoded audio is checked: every kept tone survives whole, nothing cut
 *   leaks through. A nearest-frame rounding control proves the check can see a shaved word.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { renderAutoEdit } from "./autoEditRender";
import { runProcess, type JoinDeps } from "../segments";
import { scriptCuts, type TimedWord } from "../../../../../common/utils/scriptCuts";
import { buildFcpxml } from "../../../../../renderer/src/shared/utils/fcpxml";

const ffmpegBin = path.resolve(process.cwd(), "resources", "bin", "ffmpeg");
const work = fs.mkdtempSync(path.join(os.tmpdir(), "script-cut-frames-"));
const source = path.join(work, "source.mp4");
const FPS = 30;
const DURATION = 14;

// Every word is a 1 kHz burst at its own time. Times are not frame aligned (frame = 33.3 ms).
// "plan" runs straight into the cut word "aside" (zero gap), the case frame rounding can shave.
const WORDS: (TimedWord & { keep: boolean })[] = [
  { text: "so", start: 0.5, end: 0.8, keep: true },
  { text: "um", start: 1.3, end: 1.55, keep: false },
  { text: "the", start: 2.0, end: 2.3, keep: true },
  { text: "plan", start: 2.3, end: 2.7767, keep: true },
  { text: "aside", start: 2.7767, end: 3.2, keep: false },
  { text: "works", start: 3.9, end: 4.3433, keep: true },
  { text: "well", start: 4.4, end: 4.9, keep: true },
  { text: "trust", start: 6.6, end: 7.0, keep: false },
  { text: "me", start: 7.9, end: 8.2767, keep: true },
];
const SCRIPT = "So the plan works well. Me";

function tone(words: { start: number; end: number }[]): string {
  return words.map((w) => `between(t\\,${w.start}\\,${w.end})`).join("+");
}

test.before(() => {
  const r = spawnSync(
    ffmpegBin,
    ["-y", "-f", "lavfi", "-i", `testsrc=size=160x90:rate=${FPS}:duration=${DURATION}`, "-f", "lavfi", "-i", `aevalsrc=0.6*sin(2*PI*1000*t)*(${tone(WORDS)}):s=48000:d=${DURATION}`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", source],
    { windowsHide: true },
  );
  assert.equal(r.status, 0, `could not build the tone source: ${r.stderr?.toString()}`);
});
test.after(() => fs.rmSync(work, { recursive: true, force: true }));

const deps: JoinDeps = {
  run: (args) => runProcess(ffmpegBin, args),
  probeDuration: (file) => {
    const r = spawnSync(ffmpegBin, ["-i", file], { encoding: "utf8" });
    const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr);
    return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : undefined;
  },
  log: () => {},
};

/** 5 ms RMS windows of the mono 8 kHz decode; "active" is clearly above the encoder's noise. */
function activity(file: string): boolean[] {
  const r = spawnSync(ffmpegBin, ["-v", "error", "-i", file, "-vn", "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], { maxBuffer: 1 << 26 });
  assert.equal(r.status, 0);
  const buf = r.stdout as Buffer;
  const win = 20; // 2.5 ms at 8 kHz
  const out: boolean[] = [];
  for (let i = 0; i + win <= buf.length / 2; i += win) {
    let sum = 0;
    for (let j = 0; j < win; j++) { const v = buf.readInt16LE((i + j) * 2) / 32768; sum += v * v; }
    out.push(Math.sqrt(sum / win) > 0.2);
  }
  return out;
}

/** Contiguous sounding stretches as [start, length] seconds (2.5 ms windows). */
function bursts(a: boolean[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < a.length; i++) {
    if (!a[i]) continue;
    let j = i;
    while (j < a.length && a[j]) j++;
    out.push([+(i * 0.0025).toFixed(4), +((j - i) * 0.0025).toFixed(4)]);
    i = j;
  }
  return out;
}

/** The bursts the kept words should make: words that touch (under 10 ms apart) are one burst. */
function expectedBursts(): number[] {
  const out: number[] = [];
  let prevEnd = -1;
  for (const w of WORDS.filter((x) => x.keep)) {
    if (out.length && w.start - prevEnd < 0.01) out[out.length - 1] += w.end - w.start;
    else out.push(w.end - w.start);
    prevEnd = w.end;
  }
  return out;
}

/**
 * Reasons the render is wrong: a missing or extra burst (a cut word leaked or a kept one vanished),
 * a burst shorter than its words (shaved; 4 ms of slack for the encoder's edge), or longer by more
 * than one frame (a cut neighbour leaking past a zero-gap word is the one allowed overshoot).
 */
function problems(file: string): string[] {
  const got = bursts(activity(file));
  const want = expectedBursts();
  if (got.length !== want.length) return [`${got.length} bursts of sound, expected ${want.length}`];
  const bad: string[] = [];
  want.forEach((len, i) => {
    const d = got[i][1] - len;
    if (d < -0.004) bad.push(`burst ${i + 1} is ${(-d * 1000).toFixed(1)} ms short: a kept word was shaved`);
    if (d > 1 / FPS + 0.004) bad.push(`burst ${i + 1} is ${(d * 1000).toFixed(1)} ms long: a cut word leaked`);
  });
  return bad;
}

const cut = scriptCuts([{ spanStart: 0, spanEnd: DURATION, script: SCRIPT }], WORDS.map(({ text, start, end }) => ({ text, start, end })), "off");

test("the script cut keeps exactly the wanted words, with the cut ones outside every range", () => {
  assert.deepEqual(cut.words.map((w) => w.text.toLowerCase().replace(/\W/g, "")), ["so", "the", "plan", "works", "well", "me"]);
  for (const w of WORDS.filter((x) => !x.keep && x.text !== "aside")) {
    assert.ok(!cut.keptRanges.some((r) => w.start < r.end && w.end > r.start), `${w.text} must be cut`);
  }
});

test("baked path: renderAutoEdit with the script cut's ranges keeps every tone whole", async () => {
  const out = path.join(work, "baked.mp4");
  const dir = fs.mkdtempSync(path.join(work, "b-"));
  await renderAutoEdit({ file: source, keptRanges: cut.keptRanges }, out, dir, deps);
  assert.deepEqual(problems(out), []);
});

/** The pieces buildFcpxml gives Final Cut, read back as source ranges (start, duration in frames). */
function fcpPieces(ranges: { start: number; end: number }[]): { start: number; end: number }[] {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{
      id: "M-1", label: "t", path: source, segments: [{ start: 0, end: DURATION }], sourceUrl: "https://example.test",
      media: { width: 160, height: 90, fps: { num: FPS, den: 1 }, durationSec: DURATION, hasAudio: true, audioRate: "48k", audioChannels: 1 },
      captionWords: cut.words, keptRanges: ranges,
    }],
    project: { eventName: "Exports", namePattern: "{clipId}", timeline: { kind: "vertical", width: 1080, height: 1920, fps: "30" } },
  });
  const sec = (v: string) => { const m = /^(\d+)(?:\/(\d+))?s$/.exec(v); assert.ok(m, v); return Number(m![1]) / Number(m![2] ?? 1); };
  return [...xml.matchAll(/<asset-clip ref="a1" offset="[^"]+"[^>]*start="([^"]+)" duration="([^"]+)"/g)].map((m) => ({ start: sec(m[1]), end: sec(m[1]) + sec(m[2]) }));
}

test("Final Cut path: the pieces buildFcpxml writes, rendered, keep every tone whole", async () => {
  const pieces = fcpPieces(cut.keptRanges);
  assert.equal(pieces.length, cut.keptRanges.length);
  const out = path.join(work, "fcp.mp4");
  const dir = fs.mkdtempSync(path.join(work, "f-"));
  await renderAutoEdit({ file: source, keptRanges: pieces }, out, dir, deps);
  assert.deepEqual(problems(out), []);
});

test("control: the same ranges rounded to the NEAREST frame shave a word, and the check sees it", async () => {
  const nearest = cut.keptRanges.map((r) => ({ start: Math.round(r.start * FPS) / FPS, end: Math.round(r.end * FPS) / FPS }));
  const out = path.join(work, "nearest.mp4");
  const dir = fs.mkdtempSync(path.join(work, "n-"));
  await renderAutoEdit({ file: source, keptRanges: nearest }, out, dir, deps);
  assert.notDeepEqual(problems(out), [], "nearest rounding must shave at least one word, or this test cannot fail");
});
