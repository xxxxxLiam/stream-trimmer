/**
 * File: silenceSnap.test.ts
 * Path: src/common/utils/silenceSnap.test.ts
 * Description: Tests for snapping Whisper's word times to real silence, and that the pause cuts then see the real pauses.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { parseSilenceSpans, snapWordsToSilence } from "./silenceSnap";
import { pauseCutRanges } from "./pauseCuts";

const w = (text: string, start: number, end: number) => ({ text, start, end });

test("a word that starts early inside a silence starts where the voice comes in", () => {
  const r = snapWordsToSilence([w("hello", 1.0, 2.0)], [{ start: 0.5, end: 1.6 }]);
  assert.deepEqual(r, [w("hello", 1.6, 2.0)]);
});

test("a word whose end runs on into a silence ends where the silence starts", () => {
  const r = snapWordsToSilence([w("hello", 1.0, 2.5)], [{ start: 1.8, end: 3.0 }]);
  assert.deepEqual(r, [w("hello", 1.0, 1.8)]);
});

test("silence inside a word leaves the word whole", () => {
  const r = snapWordsToSilence([w("hello", 1.0, 2.0)], [{ start: 1.4, end: 1.6 }]);
  assert.deepEqual(r, [w("hello", 1.0, 2.0)]);
});

test("a word wholly inside a silence is dropped (nothing was said)", () => {
  const r = snapWordsToSilence([w("ghost", 1.2, 1.5), w("real", 2.0, 2.4)], [{ start: 1.0, end: 1.8 }]);
  assert.deepEqual(r.map((x) => x.text), ["real"]);
});

test("no silences: words come back unchanged", () => {
  assert.deepEqual(snapWordsToSilence([w("a", 0, 1)], []), [w("a", 0, 1)]);
});

test("the pause cuts see a pause Whisper had hidden by stretching the words across it", () => {
  const stretched = [w("one", 0, 2.0), w("two", 2.0, 4.0)]; // whisper: no gap at all
  const silences = [{ start: 1.0, end: 3.2 }]; // the audio is quiet 1.0 to 3.2
  assert.deepEqual(pauseCutRanges(stretched, "natural", { start: 0, end: 4 }), [{ start: 0, end: 4 }], "before: nothing to cut");
  const snapped = snapWordsToSilence(stretched, silences);
  const cuts = pauseCutRanges(snapped, "natural", { start: 0, end: 4 });
  assert.equal(cuts.length, 2, JSON.stringify(cuts));
  assert.ok(cuts[0].end - 1.1 < 1e-9 && cuts[1].start - 3.1 < 1e-9, JSON.stringify(cuts));
});

test("silencedetect output parses, with a silence open at the end running to the file's end", () => {
  const err = "[silencedetect @ 0x1] silence_start: 1.5\n[silencedetect @ 0x1] silence_end: 2.25 | silence_duration: 0.75\n[silencedetect @ 0x1] silence_start: 9.5\n";
  assert.deepEqual(parseSilenceSpans(err, 10), [{ start: 1.5, end: 2.25 }, { start: 9.5, end: 10 }]);
  assert.deepEqual(parseSilenceSpans(err), [{ start: 1.5, end: 2.25 }]);
});

import { parseVadSpeechSpans, silencesFromSpeech } from "./silenceSnap";

test("voice spans: the tool's centisecond output is read as seconds, and the quiet is everything between voices", () => {
  const out = "\nDetected 2 speech segments:\nSpeech segment 0: start = 120.00, end = 480.00\nSpeech segment 1: start = 700.00, end = 900.00\n";
  const speech = parseVadSpeechSpans(out, 10);
  assert.deepEqual(speech, [{ start: 1.2, end: 4.8 }, { start: 7, end: 9 }]);
  assert.deepEqual(silencesFromSpeech(speech, 10), [{ start: 0, end: 1.2 }, { start: 4.8, end: 7 }, { start: 9, end: 10 }]);
});

test("voice spans: numbers already in seconds are left alone; no segment lines means no spans", () => {
  assert.deepEqual(parseVadSpeechSpans("Speech segment 0: start = 1.20, end = 4.80", 10), [{ start: 1.2, end: 4.8 }]);
  assert.deepEqual(parseVadSpeechSpans("error: failed", 10), []);
});

test("negative control: loudness would call a noisy gap sound, voice spans call it quiet", () => {
  // a word whisper stretched from 1 to 6 s, but the voice only speaks 1-2 s: the rest is noise
  const words = [{ text: "so", start: 1, end: 6 }];
  const snapped = snapWordsToSilence(words, silencesFromSpeech([{ start: 1, end: 2 }], 8));
  assert.equal(snapped[0].end, 2);
  assert.equal(snapWordsToSilence(words, [])[0].end, 6, "with no quiet found the stretched word stays long");
});
