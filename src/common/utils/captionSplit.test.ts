/**
 * File: captionSplit.test.ts
 * Path: src/renderer/src/shared/utils/captionSplit.test.ts
 * Description: Caption splitting (plans/transcript-captions-plan.md) against Liam's own chunks and
 *   the stated rules. Real per-word timestamps from his export aren't available here, so pause-break
 *   tests use constructed timings chosen to reproduce the documented behavior, not his literal data.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { splitCaptions, splitCaptionText, type CaptionWord } from "./captionSplit";

const w = (start: number, end: number, text: string): CaptionWord => ({ start, end, text });

test("Liam's chunk: a 4-word caption joins its extra word only because it still fits 16 chars", () => {
  assert.deepEqual(splitCaptionText("he would wake up"), ["he would wake up"]);
});

test("negative control: the same 4 words over the default 3-word cap would split without the chars-fit exception", () => {
  // "he would wake upward" is 17 chars with the 4th word — over the limit, so it may NOT join.
  assert.deepEqual(splitCaptionText("he would wake upward"), ["he would wake", "upward"]);
});

test("a single word longer than the character limit stands alone, even with more text after it", () => {
  // "internationalization" is 20 chars, over the 16-char default: it never gets the chance to join
  // the words around it, even though "is fine" alone would easily fit.
  assert.deepEqual(splitCaptionText("internationalization is fine"), ["internationalization", "is fine"]);
});

test("negative control: a word just under the character limit still joins the next one when it fits", () => {
  assert.deepEqual(splitCaptionText("encouragement to"), ["encouragement to"], "13 + 1 + 2 = 16: fits exactly");
});

test("splitCaptionText breaks early after a sentence end or comma even with room left", () => {
  assert.deepEqual(splitCaptionText("Hi, there"), ["Hi", "there"], "the comma still breaks the caption, and is not shown");
});

test("splitCaptionText never produces more than maxWords+2 words in one caption", () => {
  const out = splitCaptionText("a b c d e f", { maxChars: 100, maxWords: 3 });
  assert.ok(out.every((c) => c.split(" ").length <= 5), "no caption may exceed maxWords+2 words however much room is left");
  assert.deepEqual(out, ["a b c d e", "f"]);
});

test("decisions-current (2 Dec): a 5-word caption of short words joins as one when it still fits 16 chars", () => {
  assert.deepEqual(splitCaptionText("he is up at it"), ["he is up at it"], "14 chars: fits, so the 4th and 5th both join");
});

test("decisions-current (2 Dec): a 6th word never joins, even though it would still fit the character limit", () => {
  assert.deepEqual(splitCaptionText("he is up at it now"), ["he is up at it", "now"], "word-count ceiling still caps at maxWords+2");
});

test("decisions-current (2 Dec): a 5th word that would break the character limit still starts a new caption", () => {
  assert.deepEqual(
    splitCaptionText("he is up at constantly"),
    ["he is up at", "constantly"],
    "11 + 1 + 10 = 22 chars: over the 16-char limit, so the 5th word may not join despite room under the word cap",
  );
});

test("splitCaptions breaks before a word that follows a pause of 0.35s or more, matching Liam's 'There is an | encouragement' chunk", () => {
  // Built to reproduce the documented chunking, not his literal export timings.
  const words = [
    w(0, 0.2, "There"),
    w(0.2, 0.4, "is"),
    w(0.4, 0.6, "an"),
    w(1.0, 1.8, "encouragement"), // 0.4s pause before it: breaks on its own anyway (chars), see below
    w(2.2, 2.4, "to"), // 0.4s pause before it forces a break here too
    w(2.4, 2.7, "have"),
    w(2.7, 3.2, "somebody"),
    w(3.2, 3.4, "wake"),
    w(3.4, 3.6, "you"),
    w(3.6, 3.8, "up?"),
  ];
  const out = splitCaptions(words);
  assert.deepEqual(
    out.map((c) => c.text),
    ["There is an", "encouragement", "to have somebody", "wake you up?"],
  );
});

test("negative control: without a pause, a short word after a long one would otherwise have joined", () => {
  const words = [w(0, 1, "encouragement"), w(1, 1.2, "to")]; // back to back, no pause
  const out = splitCaptions(words);
  assert.deepEqual(out.map((c) => c.text), ["encouragement to"], "no pause and it fits in chars: they join");
});

test("captions sit back to back when the gap to the next is 1s or under: one ends where the next starts", () => {
  const words = [w(0, 0.5, "hi"), w(1.2, 1.5, "there")]; // 0.7s gap
  const out = splitCaptions(words, { maxWords: 1 });
  assert.equal(out[0].end, out[1].start);
  assert.equal(out[0].end, 1.2);
});

test("a pause over 1s ends the caption early instead of holding it open to the next one", () => {
  const words = [w(0, 0.5, "hi"), w(2, 2.5, "there")]; // 1.5s gap
  const out = splitCaptions(words, { maxWords: 1 });
  assert.equal(out[0].end, 0.7, "ends 0.2s after its last word rather than stretching to 2.0");
});

test("negative control: a pause exactly at 1s still holds the caption open to the next one's start", () => {
  const words = [w(0, 0.5, "hi"), w(1.5, 1.7, "there")]; // exactly a 1s gap
  const out = splitCaptions(words, { maxWords: 1 });
  assert.equal(out[0].end, 1.5, "a 1s gap is not yet 'over 1s', so it stays back to back");
});

test("the last caption ends 0.2s after its own last word", () => {
  const out = splitCaptions([w(0, 0.5, "hi")]);
  assert.equal(out[0].end, 0.7);
});

test("YouTube's >> speaker-change marker never reaches a caption, as its own word or stuck to one", () => {
  const caps = splitCaptions([
    { text: ">>", start: 0, end: 0.1 },
    { text: "Does", start: 0.1, end: 0.4 },
    { text: "that", start: 0.4, end: 0.7 },
    { text: ">>it's", start: 2, end: 2.3 },
    { text: "&gt;&gt;", start: 2.3, end: 2.4 },
    { text: "not", start: 2.4, end: 2.7 },
  ]);
  assert.deepEqual(caps.map((c) => c.text), ["Does that", "it's not"]);
  assert.equal(caps[0].start, 0.1, "the caption starts with the first real word");
});


// ---- natural phrasing (Liam, 5 Dec) ---------------------------------------------------------

const seq = (text: string) => text.split(" ").map((t, i) => w(i * 0.3, i * 0.3 + 0.25, t));

test("a caption never ends on 'and': it starts the next caption instead", () => {
  // Plain limits would give "so we went home" | "and then slept" ... break after "and" is the thing to avoid.
  const out = splitCaptions(seq("we went there and then slept"), { maxWords: 3 }).map((c) => c.text);
  assert.ok(out.every((t) => !/\band$/i.test(t)), JSON.stringify(out));
  assert.ok(out.some((t) => /^and\b/.test(t)), JSON.stringify(out));
});

test("the break lands before 'and', not after it: limits alone would have given 'we went and | then slept'", () => {
  // maxWords 1 allows 3 words, so the limit falls right after "and".
  assert.deepEqual(splitCaptions(seq("we went and then slept"), { maxWords: 1, maxChars: 40 }).map((c) => c.text), ["we went", "and then slept"]);
  // the same words with a non-joining third word keep the plain limit break (the rule is about the word, not the position)
  assert.deepEqual(splitCaptions(seq("we went home then slept"), { maxWords: 1, maxChars: 40 }).map((c) => c.text), ["we went home", "then slept"]);
});

test("conjunctions are not left at a caption's end either, but articles and prepositions may end one (as in his edit: 'this is the | misunderstanding')", () => {
  const ends = splitCaptions(seq("this is the misunderstanding"), { maxWords: 3, maxChars: 16 }).map((c) => c.text);
  assert.deepEqual(ends, ["this is the", "misunderstanding"]);
  assert.equal(splitCaptions(seq("means to get to your goal"), { maxWords: 4, maxChars: 16 }).map((c) => c.text)[0], "means to get to");
  for (const word of ["or", "because", "but", "so"]) {
    const out = splitCaptions(seq(`one two three ${word} fourth fifth`), { maxWords: 4, maxChars: 40 }).map((c) => c.text);
    assert.ok(out.every((t) => t.split(" ").slice(-1)[0] !== word), `${word}: ${JSON.stringify(out)}`);
  }
});

test("a name stays together: capitalised words in a run are not split", () => {
  const out = splitCaptions(seq("ask him about Sheikh Uthman Farooq today"), { maxWords: 3, maxChars: 40 }).map((c) => c.text);
  assert.ok(out.some((t) => t.includes("Sheikh Uthman Farooq")), JSON.stringify(out));
});

test("a sentence end or a pause still breaks even after a joining word (the speaker stopped)", () => {
  const out = splitCaptions([w(0, 0.2, "ready"), w(0.2, 0.4, "and,"), w(0.5, 0.7, "go")], { maxChars: 40, maxWords: 5 }).map((c) => c.text);
  assert.deepEqual(out, ["ready and", "go"]);
});

test("no punctuation reaches a caption; capitals, apostrophes and inner hyphens stay", () => {
  const out = splitCaptions([w(0, 0.3, "Don't."), w(0.3, 0.6, "\"well-known\""), w(0.6, 0.9, "Allah,")], { maxChars: 40, maxWords: 5 }).map((c) => c.text);
  assert.ok(out.every((t) => !/[.,!;:"]/.test(t)), JSON.stringify(out));
  assert.equal(splitCaptions([w(0, 0.3, "any"), w(0.3, 0.6, "money?")]).map((c) => c.text)[0], "any money?", "a question mark stays, as in his edit");
  assert.ok(out.join(" ").includes("Don't") && out.join(" ").includes("well-known") && out.join(" ").includes("Allah"));
});

test("a lone joining word with nothing before it is left to start its own caption group", () => {
  const out = splitCaptions(seq("and then we left"), { maxWords: 3 }).map((c) => c.text);
  assert.equal(out[0].split(" ")[0], "and");
});
