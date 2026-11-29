/**
 * File: transcriptWords.test.ts
 * Path: src/renderer/src/shared/utils/transcriptWords.test.ts
 * Description: captionWordsInRanges: the words inside a clip's own segments, re-based to the
 *   clip's own joined timeline, for fcpxml.ts's caption titles.
 */
import assert from "node:assert/strict";
import test from "node:test";
import type { TranscriptLine } from "./clip";
import { captionWordsInRanges } from "./transcriptWords";

/** Rounds away binary-float noise from subtraction (11.2 - 10 etc.) for exact-value assertions. */
const round = (w: { start: number; end: number; text: string }[]) =>
  w.map((x) => ({ ...x, start: Math.round(x.start * 1e6) / 1e6, end: Math.round(x.end * 1e6) / 1e6 }));

const LINES: TranscriptLine[] = [
  {
    start: 10,
    end: 12,
    text: "hello there friend",
    words: [
      { start: 10, end: 10.5, text: "hello" },
      { start: 10.5, end: 11.2, text: "there" },
      { start: 11.2, end: 12, text: "friend" },
    ],
  },
  {
    start: 50,
    end: 51,
    text: "and goodbye",
    words: [
      { start: 50, end: 50.4, text: "and" },
      { start: 50.4, end: 51, text: "goodbye" },
    ],
  },
];

test("one segment: words are re-based to start at 0", () => {
  const words = captionWordsInRanges(LINES, [{ start: 10, end: 12 }]);
  assert.deepEqual(round(words), [
    { start: 0, end: 0.5, text: "hello" },
    { start: 0.5, end: 1.2, text: "there" },
    { start: 1.2, end: 2, text: "friend" },
  ]);
});

test("a segment that only covers part of a line gets only the words whose midpoint is inside it", () => {
  const words = captionWordsInRanges(LINES, [{ start: 10, end: 11 }]);
  assert.deepEqual(words.map((w) => w.text), ["hello", "there"]);
});

test("two segments join back to back in the ORDER given, each with its own duration offset, not sorted by source time", () => {
  const words = captionWordsInRanges(LINES, [
    { start: 50, end: 51 }, // the later segment, cut first
    { start: 10, end: 12 },
  ]);
  assert.deepEqual(words.map((w) => w.text), ["and", "goodbye", "hello", "there", "friend"]);
  // The second segment (1s long) starts right after the first segment's 1s duration.
  assert.equal(words[0].start, 0);
  assert.equal(words[2].start, 1);
});

test("a range with no words said in it contributes nothing, but still advances the offset", () => {
  const words = captionWordsInRanges(LINES, [{ start: 20, end: 22 }, { start: 10, end: 12 }]);
  assert.deepEqual(words.map((w) => w.text), ["hello", "there", "friend"]);
  assert.equal(words[0].start, 2, "offset advanced by the first (silent) segment's 2s duration");
});

test("no lines, or lines with no word times, give no caption words", () => {
  assert.deepEqual(captionWordsInRanges([], [{ start: 0, end: 10 }]), []);
  const noWordTimings: TranscriptLine[] = [{ start: 0, end: 5, text: "hello there" }];
  assert.deepEqual(captionWordsInRanges(noWordTimings, [{ start: 0, end: 5 }]), []);
});
