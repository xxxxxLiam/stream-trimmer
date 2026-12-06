/**
 * File: scriptCuts.test.ts
 * Path: src/common/utils/scriptCuts.test.ts
 * Description: The word-list cases of plans/script-cut-plan.md §4 step 4: asides, an interviewer
 *   line, "I I think", a false start, "um", a retake (the later take wins), numbers, contractions,
 *   a misheard name, a common word never matched to a far spot, sections out of order, and the
 *   90% gate.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { scriptCuts, tokensOf, type TimedWord } from "./scriptCuts";

/** "a b c" said back to back at 0.3s a word, from `at`, with `gap` seconds of silence before each word index in `pauses`. */
function said(text: string, at = 0, pauses: Record<number, number> = {}): TimedWord[] {
  let t = at;
  return text.split(" ").map((w, i) => {
    t += pauses[i] ?? 0;
    const word = { text: w, start: t, end: t + 0.25 };
    t += 0.3;
    return word;
  });
}
const keptText = (heard: TimedWord[], ranges: { start: number; end: number }[]) =>
  heard.filter((w) => ranges.some((r) => w.start >= r.start && w.end <= r.end)).map((w) => w.text).join(" ");
const one = (script: string, heard: TimedWord[], pause: "off" | "natural" | "tight" = "off") =>
  scriptCuts([{ spanStart: 0, spanEnd: 100, script }], heard, pause);

test("an aside in the middle is cut, the script's words are kept", () => {
  const heard = said("so the ship was sinking oh wait let me start that bit again and everyone ran");
  const r = one("So the ship was sinking and everyone ran.", heard);
  assert.equal(keptText(heard, r.keptRanges), "so the ship was sinking and everyone ran");
  assert.equal(r.keptRanges.length, 2);
  assert.deepEqual(r.sectionsSkipped, []);
});

test("an interviewer's line before the answer is cut", () => {
  const heard = said("what do you think about that well zuhd means leaving the world behind");
  const r = one("Zuhd means leaving the world behind", heard);
  assert.equal(keptText(heard, r.keptRanges), "zuhd means leaving the world behind");
});

test("'I I think': the repeated word is cut, the later one kept", () => {
  const heard = said("and I I think it matters");
  const r = one("and I think it matters", heard);
  assert.equal(keptText(heard, r.keptRanges), "and I think it matters");
  assert.equal(r.words.find((w) => w.text === "I")!.start, heard[2].start, "the later 'I' is the one kept");
});

test("a false start is cut", () => {
  const heard = said("the prophet the prophet said be in this world like a stranger");
  const r = one("The Prophet said be in this world like a stranger", heard);
  assert.equal(keptText(heard, r.keptRanges), "the prophet said be in this world like a stranger");
});

test("a filler is cut", () => {
  const heard = said("he gave um everything away");
  const r = one("He gave everything away", heard);
  assert.equal(keptText(heard, r.keptRanges), "he gave everything away");
});

test("a retake keeps the later take", () => {
  const heard = said("this is the point this is the point");
  const r = one("This is the point", heard);
  assert.equal(r.words[0].start, heard[4].start);
  assert.equal(keptText(heard, r.keptRanges), "this is the point");
});

test("numbers and contractions match either way", () => {
  assert.deepEqual(tokensOf("10"), ["ten"]);
  assert.deepEqual(tokensOf("Don't"), ["do", "not"]);
  const heard = said("he waited ten years and do not forget it");
  const r = one("He waited 10 years and don't forget it", heard);
  assert.deepEqual(r.sectionsSkipped, []);
  assert.equal(keptText(heard, r.keptRanges), "he waited ten years and do not forget it");
});

test("a misheard name still matches, and the caption keeps the script's spelling", () => {
  const heard = said("the meaning of zood is simple");
  const r = one("The meaning of Zuhd is simple", heard);
  assert.deepEqual(r.sectionsSkipped, []);
  assert.ok(r.words.some((w) => w.text === "Zuhd"));
  assert.ok(!r.words.some((w) => w.text === "zood"));
});

test("a common word is not matched to a far-off spot: the run stays whole", () => {
  const heard = said("the boat left and the crew sang then later the boat sank");
  const r = one("the boat sank", heard);
  assert.equal(r.keptRanges.length, 1, "one run, not 'the' from the start plus 'boat sank' from the end");
  assert.equal(keptText(heard, r.keptRanges), "the boat sank");
});

test("sections out of order: each is placed in its own span", () => {
  const heard = [...said("first part of the talk here", 0), ...said("the hook line comes later", 10)];
  const r = scriptCuts(
    [
      { spanStart: 10, spanEnd: 20, script: "the hook line comes later" },
      { spanStart: 0, spanEnd: 10, script: "first part of the talk" },
    ],
    heard,
  );
  assert.equal(keptText(heard, r.keptRanges), "first part of the talk the hook line comes later");
  assert.deepEqual(r.sectionsSkipped, []);
});

test("the pause setting still cuts a long silence between kept words; off leaves it", () => {
  const heard = said("we sailed at dawn", 0, { 2: 1 });
  assert.equal(one("we sailed at dawn", heard, "natural").keptRanges.length, 2);
  assert.equal(one("we sailed at dawn", heard, "off").keptRanges.length, 1);
});

test("lead, tail and gap pads: 0.15s before the first word, 0.3s after the last, 0.1s each side of a cut", () => {
  const heard = said("one two um three", 1, { 2: 0.5, 3: 0.5 });
  const r = one("one two three", heard);
  const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  assert.ok(close(r.keptRanges[0].start, heard[0].start - 0.15));
  assert.ok(close(r.keptRanges[0].end, heard[1].end + 0.1));
  assert.ok(close(r.keptRanges[1].start, heard[3].start - 0.1));
  assert.ok(close(r.keptRanges[1].end, heard[3].end + 0.3));
});

test("an unheard script word gets a marker at its spot, and the section is still cut at 90%+", () => {
  const heard = said("one two three four five six seven eight nine eleven");
  const r = one("one two three four five six seven eight nine ten eleven", heard);
  assert.deepEqual(r.sectionsSkipped, []);
  assert.deepEqual(r.unmatched.map((u) => u.text), ["ten"]);
  assert.equal(r.unmatched[0].at, heard[8].end);
});

test("under 90% matched: the section is not script-cut, it keeps its span with normal pause cuts", () => {
  const heard = said("something else entirely was said here today", 0, { 3: 1 });
  const r = scriptCuts([{ spanStart: 0, spanEnd: 5, script: "the script nobody read out loud at all" }], heard, "natural", 0);
  assert.equal(r.sectionsSkipped.length, 1);
  assert.equal(r.keptRanges[0].start, 0);
  assert.equal(r.keptRanges[r.keptRanges.length - 1].end, 5);
  assert.equal(r.keptRanges.length, 2, "the 1s silence is still cut");
});

test("no audio words at all: skipped, whole span kept", () => {
  const r = scriptCuts([{ spanStart: 0, spanEnd: 4, script: "anything" }], []);
  assert.deepEqual(r.keptRanges, [{ start: 0, end: 4 }]);
  assert.equal(r.sectionsSkipped.length, 1);
});

test("a pad never reaches into a cut word right next to a kept one", () => {
  const heard = said("keep this not that");
  const r = one("keep this", heard);
  assert.ok(r.keptRanges[0].end <= heard[2].start, "the 0.3s tail stops where 'not' starts");
});

test("a section with no script is kept whole with normal pause cuts, and is not reported as skipped", () => {
  const heard = said("anything at all here", 0, { 2: 1 });
  const r = scriptCuts([{ spanStart: 0, spanEnd: 5, script: "" }], heard, "natural", 0);
  assert.deepEqual(r.sectionsSkipped, []);
  assert.equal(r.keptRanges[0].start, 0);
  assert.equal(r.keptRanges[r.keptRanges.length - 1].end, 5);
  assert.equal(r.keptRanges.length, 2);
  assert.equal(r.words.length, 4);
});
