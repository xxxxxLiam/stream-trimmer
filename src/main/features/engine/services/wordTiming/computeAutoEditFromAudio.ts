/**
 * File: computeAutoEditFromAudio.ts
 * Path: src/main/features/engine/services/wordTiming/computeAutoEditFromAudio.ts
 * Description: Word-timing brief (briefs/engine-word-timing.md), step 5 fallback half: when a
 *   clip's transcript had no reliable word timing (PR #365's gap — hand-made captions, or no
 *   captions at all), the renderer can't compute pause cuts or captions before download
 *   (`autoEditPayload.ts`), so it sends the raw settings instead (schemas.ts's
 *   `pauseSetting`/`captionsOn`/`captionChars`/`captionWords`). This times the DOWNLOADED clip's
 *   own joined audio with whisper-cli (step 2's `runWhisperOnVideo`) and computes the same
 *   pause-gap cuts (`pauseCutRanges`, moved to src/common), repeat/false-start/filler cuts
 *   (`repeatCutRanges`, #369) and caption ASS (`splitCaptions`/`buildCaptionAss`) the renderer
 *   would have, so the gap closes without a second cut/caption implementation.
 *
 *   Deliberately scoped to the case the renderer COULDN'T already handle: a clip whose transcript
 *   already gave reliable word timing keeps using that path unchanged (PR #364/#365's existing,
 *   tested behavior) — migrating those onto whisper-first too (so repeat-cuts can run on them as
 *   well, per the brief's "every auto-edited clip" decision) is a larger, separate change; see the
 *   PR description for why it isn't done here.
 */
import { MIN_PIECE_SECONDS, pauseCutRanges, type PauseSetting } from "../../../../../common/utils/pauseCuts";
import { repeatCutRanges } from "../../../../../common/utils/repeatCuts";
import { splitCaptions } from "../../../../../common/utils/captionSplit";
import { buildCaptionAss } from "../../../../../common/utils/burnCaptionAss";
import { GLOW_CAPTION_STYLE, type BurnCaptionStyle } from "../../../../../common/utils/burnCaptionStyle";
import { clampChars, clampWords } from "../../../../../common/utils/captionLimits";
import { alignCaptionToWhisper } from "../../../../../common/utils/captionWhisperAlign";
import { runWhisperOnVideo } from "./whisperRunner";
import type { TimedWord } from "./whisperJson";

export interface AutoEditAudioSettings {
  pauseSetting?: PauseSetting;
  captionsOn?: boolean;
  captionChars?: number;
  captionWords?: number;
  /** Whether this clip also gets a vertical crop — captions must be built against ITS canvas (1080x1920), not the original 1920x1080, same reasoning as autoEditPayload.ts's VERTICAL_CANVAS: a caption built for the wrong canvas can land outside the cropped frame. */
  vertical?: boolean;
  /**
   * The transcript's own timed words, when it already had reliable timing (schemas.ts's matching
   * field). When present, this run's Whisper words are aligned against them
   * (captionWhisperAlign.ts) so the caption keeps the transcript's own spelling while Whisper's
   * timing and its repeat/false-start/filler detection still run — the "every auto-edited clip"
   * card, not only ones lacking reliable timing. Absent: Whisper's own words are used as-is.
   */
  transcriptWords?: TimedWord[];
  /** The campaign's chosen look; Glow Caption when not given. */
  burnCaptionStyle?: BurnCaptionStyle;
}

export interface AutoEditFromAudioResult {
  keptRanges?: { start: number; end: number }[];
  captionsAss?: string;
  /** Saved with the clip (step 7) so "Send to an editor" can place these as editable pieces later. */
  words: TimedWord[];
}

/** Subtracts `cuts` (already time-ordered, possibly overlapping) from `kept` ranges, same semantics as nested pause+repeat cuts. */
function subtractRanges(kept: readonly { start: number; end: number }[], cuts: readonly { start: number; end: number }[]): { start: number; end: number }[] {
  if (cuts.length === 0) return [...kept];
  const sortedCuts = [...cuts].sort((a, b) => a.start - b.start);
  const out: { start: number; end: number }[] = [];
  for (const k of kept) {
    let cursor = k.start;
    for (const c of sortedCuts) {
      const cs = Math.max(c.start, k.start);
      const ce = Math.min(c.end, k.end);
      if (ce <= cs) continue;
      if (cs > cursor) out.push({ start: cursor, end: cs });
      cursor = Math.max(cursor, ce);
    }
    if (k.end > cursor) out.push({ start: cursor, end: k.end });
  }
  return out;
}

/**
 * Times `videoPath`'s own audio with whisper-cli and computes the auto-edit the renderer couldn't.
 * Returns `undefined` (never throws) when whisper-cli/its model isn't bundled or the run fails,
 * or no speech was found — callers fall back to no cuts/no captions, same as today's gap, with
 * PR #365's existing UI warning already explaining why captions/cuts are missing.
 */
export async function computeAutoEditFromAudio(
  videoPath: string,
  workDir: string,
  totalSec: number,
  settings: AutoEditAudioSettings,
  // Injectable for tests: the pure merge/caption-canvas logic below needs deterministic words,
  // not a real (or the sandbox's garbage "for-tests") whisper-cli run.
  runWhisper: (video: string, dir: string) => Promise<TimedWord[]> = runWhisperOnVideo,
): Promise<AutoEditFromAudioResult | undefined> {
  const pauseSetting = settings.pauseSetting ?? "off";
  if (pauseSetting === "off" && !settings.captionsOn) return undefined;

  let words: TimedWord[];
  try {
    words = await runWhisper(videoPath, workDir);
  } catch {
    // whisper-cli/model missing or the run failed — never silent (caller logs/surfaces this),
    // but this function's own contract is "no crash, fall back to nothing computed".
    return undefined;
  }
  if (words.length === 0) return undefined;
  if (settings.transcriptWords?.length) words = alignCaptionToWhisper(settings.transcriptWords, words);

  const fullRange = { start: 0, end: totalSec };
  const pauseCuts = pauseCutRanges(words, pauseSetting, fullRange, MIN_PIECE_SECONDS);
  // Repeat/false-start/filler cuts run whenever pause cuts are on (Natural or Tight), no separate
  // setting, per the brief's decided-by-Liam card — applied on top of the pause-kept ranges, not
  // the whole clip, so a repeat cut never re-adds back a pause that was already removed.
  const keptAfterPauses = pauseSetting === "off" ? [fullRange] : pauseCuts;
  const repeatCuts = pauseSetting === "off" ? [] : repeatCutRanges(words, fullRange);
  const keptRanges = pauseSetting === "off" ? undefined : subtractRanges(keptAfterPauses, repeatCuts);

  let captionsAss: string | undefined;
  if (settings.captionsOn) {
    const captionWords = keptRanges ? wordsInKeptRanges(words, keptRanges) : words;
    const captions = splitCaptions(captionWords, { maxChars: clampChars(settings.captionChars), maxWords: clampWords(settings.captionWords) });
    const canvas = settings.vertical ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
    if (captions.length > 0) captionsAss = buildCaptionAss(captions, settings.burnCaptionStyle ?? GLOW_CAPTION_STYLE, canvas);
  }

  return { keptRanges, captionsAss, words };
}

/** Re-times `words` onto the joined timeline `ranges` leaves once cut, same remapping `transcriptWords.ts`'s `captionWordsInRanges` does for the renderer path. */
function wordsInKeptRanges(words: readonly TimedWord[], ranges: readonly { start: number; end: number }[]): TimedWord[] {
  const out: TimedWord[] = [];
  let offset = 0;
  for (const r of ranges) {
    for (const w of words) {
      const mid = (w.start + w.end) / 2;
      if (mid >= r.start && mid < r.end) out.push({ text: w.text, start: offset + (w.start - r.start), end: offset + (w.end - r.start) });
    }
    offset += Math.max(0, r.end - r.start);
  }
  return out;
}
