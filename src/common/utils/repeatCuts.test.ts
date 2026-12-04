/**
 * File: repeatCuts.test.ts
 * Path: src/common/utils/repeatCuts.test.ts
 * Description: Pure unit tests for repeatCuts.ts's immediate-repeat, restart and filler detection,
 *   and the 40% cap. No ffmpeg, no fixtures beyond hand-built word lists with known expected cuts.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { repeatCutRanges, type TimedWord } from "./repeatCuts";

/** Builds a word list from "word@start-end" tokens, e.g. "I@0-0.2" "I@0.2-0.4" "think@0.4-0.8". */
function words(...tokens: string[]): TimedWord[] {
  return tokens.map((t) => {
    const [text, times] = t.split("@");
    const [start, end] = times.split("-").map(Number);
    return { text, start, end };
  });
}

test("no repeats, restarts or fillers: no cuts", () => {
  const w = words("hello@0-0.3", "there@0.3-0.6", "friend@0.6-1.0");
  assert.deepEqual(repeatCutRanges(w, { start: 0, end: 1.0 }), []);
});

test("an immediate 1-word repeat cuts the earlier occurrence, keeps the last", () => {
  const w = words("I@0-0.2", "I@0.2-0.4", "think@0.4-0.8");
  const cuts = repeatCutRanges(w, { start: 0, end: 0.8 });
  assert.equal(cuts.length, 1);
  // cut spans the first "I" (index 0), padded into the next kept word ("I" at index 1)
  assert.equal(cuts[0].start, 0);
  closeTo(cuts[0].end, 0.2 - 0.1);
});

test("an immediate 2-word repeat ('you know you know') cuts the first pair as one repeat", () => {
  const w = words("you@0-0.2", "know@0.2-0.4", "you@0.4-0.6", "know@0.6-0.8", "right@0.8-1.0");
  const cuts = repeatCutRanges(w, { start: 0, end: 1.0 });
  assert.equal(cuts.length, 1);
  assert.equal(cuts[0].start, 0);
  closeTo(cuts[0].end, 0.4 - 0.1);
});

test("a restart ('we went to the... we drove to the') cuts the abandoned first run", () => {
  const w = words("we@0-0.2", "went@0.2-0.4", "to@0.4-0.6", "the@0.6-0.8", "we@0.8-1.0", "drove@1.0-1.2", "to@1.2-1.4", "the@1.4-1.6", "store@1.6-2.0");
  const cuts = repeatCutRanges(w, { start: 0, end: 2.0 });
  assert.equal(cuts.length, 1);
  assert.equal(cuts[0].start, 0);
  closeTo(cuts[0].end, 0.8 - 0.1);
});

test("a standalone filler word is cut", () => {
  const w = words("so@0-0.3", "um@0.5-0.8", "yeah@1.0-1.3");
  const cuts = repeatCutRanges(w, { start: 0, end: 1.3 });
  assert.equal(cuts.length, 1);
  closeTo(cuts[0].start, 0.3 + 0.1);
  closeTo(cuts[0].end, 1.0 - 0.1);
});

test("fillers are case-insensitive and cover um/uh/erm", () => {
  // A long range (well beyond the words' own span) keeps the 40% cap from biting here — the cap
  // itself gets its own dedicated test below.
  const w = words("Um@0-0.2", "so@0.45-0.65", "Uh@0.9-1.1", "yeah@1.35-1.55", "erm@1.8-2.0", "ok@2.25-2.45");
  const cuts = repeatCutRanges(w, { start: 0, end: 20 });
  assert.equal(cuts.length, 3);
});

test("the 40% cap drops the latest cuts once candidate cuts would remove too much", () => {
  // Four separated filler words of ~0.1s "cut core" each, well spread out so pads don't merge.
  // Clip is 2s long: a 40% cap is 0.8s. Each filler cut (after padding) removes about 0.1s, so
  // four of them (~0.4s) would normally fit — scale it up so the cap actually has to bite.
  const w = words(
    "a@0-1",
    "um@1-5",
    "b@5-6",
    "um@6-10",
    "c@10-11",
    "um@11-15",
    "d@15-16",
    "um@16-20",
    "e@20-21",
  );
  const cuts = repeatCutRanges(w, { start: 0, end: 21 });
  const totalCut = cuts.reduce((sum, r) => sum + (r.end - r.start), 0);
  assert.ok(totalCut <= 21 * 0.4 + 1e-9, `expected total cut <= 8.4s, got ${totalCut}`);
  // without the cap all 4 fillers would be cut; with it, at least one must have been dropped
  assert.ok(cuts.length < 4, `expected the cap to drop at least one cut, got ${cuts.length} cuts`);
});

test("cuts are returned in time order", () => {
  const w = words("um@0-0.3", "a@0.5-0.8", "b@1.0-1.3", "um@1.5-1.8", "c@2.0-2.3");
  const cuts = repeatCutRanges(w, { start: 0, end: 2.3 });
  assert.equal(cuts.length, 2);
  assert.ok(cuts[0].start < cuts[1].start);
});

function closeTo(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `expected ~${expected}, got ${actual}`);
}
