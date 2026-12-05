/**
 * File: whisperTranscript.test.ts
 * Description: The renderer's side of Clipr's own transcript: the requests, the plain-words status line, and
 *   the wiring that makes its words THE transcript (never replaced by YouTube's) with the phrase copy format.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { transcriptLinesFromWords } from "./phraseLines";
import { cancelWhisperTranscript, pollWhisperTranscript, startWhisperTranscript, whisperStatusLine } from "./whisperTranscript";

const reply = (body: unknown) => async () => ({ ok: true, json: async () => body }) as unknown as Response;

test("start posts the link and the video id; poll asks by video id", async () => {
  const seen: { url: string; body?: string }[] = [];
  const f = (async (url: string, init?: RequestInit) => (seen.push({ url: String(url), body: init?.body as string }), { json: async () => ({ state: "queued" }) })) as unknown as typeof fetch;
  assert.equal((await startWhisperTranscript("https://youtu.be/AAAAAAAAAAA", "AAAAAAAAAAA", f)).state, "queued");
  assert.match(seen[0].url, /\/api\/whisper-transcript$/);
  assert.equal(JSON.parse(seen[0].body!).videoId, "AAAAAAAAAAA");
  await pollWhisperTranscript("AAAAAAAAAAA", f);
  assert.match(seen[1].url, /\/api\/whisper-transcript\?videoId=AAAAAAAAAAA$/);
  await cancelWhisperTranscript("AAAAAAAAAAA", f);
  assert.match(seen[2].url, /\/cancel$/);
});

test("an unreadable or odd answer is a failed status, never a crash", async () => {
  assert.equal((await pollWhisperTranscript("x", async () => ({ json: async () => { throw new Error("no"); } }) as unknown as Response)).state, "failed");
  assert.equal((await pollWhisperTranscript("x", reply({ nope: 1 }))).state, "failed");
});

test("the status line says what is happening, and says nothing when there is nothing to say", () => {
  assert.match(whisperStatusLine({ state: "fetching" })!, /getting the audio/);
  assert.match(whisperStatusLine({ state: "model", modelProgress: 0.42 })!, /42%/);
  assert.match(whisperStatusLine({ state: "transcribing" })!, /listening/);
  assert.match(whisperStatusLine({ state: "failed", error: "No speech was heard in this video." })!, /did not work: No speech.*YouTube’s transcript/);
  assert.match(whisperStatusLine({ state: "done", note: "Using the smaller one for now." })!, /smaller/);
  assert.equal(whisperStatusLine({ state: "done" }), null);
  assert.equal(whisperStatusLine(null), null);
  assert.equal(whisperStatusLine({ state: "none" }), null);
});

test("Whisper's words become one transcript line per phrase, with their words kept for captions", () => {
  const w = (text: string, start: number, end: number) => ({ text, start, end });
  const lines = transcriptLinesFromWords([w("so", 1, 1.2), w("the", 1.2, 1.4), w("plan", 3, 3.4), w("works", 3.4, 3.8)]);
  assert.equal(lines.length, 2, "a 1.6 s pause starts a new phrase");
  assert.deepEqual(lines[0], { start: 1, end: 1.4, text: "so the", words: [w("so", 1, 1.2), w("the", 1.2, 1.4)] });
  assert.equal(lines[1].text, "plan works");
});

test("wiring: Clipr's own words replace the transcript and YouTube's never overwrites them; the copy uses the phrase format", () => {
  const hook = readFileSync("src/renderer/src/modules/clipper/hooks/useTranscriptQueries.ts", "utf8");
  assert.match(hook, /setTranscript\(transcriptLinesFromWords\(s\.words\)\)/);
  assert.match(hook, /setTranscriptKind\("whisper"\)/);
  assert.match(hook, /if \(!whisperDone\.current\) \{\s*setTranscript\(out\.lines\)/);
  assert.match(hook, /if \(loadingTranscript \|\| whisperDone\.current\) return;/);
  assert.match(hook, /void cancelWhisperTranscript\(videoId\)/);
  const menu = readFileSync("src/renderer/src/features/transcript/components/TranscriptCopyMenu.tsx", "utf8");
  assert.match(menu, /transcriptKind === "whisper"\s*\? phraseTranscriptText\(/);
  assert.match(menu, /copy\(whole\(\)\)/);
  const col = readFileSync("src/renderer/src/features/transcript/components/TranscriptColumn.tsx", "utf8");
  assert.match(col, /clipper\.whisperLine/);
});
