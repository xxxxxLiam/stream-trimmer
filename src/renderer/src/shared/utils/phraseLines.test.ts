/**
 * File: phraseLines.test.ts
 * Path: src/renderer/src/shared/utils/phraseLines.test.ts
 * Description: Tests for the whole-video transcript's copy format (plan §4 step 0).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { parseTimestamp } from "./clip";
import { phraseStamp, phrasesOf, phraseTranscriptText, type PhraseWord } from "./phraseLines";

const w = (text: string, start: number, end: number): PhraseWord => ({ text, start, end });

test("a pause of 0.35 s or more breaks the phrase; a shorter one does not", () => {
  const phrases = phrasesOf([w("it", 0, 0.2), w("doesn't", 0.2, 0.6), w("mean", 0.95, 1.2), w("you", 1.3, 1.5), w("leave", 1.84, 2.1)]);
  assert.deepEqual(phrases.map((p) => p.text), ["it doesn't", "mean you leave"], "0.35 breaks (0.6 to 0.95); 0.1 and 0.34 do not");
});

test("a phrase never runs past 12 words", () => {
  const words = Array.from({ length: 30 }, (_, i) => w(`w${i}`, i * 0.3, i * 0.3 + 0.25));
  const sizes = phrasesOf(words).map((p) => p.text.split(" ").length);
  assert.deepEqual(sizes, [12, 12, 6]);
});

test("the time is to a tenth, with hours when there are any, and never rounds up into the next second", () => {
  assert.equal(phraseStamp(4324.3), "1:12:04.3");
  assert.equal(phraseStamp(724.3), "12:04.3");
  assert.equal(phraseStamp(59.97), "0:59.9");
  assert.equal(phraseStamp(0), "0:00.0");
  assert.equal(phraseStamp(3600), "1:00:00.0");
});

test("every line's time reads back through the import's own time reader", () => {
  for (const s of [0, 4.1, 59.97, 724.3, 3599.95, 4324.3, 7199.9]) {
    const back = parseTimestamp(phraseStamp(s));
    assert.ok(back !== null && Math.abs(back - s) < 0.1 && back <= s + 1e-9, `${s} -> ${phraseStamp(s)} -> ${back}`);
  }
});

test("the copy has the link and title first, then one timed line per phrase, blank words dropped", () => {
  const text = phraseTranscriptText([w("it", 4324.3, 4324.5), w(" ", 4324.5, 4324.6), w("doesn't", 4324.6, 4325), w("mean", 4326, 4326.3)], { url: "https://www.youtube.com/watch?v=abc", title: "The honest version" });
  const lines = text.split("\n");
  assert.equal(lines[0], "Video: https://www.youtube.com/watch?v=abc");
  assert.equal(lines[1], "Title: The honest version");
  assert.deepEqual(lines.slice(-2), ["[1:12:04.3] it doesn't", "[1:12:06.0] mean"]);
});

test("a video with no title or link still copies: header lines are left out, not blank", () => {
  const text = phraseTranscriptText([w("hi", 1, 1.2)], {});
  assert.ok(!/Video:|Title:/.test(text));
  assert.ok(text.endsWith("[0:01.0] hi"));
});
