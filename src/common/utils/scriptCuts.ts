/**
 * File: scriptCuts.ts
 * Path: src/common/utils/scriptCuts.ts
 * Description: Script cuts (plans/script-cut-plan.md §3 step 4). A clip whose import row carries a
 *   script keeps only the script's words, in the script's order, cut at word gaps. Each section's
 *   script is aligned against Whisper's timed words in that section's span of the joined clip:
 *   semi-global (the whole script is placed, the audio's ends are free), one cost per skipped
 *   stretch of audio (affine gap) so whole runs win over scattered common words, and ties go to
 *   the later take ("keep the last one", as repeatCuts.ts does). Matching forgives case,
 *   punctuation, number words, contractions and a letter or two of misspelling on long words.
 *   A section under 90% matched is never guessed: it keeps its whole span with normal pause cuts
 *   and is reported in `sectionsSkipped`. Pure: no I/O, used by main and renderer.
 */
import { padFor, PAUSE_THRESHOLDS, MIN_PIECE_SECONDS, pauseCutRanges, type PauseSetting, type TimeRange } from "./pauseCuts";

export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

export interface ScriptSection {
  /** The section's span on the joined clip's own timeline (seconds from the clip file's start). */
  spanStart: number;
  spanEnd: number;
  /** The words that should be spoken, as written in the import. Empty: no script, keep the section as marked. */
  script: string;
}

export interface ScriptCutResult {
  /** What to keep, in time order, on the joined clip's timeline. */
  keptRanges: TimeRange[];
  /** The kept words for captions: the script's spelling with Whisper's timing (a skipped section gives Whisper's words). */
  words: TimedWord[];
  /** Script words Whisper never heard, at the spot they should have been: a "Check" marker each. */
  unmatched: { text: string; at: number }[];
  /** Sections not script-cut (under 90% matched, or no audio words at all). */
  sectionsSkipped: { index: number; matched: number }[];
}

/** A section needs this share of its script words heard before it is cut to the script. */
export const MATCH_GATE = 0.9;
/** Kept before the first script word and after the last. */
export const LEAD_SECONDS = 0.15;
export const TAIL_SECONDS = 0.3;

// ---------------------------------------------------------------------------
// Tokens: words as compared, each pointing back at the word it came from
// ---------------------------------------------------------------------------

const CONTRACTIONS: Record<string, string[]> = {
  "can't": ["can", "not"],
  "won't": ["will", "not"],
  "shan't": ["shall", "not"],
  "ain't": ["is", "not"],
  "let's": ["let", "us"],
  "i'm": ["i", "am"],
};
const SUFFIXES: [string, string][] = [
  ["n't", "not"],
  ["'re", "are"],
  ["'ll", "will"],
  ["'ve", "have"],
  ["'d", "would"],
  ["'s", "is"],
  ["'m", "am"],
];

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function numberWords(n: number): string[] {
  if (n < 20) return [ONES[n]];
  if (n < 100) return n % 10 === 0 ? [TENS[Math.floor(n / 10)]] : [TENS[Math.floor(n / 10)], ONES[n % 10]];
  if (n < 1000) return [ONES[Math.floor(n / 100)], "hundred", ...(n % 100 ? numberWords(n % 100) : [])];
  if (n < 10000 && n % 1000 === 0) return [ONES[n / 1000], "thousand"];
  return [String(n)];
}

/** One written word as the tokens it is compared by: "Don't" -> do, not; "10" -> ten; "Zuhd," -> zuhd. */
export function tokensOf(word: string): string[] {
  const w = word.toLowerCase().replace(/[‘’`]/g, "'").replace(/[^a-z0-9']/g, "").replace(/^'+|'+$/g, "");
  if (!w) return [];
  if (/^\d+$/.test(w)) return numberWords(Number(w));
  if (CONTRACTIONS[w]) return CONTRACTIONS[w];
  for (const [suffix, full] of SUFFIXES) {
    if (w.endsWith(suffix) && w.length > suffix.length) {
      const stem = w.slice(0, -suffix.length);
      return [stem === "wo" ? "will" : stem === "ca" ? "can" : stem, full];
    }
  }
  return [w.replace(/'/g, "")];
}

interface Token {
  text: string;
  word: number;
}

function tokenize(words: readonly string[]): Token[] {
  return words.flatMap((w, i) => tokensOf(w).map((text) => ({ text, word: i })));
}

function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > limit) return limit + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** 0 for the same word, a small cost for a near miss ("zood" for "zuhd"), Infinity otherwise. */
function matchCost(script: string, heard: string): number {
  if (script === heard) return 0;
  // Names Whisper spells by ear ("zood" for "Zuhd"): the same consonants in the same order.
  const skeleton = (w: string) => w.replace(/[aeiouhwy]/g, "");
  if (script.length >= 4 && skeleton(script).length >= 2 && skeleton(script) === skeleton(heard)) return 0.6;
  const len = Math.min(script.length, heard.length);
  const slack = len >= 8 ? 2 : len >= 4 ? 1 : 0;
  if (slack === 0) return Infinity;
  const d = editDistance(script, heard, slack);
  return d <= slack ? 0.4 * d : Infinity;
}

// ---------------------------------------------------------------------------
// Alignment: Gotoh (affine gap), semi-global on the audio side
// ---------------------------------------------------------------------------

const GAP_OPEN = 1.5; // starting to skip audio words inside the script
const GAP_EXTEND = 0.05; // each further skipped audio word in the same stretch
const UNHEARD = 2.5; // a script word with no audio word
const TRAIL = 1e-4; // per audio word left after the script ends: ties go to the later take
const LATER = 1e-6; // per audio index of a match: ties go to the later occurrence

/** Index pairs [scriptToken, audioToken] of the best alignment, in order. */
function align(script: readonly Token[], heard: readonly Token[]): [number, number][] {
  const n = script.length;
  const m = heard.length;
  const W = m + 1;
  const M = new Float64Array((n + 1) * W).fill(Infinity);
  const X = new Float64Array((n + 1) * W).fill(Infinity);
  const Y = new Float64Array((n + 1) * W).fill(Infinity);
  const best = (i: number, j: number) => (i === 0 ? 0 : Math.min(M[i * W + j], X[i * W + j], Y[i * W + j]));
  for (let i = 1; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const k = i * W + j;
      if (j > 0) {
        const c = matchCost(script[i - 1].text, heard[j - 1].text);
        if (c !== Infinity) M[k] = best(i - 1, j - 1) + c - LATER * j;
        X[k] = Math.min(M[k - 1] + GAP_OPEN, X[k - 1] + GAP_EXTEND, Y[k - 1] + GAP_OPEN);
      }
      Y[k] = best(i - 1, j) + UNHEARD;
    }
  }
  let endJ = 0;
  let endCost = Infinity;
  for (let j = 0; j <= m; j++) {
    const c = best(n, j) + TRAIL * (m - j);
    if (c <= endCost) {
      endCost = c;
      endJ = j;
    }
  }
  // Trace back, re-deriving each step from the stored costs.
  const pairs: [number, number][] = [];
  let i = n;
  let j = endJ;
  let state: "M" | "X" | "Y" = M[i * W + j] === best(i, j) ? "M" : X[i * W + j] === best(i, j) ? "X" : "Y";
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  while (i > 0) {
    const k = i * W + j;
    if (state === "M") {
      pairs.push([i - 1, j - 1]);
      const prev = best(i - 1, j - 1);
      i--;
      j--;
      if (i === 0) break;
      const pk = i * W + j;
      state = eq(M[pk], prev) ? "M" : eq(X[pk], prev) ? "X" : "Y";
    } else if (state === "X") {
      const v = X[k];
      j--;
      const pk = i * W + j;
      state = eq(M[pk] + GAP_OPEN, v) ? "M" : eq(X[pk] + GAP_EXTEND, v) ? "X" : "Y";
    } else {
      const prev = best(i - 1, j);
      i--;
      if (i === 0) break;
      const pk = i * W + j;
      state = eq(M[pk], prev) ? "M" : eq(X[pk], prev) ? "X" : "Y";
    }
  }
  return pairs.reverse();
}

// ---------------------------------------------------------------------------
// Sections -> kept ranges
// ---------------------------------------------------------------------------

function mergeRanges(ranges: TimeRange[]): TimeRange[] {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const out: TimeRange[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else out.push({ ...r });
  }
  return out;
}

export function scriptCuts(sections: readonly ScriptSection[], whisperWords: readonly TimedWord[], pauseSetting: PauseSetting = "off", minPieceSeconds: number = MIN_PIECE_SECONDS): ScriptCutResult {
  const kept: TimeRange[] = [];
  const words: TimedWord[] = [];
  const unmatched: { text: string; at: number }[] = [];
  const sectionsSkipped: { index: number; matched: number }[] = [];
  const sorted = [...whisperWords].sort((a, b) => a.start - b.start);

  sections.forEach((section, index) => {
    const span = { start: section.spanStart, end: section.spanEnd };
    const heardWords = sorted.filter((w) => w.start >= span.start && w.start < span.end);
    const scriptWords = section.script.split(/\s+/).filter((w) => tokensOf(w).length > 0);
    // A section with no script (a mixed clip) is kept as marked, with normal pause cuts; it is not a miss.
    if (!section.script.trim()) {
      kept.push(...pauseCutRanges(heardWords, pauseSetting, span, minPieceSeconds));
      words.push(...heardWords.map((w) => ({ ...w })));
      return;
    }
    const skip = (matched: number) => {
      sectionsSkipped.push({ index, matched });
      kept.push(...pauseCutRanges(heardWords, pauseSetting, span, minPieceSeconds));
      words.push(...heardWords.map((w) => ({ ...w })));
    };
    if (scriptWords.length === 0) return skip(0);
    if (heardWords.length === 0) return skip(0);

    const sTok = tokenize(scriptWords);
    const hTok = tokenize(heardWords.map((w) => w.text));
    const pairs = align(sTok, hTok);

    // A script word is heard when at least half its tokens matched; its time is the audio words it matched.
    const hits = new Map<number, Set<number>>();
    for (const [si, hi] of pairs) {
      const sw = sTok[si].word;
      if (!hits.has(sw)) hits.set(sw, new Set());
      hits.get(sw)!.add(hTok[hi].word);
    }
    const tokCount = (sw: number) => sTok.filter((t) => t.word === sw).length;
    const matchedTok = (sw: number) => pairs.filter(([si]) => sTok[si].word === sw).length;
    const heardIdx: (number[] | null)[] = scriptWords.map((_, sw) => (hits.has(sw) && matchedTok(sw) * 2 >= tokCount(sw) ? [...hits.get(sw)!].sort((a, b) => a - b) : null));
    const matched = heardIdx.filter(Boolean).length / scriptWords.length;
    if (matched < MATCH_GATE) return skip(matched);

    const threshold = pauseSetting === "off" ? Infinity : PAUSE_THRESHOLDS[pauseSetting];
    const timed: { text: string; start: number; end: number; first: number; last: number }[] = [];
    scriptWords.forEach((text, sw) => {
      const idx = heardIdx[sw];
      if (!idx) return;
      timed.push({ text, start: heardWords[idx[0]].start, end: heardWords[idx[idx.length - 1]].end, first: idx[0], last: idx[idx.length - 1] });
    });
    // Unheard script words: a marker where they should have been (after the previous heard word).
    scriptWords.forEach((text, sw) => {
      if (heardIdx[sw]) return;
      const before = [...heardIdx.slice(0, sw)].reverse().find(Boolean);
      const after = heardIdx.slice(sw + 1).find(Boolean);
      const at = before ? heardWords[before[before.length - 1]].end : after ? heardWords[after[0]].start : span.start;
      unmatched.push({ text, at });
    });

    // Runs of heard script words with no other audio word between them and no long pause.
    const runs: { start: number; end: number; first: number; last: number }[] = [];
    timed.forEach((t, k) => {
      const prev = timed[k - 1];
      const joined = prev && t.first <= prev.last + 1 && t.start - prev.end < threshold;
      if (joined) Object.assign(runs[runs.length - 1], { end: t.end, last: t.last });
      else runs.push({ start: t.start, end: t.end, first: t.first, last: t.last });
    });
    runs.forEach((r, k) => {
      // A pad never reaches into a neighbouring word that is being cut.
      const before = heardWords[r.first - 1];
      const after = heardWords[r.last + 1];
      const start = Math.max(span.start, before ? before.end : -Infinity, r.start - (k === 0 ? LEAD_SECONDS : padFor(pauseSetting)));
      const end = Math.min(span.end, after ? after.start : Infinity, r.end + (k === runs.length - 1 ? TAIL_SECONDS : padFor(pauseSetting)));
      if (end > start) kept.push({ start, end });
    });
    words.push(...timed.map(({ text, start, end }) => ({ text, start, end })));
  });

  return { keptRanges: mergeRanges(kept), words: words.sort((a, b) => a.start - b.start), unmatched, sectionsSkipped };
}
