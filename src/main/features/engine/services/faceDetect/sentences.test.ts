import assert from "node:assert/strict";
import test from "node:test";
import { sentencesFromWords } from "./sentences";
import type { TimedWord } from "../wordTiming/whisperJson";

function word(start: number, end: number, text = "x"): TimedWord {
  return { text, start, end };
}

test("consecutive words with no real pause stay one sentence", () => {
  const words = [word(0, 0.2), word(0.25, 0.45), word(0.5, 0.7)];
  const sentences = sentencesFromWords(words, 0.5);
  assert.equal(sentences.length, 1);
  assert.equal(sentences[0].start, 0);
  assert.equal(sentences[0].end, 0.7);
});

test("a gap at or above the pause threshold splits into a new sentence", () => {
  const words = [word(0, 0.5), word(1.2, 1.5)]; // 0.7s gap
  const sentences = sentencesFromWords(words, 0.5);
  assert.equal(sentences.length, 2);
  assert.equal(sentences[0].end, 0.5);
  assert.equal(sentences[1].start, 1.2);
});

test("negative control: the same gap just under the threshold does not split", () => {
  const words = [word(0, 0.5), word(0.9, 1.2)]; // 0.4s gap, under a 0.5s threshold
  const sentences = sentencesFromWords(words, 0.5);
  assert.equal(sentences.length, 1, "a gap under the threshold must not be treated as a pause");
});

test("empty input gives no sentences", () => {
  assert.deepEqual(sentencesFromWords([], 0.5), []);
});
