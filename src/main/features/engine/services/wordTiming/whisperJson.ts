/**
 * File: whisperJson.ts
 * Path: src/main/features/engine/services/wordTiming/whisperJson.ts
 * Description: Parses whisper-cli's `-oj -ojf` JSON output into timed words (the same
 *   `{ text, start, end }` shape `captionSplit.ts` already takes). Pure: no file I/O, no
 *   child process.
 *
 *   The top-level shape (`systeminfo`/`model`/`params`/`result`/`transcription`) was confirmed
 *   for real against the bundled whisper-cli binary in this sandbox (PR #370's own build). The
 *   per-segment/per-token field names (`offsets.from`/`to` in milliseconds, `tokens[].text` as
 *   BPE pieces where a leading space marks a new word) are whisper.cpp's own documented output
 *   format, not re-verified against a real transcription here: the only model available in this
 *   sandbox (whisper.cpp's own "for-tests" fixture) carries random weights and transcribes
 *   nothing (see bundleBinaries.test.ts), and the real production model cannot be downloaded
 *   from this sandbox's network policy. Parsing is written defensively (missing fields degrade
 *   gracefully to a cruder split) rather than assuming the shape is exactly right.
 */

export interface WhisperJsonToken {
  text: string;
  offsets?: { from: number; to: number };
}

export interface WhisperJsonSegment {
  text: string;
  offsets?: { from: number; to: number };
  tokens?: WhisperJsonToken[];
}

export interface WhisperJsonOutput {
  transcription?: WhisperJsonSegment[];
}

export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

/** whisper.cpp's own non-text markers: "[_BEG_]", "[_TT_123]", "[_SOT_]", blank/silence, etc. */
function isSpecialToken(text: string): boolean {
  return /^\s*\[[^\]]*\]\s*$/.test(text) || text.trim() === "";
}

/**
 * BPE token pieces back into whole words: a piece starting with whitespace begins a new word
 * (whisper.cpp's tokenizer marks a word boundary this way); anything else continues the word
 * before it. Special tokens are dropped outright.
 *
 * A token missing `offsets` (whisper.cpp omits it when that one token's own timing wasn't
 * resolved — see cli.cpp's `output_json`, which only writes "offsets" when a token's t0/t1 are
 * both valid) must still start a new word when it carries the leading-space marker: the word
 * boundary comes from the token's TEXT, not from whether whisper.cpp could time it. Deciding the
 * boundary by offset-presence instead (the previous bug here) let an offset-less word's own
 * leading-space token get skipped entirely, so a LATER continuation piece of that same word (one
 * that does carry a timestamp, often well after the previous word actually ended) was wrongly
 * read as still continuing the PREVIOUS word — stretching that previous word's `end` forward by
 * however far ahead that continuation's timestamp was, which both merges two words' text together
 * wrong and (via `captionSplit.ts`'s pause-based line breaks, which compare a word's `end` to the
 * next word's `start`) can suppress a real pause long enough to glue several real words into one
 * oversized caption — a plausible mechanism for Liam's "captions are very long" report, though it
 * could not be reproduced against a live transcription here (see the file header).
 *
 * A word that never gets a single timestamped token is dropped (nothing to time it with) —
 * same conservative behavior as before, just without corrupting an unrelated word to get there.
 */
function mergeTokensIntoWords(tokens: readonly WhisperJsonToken[]): TimedWord[] {
  const words: TimedWord[] = [];
  let text = "";
  let start: number | null = null;
  let end: number | null = null;
  let open = false;

  const flush = () => {
    const cleaned = text.trim();
    if (open && cleaned && start !== null && end !== null) words.push({ text: cleaned, start, end });
    text = "";
    start = null;
    end = null;
    open = false;
  };

  for (const t of tokens) {
    if (isSpecialToken(t.text)) continue;
    const cleaned = t.text.trim();
    if (!cleaned) continue;
    if (!open || /^\s/.test(t.text)) {
      flush();
      open = true;
    }
    text += cleaned;
    if (t.offsets) {
      const s = t.offsets.from / 1000;
      const e = t.offsets.to / 1000;
      start = start === null ? s : Math.min(start, s);
      end = end === null ? e : Math.max(end, e);
    }
  }
  flush();
  return words;
}

/** Last-resort fallback when a segment has no usable per-token data: splits its text evenly over its own offsets. */
function wordsFromSegmentText(seg: WhisperJsonSegment): TimedWord[] {
  const text = seg.text.trim();
  if (!text || !seg.offsets) return [];
  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];
  const start = seg.offsets.from / 1000;
  const end = seg.offsets.to / 1000;
  const span = Math.max(0, end - start);
  const step = span / parts.length;
  return parts.map((w, i) => ({ text: w, start: start + step * i, end: start + step * (i + 1) }));
}

/** Parses whisper-cli's full JSON output into an ordered list of timed words. */
export function parseWhisperWords(json: WhisperJsonOutput): TimedWord[] {
  const out: TimedWord[] = [];
  for (const seg of json.transcription ?? []) {
    const cleanTokens = (seg.tokens ?? []).filter((t) => t.offsets && !isSpecialToken(t.text));
    const words = cleanTokens.length > 0 ? mergeTokensIntoWords(seg.tokens!) : wordsFromSegmentText(seg);
    out.push(...words);
  }
  return out;
}
