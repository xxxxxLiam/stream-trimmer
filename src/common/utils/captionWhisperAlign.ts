/**
 * File: captionWhisperAlign.ts
 * Path: src/common/utils/captionWhisperAlign.ts
 * Description: Word-timing brief (briefs/engine-word-timing.md), step 3. When a video has
 *   caption text but no reliable per-word timing (hand-made captions, or YouTube auto-captions
 *   whose per-line timing only marks word STARTS — see vtt.ts), this lines the caption's own
 *   words up against Clipr's own Whisper-timed words (whisperJson.ts's TimedWord) by longest
 *   common subsequence on normalized tokens. The caption's spelling wins (names, punctuation);
 *   Whisper's timing wins. A word Whisper heard that the caption line dropped (a repeat, a false
 *   start, a filler) is kept in the output, flagged `extra`, so repeatCuts.ts can consider cutting
 *   it even though it never appears in the caption text itself. A caption word Whisper's run never
 *   matched (VAD missed a mumbled word, a misheard name) has no real timing source of its own; its
 *   time is interpolated evenly across the gap between its matched neighbours, the same way
 *   whisperJson.ts's own wordsFromSegmentText() fallback works. Pure: no I/O.
 */
export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

export interface AlignedWord extends TimedWord {
  /** True when this word came from Whisper's transcript but was never in the caption's own text — a repeat/false-start/filler candidate, not a real caption word. */
  extra?: boolean;
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9']/g, "");
}

/** Longest common subsequence of two token lists (by normalized equality), returned as index pairs in order. */
function lcsPairs(a: readonly string[], b: readonly string[]): Array<[number, number]> {
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs: Array<[number, number]> = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return pairs;
}

/** Evenly spaces `count` words across [start, end), the same interpolation whisperJson.ts's fallback uses. */
function interpolate(words: readonly { text: string }[], start: number, end: number): TimedWord[] {
  const span = Math.max(0, end - start);
  const step = words.length > 0 ? span / words.length : 0;
  return words.map((w, i) => ({ text: w.text, start: start + step * i, end: start + step * (i + 1) }));
}

/**
 * Aligns `captionWords` (caption text, no reliable timing) against `whisperWords` (Whisper's own
 * transcript, reliably timed). Returns one AlignedWord per caption word (Whisper's timing, caption's
 * spelling) plus any Whisper-only extra words interleaved in time order. With no caption words,
 * returns `whisperWords` as-is (nothing to align against).
 */
export function alignCaptionToWhisper(captionWords: readonly TimedWord[], whisperWordsIn: readonly TimedWord[]): AlignedWord[] {
  if (captionWords.length === 0) return whisperWordsIn.map((w) => ({ ...w }));
  if (whisperWordsIn.length === 0) return captionWords.map((w) => ({ ...w }));

  // Immediate repeats in Whisper's own transcript ("I I think") would otherwise let the LCS match
  // the caption's single "I" against whichever occurrence comes first, flagging the LAST (real,
  // kept) occurrence as the "extra" — backwards from repeatCuts.ts's own "keep the last
  // occurrence" convention. Collapse each short run of consecutive identical normalized words down
  // to its last occurrence before aligning, so the EARLIER duplicates are the ones pulled out as
  // extras, consistent with repeatCuts.ts.
  const preExtras: AlignedWord[] = [];
  const whisperWords: TimedWord[] = [];
  for (let i = 0; i < whisperWordsIn.length; i++) {
    const cur = whisperWordsIn[i];
    const next = whisperWordsIn[i + 1];
    if (next && normalize(cur.text) === normalize(next.text)) {
      preExtras.push({ ...cur, extra: true });
    } else {
      whisperWords.push(cur);
    }
  }

  const capNorm = captionWords.map((w) => normalize(w.text));
  const whiNorm = whisperWords.map((w) => normalize(w.text));
  const pairs = lcsPairs(capNorm, whiNorm);

  const out: AlignedWord[] = [];
  let capCursor = 0;
  let whiCursor = 0;
  let lastKnownTime = whisperWords[0]?.start ?? captionWords[0].start;

  const flushGap = (capEndExclusive: number, whiEndExclusive: number, boundaryTime: number) => {
    // The same number of words on both sides of a gap is a mishearing ("zood" for "Zuhd"), not an
    // extra plus a missing word: each caption word takes its Whisper word's time.
    const capGap = capEndExclusive - capCursor;
    if (capGap > 0 && capGap === whiEndExclusive - whiCursor) {
      for (let k = 0; k < capGap; k++) {
        const wh = whisperWords[whiCursor + k];
        out.push({ text: captionWords[capCursor + k].text, start: wh.start, end: wh.end });
      }
      lastKnownTime = whisperWords[whiEndExclusive - 1].end;
      capCursor = capEndExclusive;
      whiCursor = whiEndExclusive;
      return;
    }
    // Whisper-only words in the gap: real extras, kept with their own real timing.
    for (; whiCursor < whiEndExclusive; whiCursor++) {
      out.push({ ...whisperWords[whiCursor], extra: true });
    }
    // Caption-only words in the gap: no real timing source, interpolate across the gap.
    if (capCursor < capEndExclusive) {
      const gapWords = captionWords.slice(capCursor, capEndExclusive);
      const nextMatchTime = whiCursor < whisperWords.length ? whisperWords[whiCursor].start : boundaryTime;
      out.push(...interpolate(gapWords, lastKnownTime, Math.max(lastKnownTime, nextMatchTime)));
      capCursor = capEndExclusive;
    }
  };

  for (const [ci, wi] of pairs) {
    flushGap(ci, wi, whisperWords[wi].start);
    out.push({ text: captionWords[ci].text, start: whisperWords[wi].start, end: whisperWords[wi].end });
    lastKnownTime = whisperWords[wi].end;
    capCursor = ci + 1;
    whiCursor = wi + 1;
  }
  flushGap(captionWords.length, whisperWords.length, whisperWords[whisperWords.length - 1]?.end ?? lastKnownTime);

  out.push(...preExtras);
  out.sort((a, b) => a.start - b.start);
  return out;
}
