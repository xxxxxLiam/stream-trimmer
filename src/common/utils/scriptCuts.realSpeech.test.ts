/**
 * File: scriptCuts.realSpeech.test.ts
 * Path: src/common/utils/scriptCuts.realSpeech.test.ts
 * Description: Script-cut plan §4 "real speech" row. The text and phrase times are Liam's real
 *   "Zuhd Ship" Final Cut project (5 Dec, uploads a95392b7): an interviewer's questions and "Have
 *   fun" retakes, "Uh"/"um" fillers, a repeated "don't do if you don't", the name spelt "Zud",
 *   "zood" and "zud" by the captions. Word times inside a phrase are spread evenly (the project
 *   only kept phrase times), so this is real wording on approximate word times, NOT real whisper
 *   output; the real pass is the Mac check. The scripts leave out the interviewer and the asides,
 *   and the expected cuts below were worked out by hand from the phrase times.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { scriptCuts, type TimedWord } from "./scriptCuts";

/** [start, end, text] of each caption phrase in the clip, as written into the project. */
const PHRASES: [number, number, string][] = [
  [0.0, 0.933, "to what extent"],
  [0.933, 2.933, "do you go with?"],
  [2.933, 3.967, ">> Can you just"],
  [4.0, 4.467, ">> repeat the"],
  [4.467, 5.333, "question for Oh,"],
  [5.333, 5.467, "yeah."],
  [5.5, 5.9, "Have fun."],
  [5.9, 6.433, "Have fun."],
  [6.467, 7.333, "Uh in the Quran"],
  [7.333, 7.867, "and the Sunnah,"],
  [7.9, 8.367, "it's mentioned"],
  [8.4, 9.733, "many times uh"],
  [9.733, 10.667, "the prophet was"],
  [10.7, 11.333, "living a life of"],
  [11.333, 12.367, "Zud."],
  [12.4, 13.033, "Can you please"],
  [13.033, 14.133, "define what zood"],
  [14.133, 15.067, "means?"],
  [15.1, 15.567, "What does that"],
  [15.6, 16.0, "mean for"],
  [16.0, 16.533, "brothers?"],
  [16.533, 17.0, "Should they live"],
  [17.033, 17.733, "a life of zood?"],
  [17.733, 18.2, "How does it"],
  [18.233, 19.5, "work?"],
  [19.5, 19.967, ">> And what's"],
  [20.0, 21.033, "the limit?"],
  [21.033, 21.9, ">> No doubt that"],
  [21.9, 23.0, "the Quran and"],
  [23.033, 24.767, "the hadith and"],
  [24.8, 27.333, "the sahaba and"],
  [27.333, 29.233, "others show us a"],
  [29.267, 30.467, "great example of"],
  [30.467, 31.333, "how to live with"],
  [31.333, 33.8, "zud meaning not"],
  [33.833, 34.533, "being attached"],
  [34.533, 35.233, "to the worldly"],
  [35.267, 35.5, "life."],
  [35.5, 35.9, ">> Is that what"],
  [35.9, 37.167, "zood means?"]
];

const WORDS: TimedWord[] = PHRASES.flatMap(([start, end, text]) => {
  const ws = text.replace(/>>/g, "").split(/\s+/).filter(Boolean);
  const step = (end - start) / ws.length;
  return ws.map((w, i) => ({ text: w, start: start + i * step, end: start + (i + 1) * step }));
});

// Two import rows, as the other AI would write them: the hook sentence, then the guest's answer.
const SECTIONS = [
  { spanStart: 5.4, spanEnd: 13.9, script: "In the Quran and the Sunnah, it's mentioned many times the prophet was living a life of Zuhd." },
  { spanStart: 20.5, spanEnd: 37.2, script: "No doubt that the Quran and the hadith and the sahaba and others show us a great example of how to live with Zuhd, meaning not being attached to the worldly life." },
];

const near = (a: number, b: number, tol = 0.02) => Math.abs(a - b) <= tol;

test("real speech: the interviewer, the retake and the fillers are cut; the script's words stay", () => {
  const r = scriptCuts(SECTIONS, WORDS, "off");
  assert.deepEqual(r.sectionsSkipped, []);
  assert.deepEqual(r.unmatched, []);
  const said = r.words.map((w) => w.text).join(" ");
  assert.ok(!/Have fun|Can you|>>|\bUh\b|\bum\b/i.test(said), said);
  // the script's own spelling wins over the captions' "Zud" / "zud"
  assert.equal((said.match(/Zuhd/g) ?? []).length, 2, said);
});

test("real speech: the kept ranges are where the hand check says", () => {
  const { keptRanges: k } = scriptCuts(SECTIONS, WORDS, "off");
  // Worked by hand. Word times are spread evenly, so every cut word touches its kept neighbour and a
  // pad may not reach into it (it would let the cut word's first sound back in): each edge sits
  // exactly on the neighbour. "Uh in the Quran" is 6.467-7.333, four words of 0.2167 s, so the kept
  // run starts at "in" 6.683. "many times uh" is 8.4-9.733, 0.444 s a word: "times" ends 9.289 and the
  // "uh" fills 9.289-9.733, so one piece ends at 9.289 and the next starts at "the", 9.733. "life of
  // Zud." ends at 12.4 where the interviewer's "Can you" begins. The answer starts at "No", 21.033
  // (right after the interviewer's "the limit?") and runs to the end of "life." at 35.5, where the
  // interviewer's "Is that what" begins.
  assert.equal(k.length, 3, JSON.stringify(k));
  assert.ok(near(k[0].start, 6.683) && near(k[0].end, 9.289), JSON.stringify(k[0]));
  assert.ok(near(k[1].start, 9.733) && near(k[1].end, 12.4), JSON.stringify(k[1]));
  assert.ok(near(k[2].start, 21.033) && near(k[2].end, 35.5), JSON.stringify(k[2]));
});

test("real speech: a script that does not match the audio is never guessed", () => {
  const r = scriptCuts([{ ...SECTIONS[0], script: "Completely different words that were never spoken in this part of the video at all." }], WORDS, "off");
  assert.equal(r.sectionsSkipped.length, 1);
});
