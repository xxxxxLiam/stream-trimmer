/**
 * File: captionSample.test.ts
 * Path: src/renderer/src/features/captions/utils/captionSample.test.ts
 * Description: The words a style card is drawn on: the first caption of the line at the playhead, split with the
 *   campaign's limits; a made-up sample until a transcript is there.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { FALLBACK_SAMPLE, sampleCaption } from "./captionSample";

const lines = [
  { start: 0, end: 4, text: "welcome back so where were we" },
  { start: 4, end: 9, text: "that is a pricing problem" },
];

test("the sample is the first caption of the line at the playhead", () => {
  assert.equal(sampleCaption(lines, 5, 16, 3), "that is a");
  assert.equal(sampleCaption(lines, 1, 16, 3), "welcome back so");
});

test("the limits change the sample", () => {
  assert.equal(sampleCaption(lines, 5, 6, 3), "that");
  assert.notEqual(sampleCaption(lines, 5, 40, 6), sampleCaption(lines, 5, 6, 3));
});

test("outside every line it uses the first; with no transcript it uses a made-up sample", () => {
  assert.equal(sampleCaption(lines, 99, 16, 3), "welcome back so");
  assert.equal(FALLBACK_SAMPLE, "the honest version");
  assert.equal(sampleCaption(null, 0), "the honest");
  assert.equal(sampleCaption([], 0), "the honest");
  assert.equal(sampleCaption([{ start: 0, end: 1, text: "  " }], 0), "the honest");
  assert.equal(sampleCaption([], 0, 40, 6), "the honest version");
});
