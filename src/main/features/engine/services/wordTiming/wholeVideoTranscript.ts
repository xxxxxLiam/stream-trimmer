/**
 * File: wholeVideoTranscript.ts
 * Path: src/main/features/engine/services/wordTiming/wholeVideoTranscript.ts
 * Description: Clipr's own whole-video transcript (plans/script-cut-plan.md §3 step 0): the video's audio
 *   is fetched in the background, then Whisper times every word. The bigger multilingual model
 *   (large-v3-turbo) is used when it can be had (downloaded once, with the size and checksum checked),
 *   else the bundled base model, and the answer says which. One job per video, one running at a time
 *   (a second waits), cancellable, and the finished words are cached in the temp folder so reopening a
 *   video costs nothing. Every outside step is injected, so the whole flow runs in tests with no network.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { TimedWord } from "./whisperJson";

export type TranscriptModel = "large" | "base";

export interface TranscriptStatus {
  state: "queued" | "fetching" | "model" | "transcribing" | "done" | "failed";
  /** 0 to 1 while the bigger model downloads. */
  modelProgress?: number;
  /** Which model made the words (set when done). */
  model?: TranscriptModel;
  words?: TimedWord[];
  /** A plain-words reason, set when failed; also set on a done job that fell back from the bigger model. */
  error?: string;
  note?: string;
}

export interface TranscriptDeps {
  /** Fetches the whole video's audio into `dir`; resolves with the file's path. */
  fetchAudio: (dir: string, signal: AbortSignal) => Promise<string>;
  /** The bigger model's path, downloading it once when missing (progress 0..1); rejects with a plain-words error. */
  largeModel: (onProgress: (p: number) => void, signal: AbortSignal) => Promise<string | null>;
  /** Runs Whisper on the audio with `model` ("large" = the path from largeModel, multilingual; "base" = bundled). */
  transcribe: (audio: string, workDir: string, model: { kind: TranscriptModel; path?: string }, signal: AbortSignal) => Promise<TimedWord[]>;
  /** Where finished words are cached. */
  cacheDir: string;
}

interface Job {
  status: TranscriptStatus;
  abort: AbortController;
  done: Promise<void>;
}

const jobs = new Map<string, Job>();
let tail: Promise<void> = Promise.resolve();

/** Cache key: the video and which model family made the words. */
function cacheFile(dir: string, videoId: string): string {
  const key = crypto.createHash("sha1").update(videoId).digest("hex").slice(0, 16);
  return path.join(dir, `ytwhisper-${key}.json`);
}

function readCache(dir: string, videoId: string): { words: TimedWord[]; model: TranscriptModel } | null {
  try {
    const j = JSON.parse(fs.readFileSync(cacheFile(dir, videoId), "utf8")) as { words?: TimedWord[]; model?: TranscriptModel };
    return Array.isArray(j.words) && j.words.length > 0 && (j.model === "large" || j.model === "base") ? { words: j.words, model: j.model } : null;
  } catch {
    return null;
  }
}

/** The current state of a video's job, or undefined when none was started. */
export function transcriptStatus(videoId: string): TranscriptStatus | undefined {
  return jobs.get(videoId)?.status;
}

/** Stops a video's job (and forgets it) so a later start runs again. */
export function cancelTranscript(videoId: string): void {
  const job = jobs.get(videoId);
  if (!job) return;
  job.abort.abort();
  if (job.status.state !== "done") jobs.delete(videoId);
}

/**
 * Starts the transcript for `videoId` (or joins the one already started). Cached words answer at once.
 * Returns the status now; poll `transcriptStatus` for progress.
 */
export function startTranscript(videoId: string, deps: TranscriptDeps): TranscriptStatus {
  const existing = jobs.get(videoId);
  if (existing && existing.status.state !== "failed") return existing.status;
  const cached = readCache(deps.cacheDir, videoId);
  if (cached) {
    const status: TranscriptStatus = { state: "done", words: cached.words, model: cached.model };
    jobs.set(videoId, { status, abort: new AbortController(), done: Promise.resolve() });
    return status;
  }
  const abort = new AbortController();
  const status: TranscriptStatus = { state: "queued" };
  const run = async () => {
    if (abort.signal.aborted) return;
    const work = fs.mkdtempSync(path.join(os.tmpdir(), "clipr-transcript-"));
    try {
      status.state = "fetching";
      const audio = await deps.fetchAudio(work, abort.signal);
      if (abort.signal.aborted) return;
      status.state = "model";
      let large: string | null = null;
      try {
        large = await deps.largeModel((p) => (status.modelProgress = p), abort.signal);
      } catch (e) {
        status.note = `${e instanceof Error ? e.message : "The bigger transcript model is not available."} Using the smaller one for now.`;
      }
      if (abort.signal.aborted) return;
      status.state = "transcribing";
      let words: TimedWord[] | null = null;
      let model: TranscriptModel = "base";
      if (large) {
        try {
          words = await deps.transcribe(audio, work, { kind: "large", path: large }, abort.signal);
          model = "large";
        } catch (e) {
          if (abort.signal.aborted) return;
          status.note = "The bigger transcript model could not run here, so the smaller one was used.";
        }
      }
      if (!words) words = await deps.transcribe(audio, work, { kind: "base" }, abort.signal);
      if (abort.signal.aborted) return;
      if (words.length === 0) throw new Error("No speech was heard in this video.");
      try {
        fs.writeFileSync(cacheFile(deps.cacheDir, videoId), JSON.stringify({ words, model }));
      } catch {
        /* a cache that cannot be written only costs a rerun */
      }
      Object.assign(status, { state: "done", words, model });
    } catch (e) {
      if (abort.signal.aborted) return;
      Object.assign(status, { state: "failed", error: e instanceof Error && e.message ? e.message : "Clipr could not make a transcript of this video." });
    } finally {
      fs.rmSync(work, { recursive: true, force: true });
    }
  };
  // One at a time: whisper on a long video fills the machine.
  const done = tail.then(run, run);
  tail = done.catch(() => undefined);
  jobs.set(videoId, { status, abort, done });
  return status;
}

/** Resolves when the video's job has finished or failed (tests). */
export async function transcriptSettled(videoId: string): Promise<void> {
  await jobs.get(videoId)?.done;
}

/** Forgets every job (tests). */
export function resetTranscriptJobs(): void {
  for (const j of jobs.values()) j.abort.abort();
  jobs.clear();
  tail = Promise.resolve();
}
