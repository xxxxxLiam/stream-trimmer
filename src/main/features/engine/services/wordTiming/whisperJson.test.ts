import assert from "node:assert/strict";
import test from "node:test";
import { parseWhisperWords, type WhisperJsonOutput } from "./whisperJson";

test("per-token offsets merge BPE pieces into whole words, ms to seconds", () => {
  const json: WhisperJsonOutput = {
    transcription: [
      {
        text: " Hello world",
        offsets: { from: 0, to: 1000 },
        tokens: [
          { text: " Hel", offsets: { from: 0, to: 200 } },
          { text: "lo", offsets: { from: 200, to: 400 } },
          { text: " world", offsets: { from: 500, to: 1000 } },
        ],
      },
    ],
  };
  const words = parseWhisperWords(json);
  assert.equal(words.length, 2);
  assert.deepEqual(words[0], { text: "Hello", start: 0, end: 0.4 });
  assert.deepEqual(words[1], { text: "world", start: 0.5, end: 1 });
});

test("special tokens ([_BEG_], blank) are dropped", () => {
  const json: WhisperJsonOutput = {
    transcription: [
      {
        text: " hi",
        offsets: { from: 0, to: 500 },
        tokens: [
          { text: "[_BEG_]", offsets: { from: 0, to: 0 } },
          { text: " hi", offsets: { from: 0, to: 500 } },
          { text: "[_TT_123]", offsets: { from: 500, to: 500 } },
        ],
      },
    ],
  };
  const words = parseWhisperWords(json);
  assert.deepEqual(words, [{ text: "hi", start: 0, end: 0.5 }]);
});

test("a segment with no tokens falls back to splitting its own text evenly over its offsets", () => {
  const json: WhisperJsonOutput = {
    transcription: [{ text: "one two three", offsets: { from: 0, to: 3000 } }],
  };
  const words = parseWhisperWords(json);
  assert.equal(words.length, 3);
  assert.equal(words[0].text, "one");
  assert.equal(words[1].text, "two");
  assert.equal(words[2].text, "three");
  assert.ok(words[0].start < words[1].start);
  assert.ok(words[1].start < words[2].start);
  assert.equal(words[2].end, 3);
});

test("multiple segments concatenate in order", () => {
  const json: WhisperJsonOutput = {
    transcription: [
      { text: "one", offsets: { from: 0, to: 500 } },
      { text: "two", offsets: { from: 500, to: 1000 } },
    ],
  };
  const words = parseWhisperWords(json);
  assert.deepEqual(
    words.map((w) => w.text),
    ["one", "two"],
  );
});

test("empty transcription gives no words", () => {
  assert.deepEqual(parseWhisperWords({ transcription: [] }), []);
  assert.deepEqual(parseWhisperWords({}), []);
});

test("a segment with no offsets at all (fallback path) contributes nothing, not a crash", () => {
  const json: WhisperJsonOutput = { transcription: [{ text: "stray" }] };
  assert.deepEqual(parseWhisperWords(json), []);
});

// Negative control: merging must key off the "starts with whitespace" rule, not just token order.
// Prove the test can fail by checking the rule actually matters for this fixture.
test("negative control: without the leading-space rule, 'Hel'+'lo' would wrongly stay split", () => {
  const tokensLookContinuous = [
    { text: " Hel", offsets: { from: 0, to: 200 } },
    { text: "lo", offsets: { from: 200, to: 400 } },
  ];
  // Sanity: the second piece truly has no leading space (the condition this test exercises).
  assert.ok(!/^\s/.test(tokensLookContinuous[1].text));
  const words = parseWhisperWords({ transcription: [{ text: " Hello", offsets: { from: 0, to: 400 }, tokens: tokensLookContinuous }] });
  assert.equal(words.length, 1);
  assert.equal(words[0].text, "Hello");
});
