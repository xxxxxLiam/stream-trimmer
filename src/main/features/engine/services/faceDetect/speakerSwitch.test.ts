import assert from "node:assert/strict";
import test from "node:test";
import { decideSpeakerSegments, type Sentence } from "./speakerSwitch";

function scores(trackId: number, value: number, otherId: number, otherValue: number): ReadonlyMap<number, number> {
  return new Map([
    [trackId, value],
    [otherId, otherValue],
  ]);
}

test("two faces, one with a moving mouth (clearly ahead): that track is picked as the active speaker", () => {
  const sentences: Sentence[] = [
    { start: 0, end: 2 },
    { start: 2.2, end: 4.2 },
    { start: 4.4, end: 6.4 },
  ];
  const scoresBySentence = [scores(1, 0.9, 0, 0.1), scores(1, 0.9, 0, 0.1), scores(1, 0.9, 0, 0.1)];
  const segments = decideSpeakerSegments(sentences, scoresBySentence, 0);
  assert.equal(segments.length, 1);
  assert.equal(segments[0].trackId, 1);
});

test("swapping which face moves halfway through produces exactly one switch, at the nearest word gap", () => {
  const sentences: Sentence[] = [
    { start: 0, end: 2 },
    { start: 2.2, end: 4.2 },
    { start: 4.4, end: 6.4 },
    { start: 6.6, end: 8.6 },
  ];
  const scoresBySentence = [
    scores(0, 0.9, 1, 0.1),
    scores(0, 0.9, 1, 0.1),
    scores(1, 0.9, 0, 0.1),
    scores(1, 0.9, 0, 0.1),
  ];
  const segments = decideSpeakerSegments(sentences, scoresBySentence, 0);
  assert.equal(segments.length, 2, "expected exactly one switch (two segments)");
  assert.equal(segments[0].trackId, 0);
  assert.equal(segments[1].trackId, 1);
  assert.equal(segments[0].end, 4.2, "switch should land at the word gap, not mid-sentence");
  assert.equal(segments[1].start, 4.4);
});

test("negative control: without a margin requirement, near-tied scores flicker the active speaker every sentence", () => {
  const sentences: Sentence[] = Array.from({ length: 6 }, (_, i) => ({ start: i * 2.2, end: i * 2.2 + 2 }));
  // Alternating, barely-ahead scores — a real mouth-mover never looks like this, but noise can.
  const scoresBySentence = sentences.map((_, i) => (i % 2 === 0 ? scores(0, 0.51, 1, 0.5) : scores(1, 0.51, 0, 0.5)));

  const withMargin = decideSpeakerSegments(sentences, scoresBySentence, 0, { margin: 0.15, minShotSec: 0 });
  assert.equal(withMargin.length, 1, "a real margin requirement should ignore noise-level leads and never switch");

  const withoutMargin = decideSpeakerSegments(sentences, scoresBySentence, 0, { margin: 0, minShotSec: 0 });
  assert.ok(withoutMargin.length > 1, "with no margin at all, tiny alternating leads should flicker the active speaker");
});

test("the 2s-minimum-shot rule suppresses a switch that would leave too short a shot", () => {
  const sentences: Sentence[] = [
    { start: 0, end: 3 },
    { start: 3.2, end: 4.1 }, // only 0.9s if it became its own segment — under minShotSec
    { start: 4.3, end: 7.3 },
  ];
  const scoresBySentence = [scores(0, 0.9, 1, 0.1), scores(1, 0.9, 0, 0.1), scores(0, 0.9, 1, 0.1)];
  const segments = decideSpeakerSegments(sentences, scoresBySentence, 0, { minShotSec: 2 });
  assert.equal(segments.length, 1, "the too-short middle switch should be dropped entirely");
  assert.equal(segments[0].trackId, 0);
});

test("the ~1.5s reply rule: a short interjection never takes over as the active speaker", () => {
  const sentences: Sentence[] = [
    { start: 0, end: 3 },
    { start: 3.2, end: 4.0 }, // 0.8s reply ("yeah") — should never switch even though it scores high
    { start: 4.2, end: 7.2 },
  ];
  const scoresBySentence = [scores(0, 0.9, 1, 0.1), scores(1, 0.95, 0, 0.05), scores(0, 0.9, 1, 0.1)];
  const segments = decideSpeakerSegments(sentences, scoresBySentence, 0, { replyMaxSec: 1.5 });
  assert.equal(segments.length, 1, "a short reply must never become its own segment");
  assert.equal(segments[0].trackId, 0);
});
