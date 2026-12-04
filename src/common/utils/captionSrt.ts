/**
 * File: captionSrt.ts
 * Path: src/common/utils/captionSrt.ts
 * Description: Splits timed captions into an .srt document — Liam's "get the subtitles for it"
 *   ask (4 Dec): he already has a Final Cut project open for a video he auto-captions afterward,
 *   so he needs captions he can import and edit there (File > Import > Captions imports .srt
 *   natively), not a re-rendered video. Pure: no file I/O, same `Caption` shape `captionSplit.ts`
 *   already produces, so this reuses the exact same word-timing and chars/words-limit splitting —
 *   it is only a different serializer for the same split captions.
 */
import type { Caption } from "./captionSplit";

function pad(n: number, width: number): string {
  return String(Math.max(0, Math.trunc(n))).padStart(width, "0");
}

/** Seconds to SRT's "HH:MM:SS,mmm". */
export function srtTime(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)},${pad(ms, 3)}`;
}

/** Builds a full .srt document from already-split captions, in order, 1-based cue numbers. */
export function buildSrt(captions: readonly Caption[]): string {
  return captions
    .map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`)
    .join("\n");
}
