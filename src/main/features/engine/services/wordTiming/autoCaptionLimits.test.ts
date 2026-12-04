/**
 * File: autoCaptionLimits.test.ts
 * Path: src/main/features/engine/services/wordTiming/autoCaptionLimits.test.ts
 * Description: Liam's report (4 Dec): auto-caption's lines "are very long" and the Letters/Words
 *   limits "look ignored". Traced end to end — whisper.cpp's own cli.cpp source (the `-ml`/`-sow`
 *   segmentation code and the `txt[0] == ' '` word-boundary rule its JSON writer relies on) and
 *   this repo's own whisperJson.ts/captionSplit.ts — and found no code bug: every path (the normal
 *   per-token merge AND the no-token-timestamps fallback) produces one TimedWord per real spoken
 *   word, and splitCaptions bounds every caption to maxWords+2 words / maxChars characters
 *   regardless. This pins that verified, end-to-end behavior against a continuous, punctuation-free
 *   run of speech (the case most likely to otherwise produce one giant caption, since there is no
 *   sentence-end or pause to force an early break — only the chars/words limit does): it is a
 *   regression guard for the real pipeline, not a fix for a bug that reproduction could not find.
 *   (Honest gap: the real production whisper model cannot be run in this sandbox — see
 *   whisperJson.ts's own header — so this is verified against whisper.cpp's documented/sourced
 *   output shape, not a live transcription.)
 */
import assert from "node:assert/strict";
import test from "node:test";
import { splitCaptions } from "../../../../../common/utils/captionSplit";
import { clampChars, clampWords } from "../../../../../common/utils/captionLimits";
import { parseWhisperWords, type WhisperJsonOutput } from "./whisperJson";

/** One real spoken word's worth of BPE tokens, whisper.cpp's own way: the first token of a word
 * starts with a literal space (confirmed in whisper.cpp's cli.cpp: `should_split_on_word` tests
 * `txt[0] == ' '`), continuing tokens never do. 300ms per word, back to back (no pause, no gap). */
function wordTokens(words: readonly string[], startMs: number): { tokens: { text: string; offsets: { from: number; to: number } }[]; text: string } {
  const tokens = words.map((w, i) => ({ text: ` ${w}`, offsets: { from: startMs + i * 300, to: startMs + i * 300 + 290 } }));
  return { tokens, text: words.map((w) => ` ${w}`).join("") };
}

test("30 words of continuous, punctuation-free speech (no sentence end, no pause) still splits into short captions, bounded by the default 16 chars / 3(+2) words", () => {
  const words = Array.from({ length: 30 }, (_, i) => `word${i}`); // no "." "?" "!" "," anywhere
  const { tokens, text } = wordTokens(words, 0);
  const json: WhisperJsonOutput = { transcription: [{ text, offsets: { from: 0, to: 300 * words.length }, tokens }] };

  const timed = parseWhisperWords(json);
  assert.equal(timed.length, 30, "whisper.cpp's own word-boundary rule must still yield one TimedWord per real word");

  const captions = splitCaptions(timed, { maxChars: clampChars(undefined), maxWords: clampWords(undefined) });
  assert.ok(captions.length > 1, "30 words with no sentence end or pause must still split into more than one caption");
  for (const c of captions) {
    assert.ok(c.text.length <= 16 || !c.text.includes(" "), `caption "${c.text}" (${c.text.length} chars) exceeds the 16-char default and isn't a single over-long word`);
    const wordCount = c.text.split(" ").length;
    assert.ok(wordCount <= 3 + 2, `caption "${c.text}" has ${wordCount} words, over the 3(+2) default`);
  }
});

test("the same 30 words, but as ONE giant un-tokenized segment (the no-token-timestamps fallback), still bounds captions the same way", () => {
  // Models the case cleanTokens.length === 0 (no token carries a valid per-token timestamp):
  // wordsFromSegmentText splits the segment's own text evenly over its own offsets instead.
  const words = Array.from({ length: 30 }, (_, i) => `word${i}`);
  const json: WhisperJsonOutput = { transcription: [{ text: words.join(" "), offsets: { from: 0, to: 9000 } }] };

  const timed = parseWhisperWords(json);
  assert.equal(timed.length, 30, "the fallback path must still produce one TimedWord per real word, not one per segment");

  const captions = splitCaptions(timed, { maxChars: clampChars(undefined), maxWords: clampWords(undefined) });
  assert.ok(captions.length > 1);
  for (const c of captions) {
    const wordCount = c.text.split(" ").length;
    assert.ok(wordCount <= 5, `fallback-path caption "${c.text}" has ${wordCount} words, over the 3(+2) default`);
  }
});

test("negative control: an unbounded maxChars/maxWords (what 'the limit is ignored' would look like) really does produce one giant caption from this fixture", () => {
  const words = Array.from({ length: 30 }, (_, i) => `word${i}`);
  const { tokens, text } = wordTokens(words, 0);
  const json: WhisperJsonOutput = { transcription: [{ text, offsets: { from: 0, to: 300 * words.length }, tokens }] };
  const timed = parseWhisperWords(json);
  const unbounded = splitCaptions(timed, { maxChars: 10_000, maxWords: 10_000 });
  assert.equal(unbounded.length, 1, "proves the test fixture is capable of producing the exact 'very long' symptom when limits truly aren't applied");
  assert.equal(unbounded[0].text.split(" ").length, 30);
});
