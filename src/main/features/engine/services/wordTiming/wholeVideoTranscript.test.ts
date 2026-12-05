/**
 * File: wholeVideoTranscript.test.ts
 * Path: src/main/features/engine/services/wordTiming/wholeVideoTranscript.test.ts
 * Description: The whole-video transcript job with every outside step stubbed: the bigger model when it
 *   can be had, the base model when not, the cache, one-at-a-time, and cancel.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { beforeEach } from "node:test";
import { cancelTranscript, resetTranscriptJobs, startTranscript, transcriptSettled, transcriptStatus, type TranscriptDeps } from "./wholeVideoTranscript";

const W = (text: string, start: number) => ({ text, start, end: start + 0.3 });
const cacheDir = () => fs.mkdtempSync(path.join(os.tmpdir(), "wvt-"));

function deps(over: Partial<TranscriptDeps> & { log?: string[] } = {}): TranscriptDeps {
  const log = over.log ?? [];
  return {
    cacheDir: cacheDir(),
    fetchAudio: async (dir) => (log.push("fetch"), fs.writeFileSync(path.join(dir, "a.m4a"), "x"), path.join(dir, "a.m4a")),
    largeModel: async (p) => (log.push("model"), p(0.5), "/models/large.bin"),
    transcribe: async (_a, _w, m) => (log.push(`whisper-${m.kind}`), [W(m.kind, 0), W("words", 1)]),
    ...over,
  };
}

beforeEach(() => resetTranscriptJobs());

test("the audio is fetched, the bigger model used, and the words come back saying which model made them", async () => {
  const log: string[] = [];
  startTranscript("vid00000001", deps({ log }));
  await transcriptSettled("vid00000001");
  const s = transcriptStatus("vid00000001")!;
  assert.equal(s.state, "done");
  assert.equal(s.model, "large");
  assert.deepEqual(s.words?.map((w) => w.text), ["large", "words"]);
  assert.deepEqual(log, ["fetch", "model", "whisper-large"]);
});

test("a bigger model that cannot be downloaded falls back to the base one, and the answer says so", async () => {
  startTranscript("vid00000002", deps({ largeModel: async () => { throw new Error("Clipr could not reach the place the bigger transcript model comes from."); } }));
  await transcriptSettled("vid00000002");
  const s = transcriptStatus("vid00000002")!;
  assert.equal(s.state, "done");
  assert.equal(s.model, "base");
  assert.match(s.note ?? "", /smaller one/);
});

test("a bigger model that downloads but cannot run falls back to base too", async () => {
  startTranscript("vid00000003", deps({ transcribe: async (_a, _w, m) => { if (m.kind === "large") throw new Error("unknown model"); return [W("base", 0)]; } }));
  await transcriptSettled("vid00000003");
  assert.equal(transcriptStatus("vid00000003")!.model, "base");
});

test("negative control: with no bigger model on offer (no whisper program) the base model is used without a note", async () => {
  startTranscript("vid00000004", deps({ largeModel: async () => null }));
  await transcriptSettled("vid00000004");
  const s = transcriptStatus("vid00000004")!;
  assert.equal(s.model, "base");
  assert.equal(s.note, undefined);
});

test("a failed fetch is a failed job with the reason; starting again tries again", async () => {
  let n = 0;
  const d = deps({ fetchAudio: async () => { n++; throw new Error("Sign in to confirm you're not a bot"); } });
  startTranscript("vid00000005", d);
  await transcriptSettled("vid00000005");
  assert.equal(transcriptStatus("vid00000005")!.state, "failed");
  assert.match(transcriptStatus("vid00000005")!.error ?? "", /Sign in/);
  startTranscript("vid00000005", d);
  await transcriptSettled("vid00000005");
  assert.equal(n, 2);
});

test("no speech at all is a failure, not an empty transcript", async () => {
  startTranscript("vid00000006", deps({ transcribe: async () => [] }));
  await transcriptSettled("vid00000006");
  assert.equal(transcriptStatus("vid00000006")!.state, "failed");
});

test("finished words are cached: a second start in a new process runs nothing", async () => {
  const log: string[] = [];
  const d = deps({ log });
  startTranscript("vid00000007", d);
  await transcriptSettled("vid00000007");
  resetTranscriptJobs();
  log.length = 0;
  const s = startTranscript("vid00000007", d);
  assert.equal(s.state, "done");
  assert.equal(s.model, "large");
  assert.deepEqual(log, []);
});

test("starting a video that is already running joins it instead of running twice", async () => {
  const log: string[] = [];
  const d = deps({ log });
  startTranscript("vid00000008", d);
  startTranscript("vid00000008", d);
  await transcriptSettled("vid00000008");
  assert.equal(log.filter((l) => l === "fetch").length, 1);
});

test("one video at a time: the second waits for the first", async () => {
  const order: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const a = deps({ fetchAudio: async (dir) => { order.push("a-start"); await gate; order.push("a-end"); fs.writeFileSync(path.join(dir, "a.m4a"), "x"); return path.join(dir, "a.m4a"); } });
  const b = deps({ fetchAudio: async (dir) => { order.push("b-start"); fs.writeFileSync(path.join(dir, "a.m4a"), "x"); return path.join(dir, "a.m4a"); } });
  startTranscript("vid0000000a", a);
  const second = startTranscript("vid0000000b", b);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(second.state, "queued");
  assert.deepEqual(order, ["a-start"]);
  release();
  await transcriptSettled("vid0000000b");
  assert.deepEqual(order, ["a-start", "a-end", "b-start"]);
});

test("cancel stops a queued job before it starts and forgets it", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const log: string[] = [];
  startTranscript("vid0000000c", deps({ fetchAudio: async (dir) => { await gate; fs.writeFileSync(path.join(dir, "a.m4a"), "x"); return path.join(dir, "a.m4a"); } }));
  startTranscript("vid0000000d", deps({ log }));
  cancelTranscript("vid0000000d");
  assert.equal(transcriptStatus("vid0000000d"), undefined);
  release();
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(log, [], "the cancelled one never ran");
});
