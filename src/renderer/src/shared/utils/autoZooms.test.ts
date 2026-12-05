/**
 * File: autoZooms.test.ts
 * Path: src/renderer/src/shared/utils/autoZooms.test.ts
 * Description: Tests for the calm punch-in zoom rule (briefs/engine-auto-edit-phase1.md item 3, calmed 5 Dec after
 *   Liam's Never Dependent export: a zoom pop on nearly every one of 44 pieces).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { PUNCH_IN_SCALE, ZOOM_MIN_HOLD_SECONDS, punchInZooms } from "./autoZooms";

const w = (start: number, end: number, text: string) => ({ start, end, text });

/** Pieces of `len` seconds each, one per sentence ("Word."), `gap` apart in the source. */
function sentences(n: number, len: number, gap = 0.5) {
  const words: ReturnType<typeof w>[] = [];
  const ranges: { start: number; end: number }[] = [];
  let t = 0;
  for (let i = 0; i < n; i++) {
    words.push(w(t + 0.1, t + len - 0.1, `Word${i}.`));
    ranges.push({ start: t, end: t + len });
    t += len + gap;
  }
  return { words, ranges };
}

test("the clip's first range is never zoomed, and a clip shorter than the hold never changes", () => {
  const { words, ranges } = sentences(4, 1);
  assert.deepEqual(punchInZooms(words, ranges), []);
});

test("the picture changes only at a cut that starts a new sentence, after the hold, and the zoomed pieces are held whole", () => {
  const { words, ranges } = sentences(9, 2); // 2 s pieces, output time 0,2,4,6,8,...
  const zoomed = punchInZooms(words, ranges);
  // output time reaches 4 (the hold) at piece 2 (the previous word ended a sentence): zoom in, hold pieces 2 and 3, back out at 8
  assert.equal(zoomed[0].start, ranges[2].start);
  assert.equal(zoomed[0].end, ranges[2].end, "held for the whole piece");
  assert.ok(zoomed.every((z) => z.scale === PUNCH_IN_SCALE));
  assert.deepEqual(zoomed.map((z) => z.start), [2, 3, 6, 7].map((i) => ranges[i].start));
});

test("it changes back after the next hold: wide, punched in, wide", () => {
  const { words, ranges } = sentences(14, 2);
  const starts = new Set(punchInZooms(words, ranges).map((z) => z.start));
  const levels = ranges.map((r) => starts.has(r.start));
  // changes at piece 2 (t=4) and again at piece 4 (t=8)
  assert.deepEqual(levels.slice(0, 8), [false, false, true, true, false, false, true, true]);
});

test("a minute of 0.9 s pieces makes a handful of changes, not one per cut", () => {
  const { words, ranges } = sentences(44, 0.9, 0.13);
  const starts = new Set(punchInZooms(words, ranges).map((z) => z.start));
  const levels = ranges.map((r) => starts.has(r.start));
  const changes = levels.filter((v, i) => i > 0 && v !== levels[i - 1]).length + (levels[0] ? 1 : 0);
  assert.ok(changes <= 12, `${changes} changes`);
  assert.ok(changes >= 3, "but it does still move");
});

test("negative control: a cut in the middle of a sentence never changes the picture, however long it has held", () => {
  const words = [w(0, 1, "this"), w(7, 8, "goes"), w(14, 15, "on")]; // no sentence ends anywhere
  const ranges = [{ start: 0, end: 6 }, { start: 7, end: 13 }, { start: 14, end: 20 }];
  assert.deepEqual(punchInZooms(words, ranges), []);
});

test("negative control: a sentence start inside the hold time does not change it", () => {
  const { words, ranges } = sentences(3, ZOOM_MIN_HOLD_SECONDS / 4);
  assert.deepEqual(punchInZooms(words, ranges), []);
});

test("a range with no words, and a custom scale", () => {
  const { words, ranges } = sentences(5, 2);
  assert.deepEqual(punchInZooms(words, [...ranges.slice(0, 2), { start: 100, end: 102 }]), []);
  assert.equal(punchInZooms(words, ranges, 1.5)[0].scale, 1.5);
  assert.equal(PUNCH_IN_SCALE, 1.25, "Liam's edit: look 3.2 wide, 4.0 punched in");
});
