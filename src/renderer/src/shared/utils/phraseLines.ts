/**
 * File: phraseLines.ts
 * Path: src/renderer/src/shared/utils/phraseLines.ts
 * Description: The copy format for Clipr's own whole-video transcript (plans/script-cut-plan.md §3 step 0).
 *   One line per phrase, led by its start to a tenth of a second, under a header with the video's link and
 *   title: "[1:12:04.3] it doesn't mean you leave the world." A phrase breaks at a pause of 0.35 s or more
 *   and at 12 words, so a two-hour video fits one AI chat (about 35k tokens). Per-word times stay inside
 *   Clipr; the script's words carry the precision at import. The time reads back through parseTimestamp.
 */

export interface PhraseWord {
  text: string;
  start: number;
  end: number;
}

/** A pause this long between two words ends the phrase. */
export const PHRASE_PAUSE_SECONDS = 0.35;
/** A phrase never runs past this many words. */
export const PHRASE_MAX_WORDS = 12;

/** "1:12:04.3", or "12:04.3" under an hour. Tenths are cut off, never rounded up, so 59.97 s stays 0:59.9. */
export function phraseStamp(seconds: number): string {
  const tenths = Math.max(0, Math.floor(seconds * 10 + 1e-6));
  const t = tenths % 10;
  const total = Math.floor(tenths / 10);
  const s = total % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}.${t}` : `${m}:${ss}.${t}`;
}

/** The words grouped into phrases, each phrase with its own words. */
export function phraseGroups<T extends PhraseWord>(words: readonly T[]): T[][] {
  const out: T[][] = [];
  let cur: T[] = [];
  const flush = () => {
    if (cur.length) out.push(cur);
    cur = [];
  };
  for (const w of words) {
    if (!w.text.trim()) continue;
    const prev = cur[cur.length - 1];
    if (prev && (w.start - prev.end >= PHRASE_PAUSE_SECONDS - 1e-9 || cur.length >= PHRASE_MAX_WORDS)) flush();
    cur.push(w);
  }
  flush();
  return out;
}

/** The words grouped into phrases: [start, text] each. */
export function phrasesOf(words: readonly PhraseWord[]): { start: number; text: string }[] {
  return phraseGroups(words).map((g) => ({ start: g[0].start, text: g.map((w) => w.text.trim()).join(" ") }));
}

/** Transcript lines (the Transcript tab's own shape) made from timed words: one per phrase, words kept. */
export function transcriptLinesFromWords(words: readonly PhraseWord[]): { start: number; end: number; text: string; words: PhraseWord[] }[] {
  return phraseGroups(words).map((g) => ({
    start: g[0].start,
    end: g[g.length - 1].end,
    text: g.map((w) => w.text.trim()).join(" "),
    words: g.map((w) => ({ text: w.text.trim(), start: w.start, end: w.end })),
  }));
}

/** The text to copy: a header, then one "[time] words" line per phrase. */
export function phraseTranscriptText(words: readonly PhraseWord[], video: { url?: string; title?: string }): string {
  const header = [
    video.url ? `Video: ${video.url}` : "",
    video.title ? `Title: ${video.title}` : "",
    "Times are from the start of the video, as h:mm:ss.t (the same form the import reads).",
  ].filter(Boolean);
  const lines = phrasesOf(words).map((p) => `[${phraseStamp(p.start)}] ${p.text}`);
  return [...header, "", ...lines].join("\n");
}
