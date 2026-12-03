/**
 * File: pauseCuts.test.ts
 * Path: src/renderer/src/shared/utils/pauseCuts.test.ts
 * Description: Tests for the auto-edit pause-cut rule (briefs/engine-auto-edit-phase1.md item 1).
 */
import assert from "node:assert/strict";
import test from "node:test";
import type { TranscriptLine, TranscriptWord } from "./clip";
import { applyPauseCuts, pauseCutRanges, type PauseSetting } from "./pauseCuts";

const w = (start: number, end: number) => ({ start, end });

function line(words: TranscriptWord[]): TranscriptLine {
  return { start: words[0]?.start ?? 0, end: words[words.length - 1]?.end ?? 0, text: words.map((x) => x.text).join(" "), words };
}
const word = (start: number, end: number, text: string): TranscriptWord => ({ start, end, text });

test("off keeps the whole range, even with long pauses in it", () => {
  const words = [w(0, 1), w(5, 6)];
  assert.deepEqual(pauseCutRanges(words, "off", { start: 0, end: 6 }), [{ start: 0, end: 6 }]);
});

test("no words keeps the whole range", () => {
  assert.deepEqual(pauseCutRanges([], "natural", { start: 0, end: 10 }), [{ start: 0, end: 10 }]);
});

test("a gap at or over the Natural threshold (0.35s) is cut, keeping 0.1s on each side", () => {
  const words = [w(0, 1), w(1.5, 2)]; // 0.5s gap
  const out = pauseCutRanges(words, "natural", { start: 0, end: 2 });
  assert.deepEqual(out, [
    { start: 0, end: 1.1 },
    { start: 1.4, end: 2 },
  ]);
});

test("negative control: a gap under the Natural threshold is left alone", () => {
  const words = [w(0, 1), w(1.3, 2)]; // 0.3s gap, under 0.35s
  assert.deepEqual(pauseCutRanges(words, "natural", { start: 0, end: 2 }), [{ start: 0, end: 2 }]);
});

test("Tight (0.2s) cuts a gap Natural would leave alone", () => {
  const words = [w(0, 1), w(1.25, 2)]; // 0.25s gap: under Natural, at/over Tight
  const tight = pauseCutRanges(words, "tight", { start: 0, end: 2 });
  const natural = pauseCutRanges(words, "natural", { start: 0, end: 2 });
  assert.equal(tight.length, 2, "Tight cuts it");
  assert.equal(natural.length, 1, "Natural does not");
});

test("several pauses give several kept ranges, in time order, none overlapping a cut", () => {
  const words = [w(0, 1), w(1.5, 2.5), w(5, 6)]; // 0.5s gap, then 2.5s gap
  const out = pauseCutRanges(words, "natural", { start: 0, end: 6 });
  assert.deepEqual(out, [
    { start: 0, end: 1.1 },
    { start: 1.4, end: 2.6 },
    { start: 4.9, end: 6 },
  ]);
});

test("a cut never reaches into a word: the kept edges sit outside both words, never between start and end", () => {
  const words = [w(0, 1), w(1.5, 2)];
  const [first, second] = pauseCutRanges(words, "natural", { start: 0, end: 2 });
  assert.ok(first.end > 1, "first word (ends at 1) is fully kept");
  assert.ok(second.start < 1.5, "second word (starts at 1.5) is fully kept");
});

test("unordered words are sorted by start before gaps are measured", () => {
  const words = [w(1.5, 2), w(0, 1)]; // reversed
  const out = pauseCutRanges(words, "natural", { start: 0, end: 2 });
  assert.deepEqual(out, [
    { start: 0, end: 1.1 },
    { start: 1.4, end: 2 },
  ]);
});

for (const setting of ["natural", "tight"] as const satisfies readonly PauseSetting[]) {
  test(`${setting}: a gap too small to leave anything after both pads is left uncut`, () => {
    // 0.2s gap with Natural's 0.35s threshold never reaches this branch; this exercises the
    // "fits the threshold but the pads would meet or cross" guard directly at Tight's own edge.
    const words = [w(0, 1), w(1.2, 2)]; // exactly 0.2s gap: pads of 0.1s each meet with nothing between
    const out = pauseCutRanges(words, setting, { start: 0, end: 2 });
    if (setting === "tight") assert.deepEqual(out, [{ start: 0, end: 2 }], "pads would meet exactly: no cut made");
    else assert.deepEqual(out, [{ start: 0, end: 2 }], "under Natural's threshold: no cut made");
  });
}

// --- applyPauseCuts: item 2, wiring the cuts to a clip's own section ranges -------------------

test("applyPauseCuts off returns the clip's own ranges unchanged, even with pauses inside them", () => {
  const lines = [line([word(0, 1, "hi"), word(5, 6, "there")])];
  const ranges = [{ start: 0, end: 6 }];
  assert.deepEqual(applyPauseCuts(lines, ranges, "off"), ranges);
});

test("applyPauseCuts cuts a pause inside a single section, same as pauseCutRanges directly", () => {
  const lines = [line([word(0, 1, "hi"), word(1.5, 2, "there")])]; // 0.5s gap
  const out = applyPauseCuts(lines, [{ start: 0, end: 2 }], "natural");
  assert.deepEqual(out, [
    { start: 0, end: 1.1 },
    { start: 1.4, end: 2 },
  ]);
});

test("applyPauseCuts cuts each given section on its own: a word is never claimed by the wrong one", () => {
  // Two back-to-back sections sharing the point at 2: the pause at 1.5-2 (inside section A) must
  // not be seen as a pause that also belongs to section B, and section B's own word stays put.
  const lines = [line([word(0, 1, "hi"), word(1.9, 2, "x"), word(2, 2.3, "there")])];
  const out = applyPauseCuts(lines, [{ start: 0, end: 2 }, { start: 2, end: 2.3 }], "natural");
  // Section A: "hi" then "x" with a 0.9s gap, cut; section B: just "there", no pause, untouched.
  assert.equal(out.length, 3);
  assert.deepEqual(out[0], { start: 0, end: 1.1 });
  assert.ok(Math.abs(out[1].start - 1.8) < 1e-9, "0.1s pad kept before the gap");
  assert.equal(out[1].end, 2);
  assert.deepEqual(out[2], { start: 2, end: 2.3 });
});

test("negative control: without applyPauseCuts, a clip's own ranges would keep the pause", () => {
  const lines = [line([word(0, 1, "hi"), word(1.5, 2, "there")])];
  const ranges = [{ start: 0, end: 2 }];
  assert.deepEqual(ranges, [{ start: 0, end: 2 }], "the raw range still spans the whole pause");
  assert.notDeepEqual(applyPauseCuts(lines, ranges, "natural"), ranges, "applyPauseCuts actually changes it");
});
