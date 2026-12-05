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
export function pauseCutRanges(words: readonly { start: number; end: number }[], setting: PauseSetting, range: TimeRange): TimeRange[] {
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
  return out;
}
