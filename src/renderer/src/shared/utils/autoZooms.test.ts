/**
 * File: autoZooms.test.ts
 * Path: src/renderer/src/shared/utils/autoZooms.test.ts
 * Description: Tests for the auto-edit punch-in zoom rule (briefs/engine-auto-edit-phase1.md item 3).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { PUNCH_IN_SCALE, punchInZooms } from "./autoZooms";

const w = (start: number, end: number, text: string) => ({ start, end, text });

test("the clip's first range gets no zoom: nothing came before it to hide", () => {
  const words = [w(0, 1, "Hello."), w(1.1, 1.3, "Hi.")];
  const ranges = [{ start: 0, end: 2 }];
  assert.deepEqual(punchInZooms(words, ranges), []);
});

test("a punch-in zoom starts at the cut and ends at the first sentence end after it", () => {
  const words = [
    w(0, 1, "Hello."), // range 0
    w(2, 2.3, "So"),
    w(2.4, 2.6, "today"),
    w(2.7, 3.0, "we're"),
    w(3.1, 3.4, "editing."), // sentence ends here
    w(4, 4.3, "More"),
  ];
  const ranges = [
    { start: 0, end: 1.1 },
    { start: 2, end: 5 }, // starts right after a cut
  ];
  const out = punchInZooms(words, ranges);
  assert.deepEqual(out, [{ start: 2, end: 3.4, scale: PUNCH_IN_SCALE }]);
});

test("negative control: without a sentence end in the range, the zoom holds to the range's own end", () => {
  const words = [w(0, 1, "Hello."), w(2, 2.3, "so"), w(2.4, 2.6, "today")]; // no . ? ! after the cut
  const ranges = [{ start: 0, end: 1.1 }, { start: 2, end: 5 }];
  assert.deepEqual(punchInZooms(words, ranges), [{ start: 2, end: 5, scale: PUNCH_IN_SCALE }]);
});

test("a range with no words at all gets no zoom", () => {
  const words = [w(0, 1, "Hello.")];
  const ranges = [{ start: 0, end: 1.1 }, { start: 2, end: 5 }];
  assert.deepEqual(punchInZooms(words, ranges), []);
});

test("one zoom per cut: three ranges give two zooms, each starting at its own cut", () => {
  const words = [
    w(0, 1, "Hello."),
    w(2, 2.3, "Hi."),
    w(4, 4.3, "Bye."),
  ];
  const ranges = [{ start: 0, end: 1.1 }, { start: 2, end: 3 }, { start: 4, end: 5 }];
  const out = punchInZooms(words, ranges);
  assert.equal(out.length, 2);
  assert.equal(out[0].start, 2);
  assert.equal(out[1].start, 4);
});

test("a custom scale is passed through", () => {
  const words = [w(0, 1, "Hello."), w(2, 2.3, "Hi.")];
  const ranges = [{ start: 0, end: 1.1 }, { start: 2, end: 3 }];
  assert.equal(punchInZooms(words, ranges, 1.25)[0].scale, 1.25);
});
