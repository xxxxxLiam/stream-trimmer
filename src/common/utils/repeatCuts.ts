/**
 * File: repeatCuts.ts
 * Path: src/common/utils/repeatCuts.ts
 * Description: Auto-edit word-timing brief (briefs/engine-word-timing.md), step 4: finds the
 *   repeated words, false-start restarts and filler words ("um"/"uh"/"erm") inside a transcript's
 *   own word timings and returns the time ranges to cut them. Pure: no storage, no ffmpeg, no
 *   whisper-cli — just the word list this session's later PRs will source from either YouTube's
 *   captions or Clipr's own offline timing. Shares `pauseCuts.ts`'s 0.1s pad convention so a cut
 *   never clips into a kept word's own sound. Not yet wired into the auto-edit pipeline: that's a
 *   later PR, once the word-timing source itself (whisper-cli) exists.
 */
export type TimeRange = { start: number; end: number };

export interface TimedWord {
  start: number;
  end: number;
  text: string;
}

/** Kept on each side of a cut, same constant `pauseCuts.ts` uses for pause cuts. */
const PAD_SECONDS = 0.1;

/** A clip never loses more than this fraction of its length to repeat/restart/filler cuts. */
const MAX_REPEAT_CUT_FRACTION = 0.4;

const MAX_IMMEDIATE_REPEAT_WORDS = 3;
const MAX_RESTART_RUN_WORDS = 5;

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9']/g, "");
}

function sameWord(a: TimedWord, b: TimedWord): boolean {
  return normalize(a.text) === normalize(b.text);
}

const FILLERS = new Set(["um", "uh", "erm"]);

function isFiller(word: TimedWord): boolean {
  return FILLERS.has(normalize(word.text));
}

/** The time range to cut for removing words[fromIndex..toIndex] (inclusive), padded into the kept words on either side. */
function cutRangeForIndices(words: readonly TimedWord[], fromIndex: number, toIndex: number): TimeRange {
  const prev = fromIndex > 0 ? words[fromIndex - 1] : null;
  const next = toIndex < words.length - 1 ? words[toIndex + 1] : null;
  const start = prev ? prev.end + PAD_SECONDS : words[fromIndex].start;
  const end = next ? next.start - PAD_SECONDS : words[toIndex].end;
  return { start, end };
}

/**
 * Immediate repeats of 1 to 3 words ("I I think", "you know you know"): the earlier occurrence is
 * cut, the last one is kept. Longer repeat lengths are preferred over shorter ones at the same
 * position so "you know you know" is cut as one 2-word repeat, not two 1-word repeats.
 */
function findImmediateRepeatSpans(words: readonly TimedWord[]): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  let i = 0;
  while (i < words.length) {
    let matchedLength = 0;
    for (let k = MAX_IMMEDIATE_REPEAT_WORDS; k >= 1; k--) {
      if (i + 2 * k > words.length) continue;
      let equal = true;
      for (let j = 0; j < k; j++) {
        if (!sameWord(words[i + j], words[i + k + j])) {
          equal = false;
          break;
        }
      }
      if (equal) {
        matchedLength = k;
        break;
      }
    }
    if (matchedLength > 0) {
      spans.push([i, i + matchedLength - 1]);
      i += 2 * matchedLength;
    } else {
      i++;
    }
  }
  return spans;
}

/**
 * False-start restarts: a run of 2 to 5 words that stops and then starts again with the same
 * first word (the brief's "same first word or two" — matching the first word is enough to call it
 * a restart; a second-word match too only makes it a stronger one, not a required one). The
 * abandoned run is cut; the restart itself is left for the next pass over the array.
 */
function findRestartSpans(words: readonly TimedWord[], alreadyCut: (index: number) => boolean): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  let i = 0;
  while (i < words.length) {
    // A filler word recurring later in the transcript is not a restart's own opening word — that's
    // just the same common filler said twice, unrelated — so filler words never anchor a restart;
    // the filler detector below cuts each one on its own.
    if (alreadyCut(i) || isFiller(words[i])) {
      i++;
      continue;
    }
    let runLength = 0;
    for (let L = MAX_RESTART_RUN_WORDS; L >= 2; L--) {
      const restartIndex = i + L;
      if (restartIndex >= words.length) continue;
      if (alreadyCut(restartIndex)) continue;
      if (sameWord(words[i], words[restartIndex])) {
        runLength = L;
        break;
      }
    }
    if (runLength > 0) {
      spans.push([i, i + runLength - 1]);
      i += runLength;
    } else {
      i++;
    }
  }
  return spans;
}

function findFillerSpans(words: readonly TimedWord[], alreadyCut: (index: number) => boolean): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  for (let i = 0; i < words.length; i++) {
    if (alreadyCut(i)) continue;
    if (isFiller(words[i])) spans.push([i, i]);
  }
  return spans;
}

/**
 * The ranges to cut out of `range` for repeated words, false-start restarts and filler words,
 * found from `words`' own timings. Capped at `MAX_REPEAT_CUT_FRACTION` of `range`'s length: if the
 * candidate cuts would remove more than that, the latest ones (by start time) are dropped first —
 * a transcript that reads this repetitive is more likely a bad transcript than a genuinely messy
 * take, and keeping the earliest material is safer than gutting the clip's own ending.
 */
export function repeatCutRanges(words: readonly TimedWord[], range: TimeRange): TimeRange[] {
  if (words.length === 0) return [];
  const sorted = [...words].sort((a, b) => a.start - b.start);

  const cutIndexSpans: Array<[number, number]> = [];
  const isIndexCut = (index: number) => cutIndexSpans.some(([a, b]) => index >= a && index <= b);

  for (const span of findImmediateRepeatSpans(sorted)) cutIndexSpans.push(span);
  for (const span of findRestartSpans(sorted, isIndexCut)) cutIndexSpans.push(span);
  for (const span of findFillerSpans(sorted, isIndexCut)) cutIndexSpans.push(span);

  let cuts = cutIndexSpans
    .map(([from, to]) => cutRangeForIndices(sorted, from, to))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start);

  const maxCutSeconds = (range.end - range.start) * MAX_REPEAT_CUT_FRACTION;
  let totalCutSeconds = cuts.reduce((sum, r) => sum + (r.end - r.start), 0);
  while (totalCutSeconds > maxCutSeconds && cuts.length > 0) {
    const dropped = cuts.pop()!;
    totalCutSeconds -= dropped.end - dropped.start;
  }

  return cuts;
}
