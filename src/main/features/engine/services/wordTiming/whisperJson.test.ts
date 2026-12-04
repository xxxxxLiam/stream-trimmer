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

// Liam's report (4 Dec): auto-caption's burned-in captions "are very long". Traced to a real bug:
// a word whose OWN leading-space token lacks `offsets` (whisper.cpp omits "offsets" on a token
// whose timing it couldn't resolve — see output_json in cli.cpp) was previously skipped entirely
// at the merge stage, so a LATER continuation piece of that SAME word (which does carry a real,
// later timestamp) got wrongly read as still continuing the PREVIOUS word, stretching that
// previous word's `end` forward and losing the middle word's own text. The stretched `end` then
// defeats captionSplit.ts's pause-based line breaks (it compares a word's `end` to the next
// word's `start`), gluing real words together into one oversized caption.
test("a word whose first token lacks offsets is not silently merged into the PREVIOUS word (the real bug behind 'captions are very long')", () => {
  const json: WhisperJsonOutput = {
    transcription: [
      {
        text: " one two three",
        offsets: { from: 0, to: 3000 },
        tokens: [
          { text: " one", offsets: { from: 0, to: 300 } }, // word "one": timed normally
          { text: " two" }, // word "two"'s own leading-space token: whisper.cpp could not time it
          { text: "nd", offsets: { from: 2500, to: 3000 } }, // "two"'s continuation piece, timed much later
          { text: " three", offsets: { from: 3000, to: 3300 } }, // word "three": timed normally
        ],
      },
    ],
  };
  const words = parseWhisperWords(json);
  // "one" must NOT have swallowed "twond" or had its own end stretched to 3000ms.
  const one = words.find((w) => w.text === "one");
  assert.ok(one, "word \"one\" must still exist on its own");
  assert.equal(one!.end, 0.3, "\"one\"'s end must stay at its own token's timing, not get stretched by a later word's continuation piece");
  // "three" must still be its own word, starting at 3s, not glued onto an earlier group via a
  // corrupted (near-zero or negative) pause.
  const three = words.find((w) => w.text === "three");
  assert.ok(three, "word \"three\" must still exist on its own");
  assert.equal(three!.start, 3);
});

test("negative control: the previous (buggy) behavior really did stretch the earlier word's end and drop the middle word — proving the test above is not vacuous", () => {
  // The exact old implementation, kept here only to show what it used to do.
  function oldMergeTokensIntoWords(tokens: readonly { text: string; offsets?: { from: number; to: number } }[]) {
    const words: { text: string; start: number; end: number }[] = [];
    for (const t of tokens) {
      if (!t.offsets) continue;
      const cleaned = t.text.trim();
      if (!cleaned) continue;
      const start = t.offsets.from / 1000;
      const end = t.offsets.to / 1000;
      const startsNewWord = words.length === 0 || /^\s/.test(t.text);
      if (startsNewWord) {
        words.push({ text: cleaned, start, end });
      } else {
        const last = words[words.length - 1];
        last.text += cleaned;
        last.end = Math.max(last.end, end);
      }
    }
    return words;
  }
  const tokens = [
    { text: " one", offsets: { from: 0, to: 300 } },
    { text: " two" },
    { text: "nd", offsets: { from: 2500, to: 3000 } },
    { text: " three", offsets: { from: 3000, to: 3300 } },
  ];
  const old = oldMergeTokensIntoWords(tokens);
  assert.deepEqual(
    old.map((w) => w.text),
    ["onend", "three"],
    "the old code really did glue \"nd\" onto \"one\" and lose \"two\" entirely",
  );
  assert.equal(old[0].end, 3, "the old code really did stretch \"one\"'s end out to 3 seconds");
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
