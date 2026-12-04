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
 * before it. Tokens with no offsets, or special tokens, are dropped.
 */
function mergeTokensIntoWords(tokens: readonly WhisperJsonToken[]): TimedWord[] {
  const words: TimedWord[] = [];
  for (const t of tokens) {
    if (!t.offsets || isSpecialToken(t.text)) continue;
    const cleaned = t.text.trim();
    if (!cleaned) continue;
    const start = t.offsets.from / 1000;
    const end = t.offsets.to / 1000;
    const startsNewWord = words.length === 0 || /^\s/.test(t.text);
    if (startsNewWord) {
      words.push({ text: cleaned, start, end });
    } else {
      const last = words[words.length - 1];
      last.text += cleaned;
      last.end = Math.max(last.end, end);
    }
  }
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
