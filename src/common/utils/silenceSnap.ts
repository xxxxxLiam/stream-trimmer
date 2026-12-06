/**
 * File: silenceSnap.ts
 * Path: src/common/utils/silenceSnap.ts
 * Description: Puts Whisper's word times on the real speech. Whisper often stretches a word across
 *   the quiet before or after it (a start that sits early in a pause, an end that runs on into one),
 *   which hides the pause from the pause cuts and makes captions show before the voice. Given the
 *   spans where the audio is truly silent (ffmpeg silencedetect), a word's start is moved out of a
 *   silence to where it ends (the voice coming in), a word's end is moved back to where a silence
 *   starts, and a word that lies wholly inside a silence (nothing was said there) is dropped.
 *   Silence that falls INSIDE a word is left alone: the word keeps its whole span. Pure.
 */
export interface SnapWord {
  text: string;
  start: number;
  end: number;
}
export interface SilenceSpan {
  start: number;
  end: number;
}

/** A word must keep at least this much sound after snapping, else it is treated as lying in silence. */
const MIN_WORD_SECONDS = 0.04;

export function snapWordsToSilence<T extends SnapWord>(words: readonly T[], silences: readonly SilenceSpan[]): T[] {
  if (silences.length === 0) return words.map((w) => ({ ...w }));
  const spans = [...silences].sort((a, b) => a.start - b.start);
  const out: T[] = [];
  for (const w of words) {
    let start = w.start;
    let end = w.end;
    for (const s of spans) {
      if (s.end <= start) continue;
      if (s.start >= end) break;
      if (s.start <= start && s.end > start) start = Math.min(s.end, end); // starts in a silence: the voice comes in at its end
      if (s.start < end && s.end >= end) end = Math.max(s.start, start); // ends in a silence: the voice stops where it starts
    }
    if (end - start < MIN_WORD_SECONDS && w.end - w.start >= MIN_WORD_SECONDS) continue; // wholly silent: nothing was said
    out.push({ ...w, start, end });
  }
  return out;
}

/** Parses ffmpeg silencedetect's stderr into spans; a silence still open at the end of the file runs to `totalSec`. */
export function parseSilenceSpans(stderr: string, totalSec?: number): SilenceSpan[] {
  const out: SilenceSpan[] = [];
  let open: number | null = null;
  for (const line of stderr.split(/\r?\n/)) {
    const s = /silence_start:\s*(-?[\d.]+)/.exec(line);
    if (s) open = Math.max(0, Number(s[1]));
    const e = /silence_end:\s*(-?[\d.]+)/.exec(line);
    if (e && open !== null) {
      if (Number(e[1]) > open) out.push({ start: open, end: Number(e[1]) });
      open = null;
    }
  }
  if (open !== null && totalSec !== undefined && totalSec > open) out.push({ start: open, end: totalSec });
  return out;
}

/**
 * Parses whisper.cpp's `whisper-vad-speech-segments` output ("Speech segment 0: start = 1.20, end = 4.80") into the
 * spans where a voice is speaking. The tool's own help says centiseconds; some builds print seconds, so when the
 * numbers run well past the file's length they are taken as centiseconds. Empty if no segment line is found.
 */
export function parseVadSpeechSpans(stdout: string, totalSec?: number): SilenceSpan[] {
  const raw: SilenceSpan[] = [];
  for (const m of stdout.matchAll(/Speech segment \d+:\s*start\s*=\s*(-?[\d.]+),\s*end\s*=\s*(-?[\d.]+)/g)) {
    raw.push({ start: Number(m[1]), end: Number(m[2]) });
  }
  const top = raw.reduce((max, r) => Math.max(max, r.end), 0);
  const centi = totalSec !== undefined ? top > totalSec * 1.5 : top > 600;
  return raw.map((r) => (centi ? { start: r.start / 100, end: r.end / 100 } : r)).filter((r) => r.end > r.start);
}

/** The quiet between the voice spans over [0, totalSec]: everything that is not someone speaking, background noise included. */
export function silencesFromSpeech(speech: readonly SilenceSpan[], totalSec: number): SilenceSpan[] {
  const sorted = [...speech].sort((a, b) => a.start - b.start);
  const out: SilenceSpan[] = [];
  let at = 0;
  for (const s of sorted) {
    if (s.start > at) out.push({ start: at, end: Math.min(s.start, totalSec) });
    at = Math.max(at, s.end);
  }
  if (at < totalSec) out.push({ start: at, end: totalSec });
  return out.filter((r) => r.end > r.start);
}
