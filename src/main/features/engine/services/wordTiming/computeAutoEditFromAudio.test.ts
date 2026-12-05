import assert from "node:assert/strict";
import test from "node:test";
import { computeAutoEditFromAudio } from "./computeAutoEditFromAudio";

const w = (text: string, start: number, end: number) => ({ text, start, end });
// "hello there" (0-1s) then a 2s silence, then "general kenobi" (3-4s) — same fixture shape as
// autoEditPayload.test.ts's renderer-side test, so the two paths can be sanity-compared by eye.
const words = [w("hello", 0, 0.5), w("there", 0.5, 1), w("general", 3, 3.5), w("kenobi", 3.5, 4)];
const fakeWhisper = async () => words;

test("pause setting off and no captions: never even calls whisper (returns undefined synchronously-ish)", async () => {
  let called = false;
  const result = await computeAutoEditFromAudio("v.mp4", "/tmp/x", 4, { pauseSetting: "off", captionsOn: false }, async () => {
    called = true;
    return words;
  });
  assert.equal(result, undefined);
  assert.equal(called, false, "whisper must not run when nothing was asked for");
});

test("pause cuts: kept ranges match the gap between the two lines, repeat cuts leave them untouched here", async () => {
  const result = await computeAutoEditFromAudio("v.mp4", "/tmp/x", 4, { pauseSetting: "natural" }, fakeWhisper);
  assert.deepEqual(result?.keptRanges, [{ start: 0, end: 1.1 }, { start: 2.9, end: 4 }]);
  assert.deepEqual(result?.words, words, "step 7: the raw timed words are always returned for saving with the clip");
});

test("captions build against the original 16:9 canvas by default", async () => {
  const result = await computeAutoEditFromAudio("v.mp4", "/tmp/x", 4, { pauseSetting: "off", captionsOn: true }, fakeWhisper);
  assert.match(result!.captionsAss!, /PlayResX: 1920/);
  assert.match(result!.captionsAss!, /PlayResY: 1080/);
});

test("vertical: captions build against the 1080x1920 crop's own canvas, not the original 16:9 — a caption sized for the wrong canvas can land outside the cropped frame", async () => {
  const result = await computeAutoEditFromAudio("v.mp4", "/tmp/x", 4, { pauseSetting: "off", captionsOn: true, vertical: true }, fakeWhisper);
  assert.match(result!.captionsAss!, /PlayResX: 1080/);
  assert.match(result!.captionsAss!, /PlayResY: 1920/);
});

test("negative control: whisper failing never throws — falls back to undefined, same as no reliable timing today", async () => {
  const result = await computeAutoEditFromAudio("v.mp4", "/tmp/x", 4, { pauseSetting: "natural" }, async () => {
    throw new Error("no whisper-cli bundled");
  });
  assert.equal(result, undefined);
});

test("no speech found: whisper returns an empty array, which is also a safe no-op, not a crash", async () => {
  const result = await computeAutoEditFromAudio("v.mp4", "/tmp/x", 4, { pauseSetting: "natural" }, async () => []);
  assert.equal(result, undefined);
});

test("every clip step 5: transcriptWords aligns Whisper's own run, so the caption keeps the transcript's own spelling/casing while still using Whisper's real timing", async () => {
  // Whisper's own ASR is flat lowercase, no punctuation. transcriptWords carries the transcript's
  // actual text ("General Kenobi!") with bogus (zeroed) times of its own — captionWhisperAlign
  // barely uses a caption word's own time (only as an interpolation fallback), so this also proves
  // Whisper's real timing wins, not the transcript's placeholder zeros.
  const misheard = [w("hello", 0, 0.5), w("there", 0.5, 1), w("general", 3, 3.5), w("kenobi", 3.5, 4)];
  const transcriptWords = [w("Hello", 0, 0), w("there", 0, 0), w("General", 0, 0), w("Kenobi!", 0, 0)];
  const result = await computeAutoEditFromAudio(
    "v.mp4",
    "/tmp/x",
    4,
    { pauseSetting: "off", captionsOn: true, transcriptWords },
    async () => misheard,
  );
  // Before this change, transcriptWords didn't exist and had no effect: the caption would have
  // been built straight from Whisper's own flat ASR text, so this assertion would have failed.
  assert.match(result!.captionsAss!, /General Kenobi(?!!)/);
  // And it's positioned where Whisper actually heard it (3s in), not at the transcript's own
  // placeholder time of 0 — proof Whisper's timing, not the transcript's, drives the cut.
  const generalLine = result!.captionsAss!.split("\n").find((l) => l.startsWith("Dialogue:") && l.includes("General"));
  assert.ok(generalLine && !generalLine.includes("0:00:00"), `expected "General" timed at ~3s, got: ${generalLine}`);
});
