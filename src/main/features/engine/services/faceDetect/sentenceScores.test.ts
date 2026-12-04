import assert from "node:assert/strict";
import test from "node:test";
import { aggregateScoresBySentence, type TrackMouthSample } from "./sentenceScores";
import type { Sentence } from "./speakerSwitch";

test("averages a track's samples that fall inside a sentence", () => {
  const sentences: Sentence[] = [{ start: 0, end: 2 }];
  const samples: TrackMouthSample[] = [
    { t: 0.1, trackId: 0, score: 1 },
    { t: 0.5, trackId: 0, score: 3 },
    { t: 1.9, trackId: 0, score: 2 },
  ];
  const result = aggregateScoresBySentence(samples, sentences);
  assert.equal(result.length, 1);
  assert.equal(result[0].get(0), 2);
});

test("a sample outside the sentence's [start, end) window is excluded", () => {
  const sentences: Sentence[] = [{ start: 0, end: 2 }];
  const samples: TrackMouthSample[] = [
    { t: 1.0, trackId: 0, score: 10 },
    { t: 2.0, trackId: 0, score: 999 }, // exactly at end — exclusive, belongs to the next sentence
    { t: -0.1, trackId: 0, score: 999 },
  ];
  const result = aggregateScoresBySentence(samples, sentences);
  assert.equal(result[0].get(0), 10);
});

test("negative control: without filtering by time window, an out-of-range sample would skew the average", () => {
  const sentences: Sentence[] = [{ start: 0, end: 2 }];
  const inRangeOnly: TrackMouthSample[] = [{ t: 1.0, trackId: 0, score: 10 }];
  const withOutOfRange: TrackMouthSample[] = [...inRangeOnly, { t: 5.0, trackId: 0, score: 1000 }];
  const correct = aggregateScoresBySentence(inRangeOnly, sentences)[0].get(0);
  const withBug = aggregateScoresBySentence(withOutOfRange, sentences)[0].get(0);
  assert.equal(correct, 10, "the correct aggregation ignores the out-of-range sample");
  assert.equal(withBug, 10, "the fix must exclude the out-of-range sample from the average, not include it");
});

test("a track never seen in a sentence has no entry at all, not a zero", () => {
  const sentences: Sentence[] = [{ start: 0, end: 2 }];
  const samples: TrackMouthSample[] = [{ t: 1.0, trackId: 0, score: 5 }];
  const result = aggregateScoresBySentence(samples, sentences);
  assert.equal(result[0].has(1), false);
});

test("multiple sentences each get their own independent aggregation", () => {
  const sentences: Sentence[] = [
    { start: 0, end: 2 },
    { start: 2, end: 4 },
  ];
  const samples: TrackMouthSample[] = [
    { t: 1, trackId: 0, score: 1 },
    { t: 3, trackId: 0, score: 9 },
  ];
  const result = aggregateScoresBySentence(samples, sentences);
  assert.equal(result[0].get(0), 1);
  assert.equal(result[1].get(0), 9);
});
