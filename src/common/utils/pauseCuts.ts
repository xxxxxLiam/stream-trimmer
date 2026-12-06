/**
 * File: pauseCuts.ts
 * Path: src/common/utils/pauseCuts.ts
 * Description: Auto-edit phase 1 (plans/free-editor-plan.md, briefs/engine-auto-edit-phase1.md),
 *   item 1: cuts the silences between words. A gap between two words longer than the campaign's
 *   threshold (Off: no cuts; Natural: 0.35s, the same pause captions already break on; Tight:
 *   0.2s) is cut, keeping 0.1s of padding on each side so breaths still sound natural. A cut never
 *   lands inside a word — it only ever falls in the gap between two of them. Pure: no storage, no
 *   React, no ffmpeg.
 *
 *   Moved here from the renderer (word-timing brief, step 5) since the engine now also calls this
 *   directly, on whisper-cli's own timed words, when a clip has no reliable word timing from
 *   YouTube's captions (`autoEditPayload.ts`'s renderer-side `applyPauseCuts` still wraps this for
 *   the `TranscriptLine[]` case, which stays renderer-only).
 */
export type TimeRange = { start: number; end: number };
export type PauseSetting = "off" | "natural" | "tight";
export const PAUSE_SETTINGS: readonly PauseSetting[] = ["off", "natural", "tight"];

/** Exported so the engine's ffmpeg-silencedetect fallback (step 8) can ask for the same gap length as a real cut. */
export const PAUSE_THRESHOLDS: Record<Exclude<PauseSetting, "off">, number> = {
  natural: 0.35,
  // Liam's finished Zuhd Ship edit (5 Dec) has no silence over about 0.1 s anywhere in 28 s: Tight cuts a pause of
  // 0.15 s or more and keeps 0.05 s each side, so what is left is about a tenth of a second.
  tight: 0.15,
};

/** Kept on each side of a cut, by setting, so a breath isn't cut off mid-sound. */
export const PAUSE_PADS: Record<Exclude<PauseSetting, "off">, number> = {
  natural: 0.1,
  tight: 0.05,
};

/** The pad for `setting` ("off" never cuts a pause; its pad is the default one, used for other cuts). */
export function padFor(setting: PauseSetting): number {
  return setting === "off" ? PAD_SECONDS : PAUSE_PADS[setting];
}

/** Kept on each side of a cut so a breath isn't cut off mid-sound. */
export const PAD_SECONDS = 0.1;

/**
 * The ranges of `range` to keep once pauses are cut, in time order, joined back to back exactly
 * like a multi-section clip. "off" (or no words) keeps the whole range untouched. A gap only
 * becomes a cut when it is at least the threshold AND still leaves something after both 0.1s pads
 * are taken out of it — otherwise the gap is left alone rather than make a zero-length or negative cut.
 */
export function pauseCutRanges(words: readonly { start: number; end: number }[], setting: PauseSetting, range: TimeRange, minPieceSeconds = 0): TimeRange[] {
  if (setting === "off" || words.length === 0) return [range];
  const threshold = PAUSE_THRESHOLDS[setting];
  const pad = padFor(setting);
  const sorted = [...words].sort((a, b) => a.start - b.start);

  const out: TimeRange[] = [];
  let segmentStart = range.start;
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = sorted[i + 1].start - sorted[i].end;
    if (gap < threshold) continue;
    const cutStart = sorted[i].end + pad;
    const cutEnd = sorted[i + 1].start - pad;
    if (cutEnd <= cutStart) continue;
    if (cutStart <= segmentStart) continue;
    out.push({ start: segmentStart, end: cutStart });
    segmentStart = cutEnd;
  }
  if (range.end > segmentStart) out.push({ start: segmentStart, end: range.end });
  return minPieceSeconds > 0 ? mergeShortPieces(out, minPieceSeconds) : out;
}

/**
 * No kept piece is shorter than this (Liam, 6 Dec: Tight chopped a 101 s clip into 85 pieces, 29 of them under half
 * a second; his own edit's pieces run 1 to 2 s). A piece below it is joined to a neighbour by putting back the
 * pause between them.
 */
export const MIN_PIECE_SECONDS = 1;

/**
 * Joins every piece shorter than `minSeconds` to the neighbour across the smaller pause, so the longest pauses are
 * the ones that stay cut. Shortest piece first, repeated until none is short. A lone piece is left as it is.
 */
export function mergeShortPieces(pieces: readonly TimeRange[], minSeconds: number): TimeRange[] {
  const out = pieces.map((p) => ({ ...p }));
  for (;;) {
    let shortest = -1;
    for (let i = 0; i < out.length; i++) {
      const len = out[i].end - out[i].start;
      if (len < minSeconds && (shortest < 0 || len < out[shortest].end - out[shortest].start)) shortest = i;
    }
    if (shortest < 0 || out.length < 2) return out;
    const before = shortest > 0 ? out[shortest].start - out[shortest - 1].end : Infinity;
    const after = shortest < out.length - 1 ? out[shortest + 1].start - out[shortest].end : Infinity;
    if (before <= after) {
      out[shortest - 1].end = out[shortest].end;
      out.splice(shortest, 1);
    } else {
      out[shortest + 1].start = out[shortest].start;
      out.splice(shortest, 1);
    }
  }
}
