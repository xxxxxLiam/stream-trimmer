/**
 * File: pauseCuts.ts
 * Path: src/renderer/src/shared/utils/pauseCuts.ts
 * Description: Auto-edit phase 1 (plans/free-editor-plan.md, briefs/engine-auto-edit-phase1.md),
 *   item 1: cuts the silences between words. A gap between two words longer than the campaign's
 *   threshold (Off: no cuts; Natural: 0.35s, the same pause captions already break on; Tight:
 *   0.2s) is cut, keeping 0.1s of padding on each side so breaths still sound natural. A cut never
 *   lands inside a word — it only ever falls in the gap between two of them. Pure: no storage, no
 *   React, no ffmpeg. Output is the same TimeRange[] shape transcriptWords.ts already stitches
 *   back to back for a joined clip, so the existing caption/FCPXML pipeline needs no new plumbing
 *   to render cut, re-timed captions — only to be given these ranges instead of the clip's raw ones.
 *   Item 2 (`applyPauseCuts`) is that: it turns a clip's own section ranges into the finer ranges
 *   with the pauses cut out, ready to pass straight into `captionWordsInRanges` so caption times
 *   come out already remapped through the cuts, with no change to that function at all.
 */
import type { TranscriptLine } from "./clip";
import type { TimeRange } from "./transcriptWords";

export type PauseSetting = "off" | "natural" | "tight";
export const PAUSE_SETTINGS: readonly PauseSetting[] = ["off", "natural", "tight"];

const PAUSE_THRESHOLDS: Record<Exclude<PauseSetting, "off">, number> = {
  natural: 0.35,
  tight: 0.2,
};

/** Kept on each side of a cut so a breath isn't cut off mid-sound. */
const PAD_SECONDS = 0.1;

/**
 * The ranges of `range` to keep once pauses are cut, in time order, joined back to back by
 * `transcriptWords.ts`'s existing ranges-stitching exactly like a multi-section clip. "off" (or no
 * words) keeps the whole range untouched. A gap only becomes a cut when it is at least the
 * threshold AND still leaves something after both 0.1s pads are taken out of it — otherwise the
 * gap is left alone rather than make a zero-length or negative cut.
 */
export function pauseCutRanges(
  words: readonly { start: number; end: number }[],
  setting: PauseSetting,
  range: TimeRange,
): TimeRange[] {
  if (setting === "off" || words.length === 0) return [range];
  const threshold = PAUSE_THRESHOLDS[setting];
  const sorted = [...words].sort((a, b) => a.start - b.start);

  const out: TimeRange[] = [];
  let segmentStart = range.start;
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = sorted[i + 1].start - sorted[i].end;
    if (gap < threshold) continue;
    const cutStart = sorted[i].end + PAD_SECONDS;
    const cutEnd = sorted[i + 1].start - PAD_SECONDS;
    if (cutEnd <= cutStart) continue;
    if (cutStart <= segmentStart) continue;
    out.push({ start: segmentStart, end: cutStart });
    segmentStart = cutEnd;
  }
  if (range.end > segmentStart) out.push({ start: segmentStart, end: range.end });
  return out;
}

/**
 * A clip's own section ranges, with the pauses inside each one cut out. Ranges are taken in the
 * given order (not merged or reordered — same rule as `captionWordsInRanges`, which a caller is
 * meant to feed this straight into): each section is split on its own, using only the words whose
 * midpoint falls inside it, so a word can never be claimed by two sections at once.
 */
export function applyPauseCuts(
  lines: readonly TranscriptLine[],
  ranges: readonly TimeRange[],
  setting: PauseSetting,
): TimeRange[] {
  if (setting === "off") return [...ranges];
  const out: TimeRange[] = [];
  for (const r of ranges) {
    const words: { start: number; end: number }[] = [];
    for (const l of lines) {
      for (const w of l.words ?? []) {
        const mid = (w.start + w.end) / 2;
        if (mid >= r.start && mid < r.end) words.push(w);
      }
    }
    out.push(...pauseCutRanges(words, setting, r));
  }
  return out;
}
