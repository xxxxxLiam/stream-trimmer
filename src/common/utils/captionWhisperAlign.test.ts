/**
 * File: captionWhisperAlign.test.ts
 * Path: src/common/utils/captionWhisperAlign.test.ts
 */
import assert from "node:assert/strict";
import test from "node:test";
import { alignCaptionToWhisper, type TimedWord } from "./captionWhisperAlign";

const w = (text: string, start: number, end: number): TimedWord => ({ text, start, end });

test("matched words take the caption's spelling but Whisper's timing", () => {
  const captionWords = [w("Hello", 0, 0), w("World", 0, 0)]; // caption has no real timing
  const whisperWords = [w("hello", 1.0, 1.4), w("world", 1.5, 1.9)];
  const aligned = alignCaptionToWhisper(captionWords, whisperWords);
  assert.deepEqual(
    aligned.map((a) => [a.text, a.start, a.end, a.extra ?? false]),
    [
      ["Hello", 1.0, 1.4, false],
      ["World", 1.5, 1.9, false],
    ],
  );
});

test("a repeat Whisper heard that the caption dropped is kept as a flagged extra, in time order", () => {
  // Caption text: "I think so". Whisper actually heard: "I I think so" (a real repeat).
  const captionWords = [w("I", 0, 0), w("think", 0, 0), w("so", 0, 0)];
  const whisperWords = [w("i", 0, 0.2), w("i", 0.3, 0.5), w("think", 0.6, 1.0), w("so", 1.1, 1.3)];
  const aligned = alignCaptionToWhisper(captionWords, whisperWords);
  const extras = aligned.filter((a) => a.extra);
  assert.equal(extras.length, 1, "exactly one extra repeat should be flagged");
  assert.equal(extras[0].text, "i");
  assert.ok(extras[0].start >= 0 && extras[0].start < 0.3, "the extra's timing should be the SECOND unmatched 'i', not a later word");
  // Caption words still line up with Whisper's real timing, in order.
  assert.deepEqual(
    aligned.filter((a) => !a.extra).map((a) => a.text),
    ["I", "think", "so"],
  );
});

test("a caption word Whisper never matched is interpolated between its matched neighbours, not dropped", () => {
  const captionWords = [w("Hello", 0, 0), w("Mumbled", 0, 0), w("World", 0, 0)];
  const whisperWords = [w("hello", 1.0, 1.2), w("world", 2.0, 2.2)]; // "mumbled" never heard
  const aligned = alignCaptionToWhisper(captionWords, whisperWords);
  assert.deepEqual(aligned.map((a) => a.text), ["Hello", "Mumbled", "World"]);
  const mumbled = aligned.find((a) => a.text === "Mumbled")!;
  assert.ok(mumbled.start >= 1.2 && mumbled.end <= 2.0, `interpolated word should land in the gap, got ${mumbled.start}-${mumbled.end}`);
});

test("no caption words at all: Whisper's own words pass through unchanged", () => {
  const whisperWords = [w("hi", 0, 0.3)];
  assert.deepEqual(alignCaptionToWhisper([], whisperWords), whisperWords);
});

test("no whisper words at all: caption words pass through unchanged (nothing to align against)", () => {
  const captionWords = [w("Hi", 5, 6)];
  assert.deepEqual(alignCaptionToWhisper(captionWords, []), captionWords);
});

test("negative control: without LCS matching (a naive 1:1 zip), the repeat-heard case misaligns and this test would fail", () => {
  // This documents WHY alignment can't be a naive index zip: caption has 3 words, whisper has 4
  // (one real repeat). A naive zip of captionWords[i] with whisperWords[i] would pair "so" (the
  // caption's 3rd word) with "think" (whisper's 3rd word) — wrong. The real alignCaptionToWhisper
  // must not do this.
  const captionWords = [w("I", 0, 0), w("think", 0, 0), w("so", 0, 0)];
  const whisperWords = [w("i", 0, 0.2), w("i", 0.3, 0.5), w("think", 0.6, 1.0), w("so", 1.1, 1.3)];
  const naiveZip = captionWords.map((c, i) => ({ text: c.text, start: whisperWords[i].start, end: whisperWords[i].end }));
  assert.notEqual(naiveZip[2].text === "so" && naiveZip[2].start === 1.1, true, "the naive zip is expected to mispair 'so' with the wrong timing");
  const real = alignCaptionToWhisper(captionWords, whisperWords).filter((a) => !a.extra);
  const soWord = real.find((a) => a.text === "so")!;
  assert.equal(soWord.start, 1.1, "the real aligner must still land 'so' on its correct Whisper timing despite the extra repeat");
});

test("a misheard word (same count on both sides of a gap) takes the caption's spelling and Whisper's time, never both words", () => {
  const out = alignCaptionToWhisper(
    [{ text: "Zuhd", start: 0, end: 1 }, { text: "means", start: 1, end: 2 }],
    [{ text: "zood", start: 0.1, end: 0.5 }, { text: "means", start: 0.5, end: 0.9 }],
  );
  assert.deepEqual(out, [{ text: "Zuhd", start: 0.1, end: 0.5 }, { text: "means", start: 0.5, end: 0.9 }]);
});
