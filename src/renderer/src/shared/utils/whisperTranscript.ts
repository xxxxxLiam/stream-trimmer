/**
 * File: whisperTranscript.ts
 * Path: src/renderer/src/shared/utils/whisperTranscript.ts
 * Description: The renderer's side of Clipr's own whole-video transcript (plans/script-cut-plan.md §3 step 0):
 *   start the engine's background job for a video, poll it, cancel it, and say in plain words how far it is.
 *   The Transcript tab swaps YouTube's transcript for these words when they arrive, so the copy Liam sends
 *   to his AI carries Whisper's exact times.
 */
import { apiUrl, normalizeYouTubeUrl } from "./clip";
import { cookiePayload } from "./youtubeConnection";
import type { PhraseWord } from "./phraseLines";

export type WhisperState = "none" | "queued" | "fetching" | "model" | "transcribing" | "done" | "failed";

export interface WhisperStatus {
  state: WhisperState;
  modelProgress?: number;
  model?: "large" | "base";
  words?: PhraseWord[];
  error?: string;
  note?: string;
}

type Fetch = typeof fetch;

async function json(res: Response): Promise<WhisperStatus> {
  try {
    const j = (await res.json()) as WhisperStatus;
    return j && typeof j.state === "string" ? j : { state: "failed", error: "Clipr could not start its own transcript." };
  } catch {
    return { state: "failed", error: "Clipr could not start its own transcript." };
  }
}

export async function startWhisperTranscript(url: string, videoId: string, doFetch: Fetch = fetch): Promise<WhisperStatus> {
  const res = await doFetch(apiUrl("/api/whisper-transcript"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: normalizeYouTubeUrl(url), videoId, ...cookiePayload(url) }),
  });
  return json(res);
}

export async function pollWhisperTranscript(videoId: string, doFetch: Fetch = fetch): Promise<WhisperStatus> {
  return json(await doFetch(apiUrl(`/api/whisper-transcript?videoId=${encodeURIComponent(videoId)}`)));
}

export async function cancelWhisperTranscript(videoId: string, doFetch: Fetch = fetch): Promise<void> {
  try {
    await doFetch(apiUrl("/api/whisper-transcript/cancel"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ videoId }) });
  } catch {
    /* nothing to cancel if the engine is gone */
  }
}

/** One dim line for the Transcript tab, or null when there is nothing to say. */
export function whisperStatusLine(s: WhisperStatus | null): string | null {
  if (!s) return null;
  switch (s.state) {
    case "queued":
      return "Clipr’s own transcript is waiting its turn…";
    case "fetching":
      return "Making Clipr’s own transcript: getting the audio…";
    case "model":
      return typeof s.modelProgress === "number" && s.modelProgress > 0
        ? `Making Clipr’s own transcript: getting the better model, once (${Math.round(s.modelProgress * 100)}%)…`
        : "Making Clipr’s own transcript: getting the better model, once…";
    case "transcribing":
      return "Making Clipr’s own transcript: listening to the video…";
    case "failed":
      return s.error ? `Clipr’s own transcript did not work: ${s.error} This is YouTube’s transcript.` : null;
    case "done":
      return s.note ?? null;
    default:
      return null;
  }
}
