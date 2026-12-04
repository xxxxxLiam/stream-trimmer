/**
 * File: autoEditPayload.ts
 * Path: src/renderer/src/shared/utils/autoEditPayload.ts
 * Description: What the renderer sends with a download so the engine can bake the finished video
 *   (Engine's `autoEdit { keptRanges, captionsAss, vertical }`): the pauses to cut, as ranges on
 *   the joined clip's own 0-based timeline, the captions already re-timed through those cuts as
 *   an ASS document in Clipr's own Glow Caption look, and whether to crop to vertical (the actual
 *   face detection/crop render runs engine-side on the finished file — item 6 — this only carries
 *   the on/off). Pure. Zooms are not baked yet (the engine's render does not take them), so they
 *   add nothing here. Nothing to do = no payload.
 */
import type { TranscriptLine } from "./clip";
import { buildCaptionAss } from "../../../../common/utils/burnCaptionAss";
import { GLOW_CAPTION_STYLE, type BurnCaptionStyle } from "../../../../common/utils/burnCaptionStyle";
import { clampChars, clampWords } from "./captionStyles";
import { splitCaptions } from "../../../../common/utils/captionSplit";
import { applyPauseCuts, type PauseSetting } from "./pauseCuts";
import { captionWordsInRanges, type TimeRange } from "./transcriptWords";

export type AutoEditPayload = {
  keptRanges?: TimeRange[];
  captionsAss?: string;
  vertical?: boolean;
  /** Word-timing brief step 5 — see schemas.ts's matching fields. */
  pauseSetting?: PauseSetting;
  captionsOn?: boolean;
  captionChars?: number;
  captionWords?: number;
  /** The transcript's own timed words, when it had reliable timing — see schemas.ts. */
  transcriptWords?: { text: string; start: number; end: number }[];
  /** Only sent when captionsAss couldn't be built here and the campaign's look isn't Glow Caption. */
  burnCaptionStyle?: BurnCaptionStyle;
};

/** The finished video's frame, which the ASS lays out against (libass scales it to the real size). */
const CANVAS = { width: 1920, height: 1080 };
/**
 * Item 6: when vertical is on, the engine crops to this BEFORE burning captions in (so a caption
 * never ends up outside a crop centered on an off-center face) — so the caption ASS has to be
 * built against this canvas instead, not the source's own 16:9. Glow Caption's own numbers
 * (burnCaptionStyle.ts) were already sized for exactly this: "the project's own 1080x1920
 * timeline, not part of the style."
 */
const VERTICAL_CANVAS = { width: 1080, height: 1920 };

/** Cut source ranges (in order, each inside one section) as ranges on the joined sections' own timeline. */
export function toJoinedTimeline(sections: readonly TimeRange[], cuts: readonly TimeRange[]): TimeRange[] {
  const out: TimeRange[] = [];
  for (const c of cuts) {
    let offset = 0;
    for (const s of sections) {
      if (c.start >= s.start - 1e-6 && c.end <= s.end + 1e-6) {
        out.push({ start: offset + (c.start - s.start), end: offset + (c.end - s.start) });
        break;
      }
      offset += Math.max(0, s.end - s.start);
    }
  }
  return out;
}

export function buildAutoEditPayload(opts: {
  transcript: readonly TranscriptLine[] | undefined;
  /** The ranges the file is cut from, in order (the padded sections the download uses). */
  sections: readonly TimeRange[];
  pauseSetting: PauseSetting | undefined;
  captionsOn: boolean | undefined;
  captionChars?: number;
  captionWords?: number;
  /** Item 6: crop to vertical. Unlike cuts/captions, this needs no word timing — it runs on the finished file. */
  verticalOn?: boolean;
  /** The campaign's chosen look (captionStyles.ts's burnStyleFor); Glow Caption when not given. */
  burnStyle?: BurnCaptionStyle;
}): AutoEditPayload | undefined {
  const lines = opts.transcript ?? [];
  // Cuts and captions both need the words' own times; a transcript without them can do neither.
  // Vertical doesn't, so it's not gated on this.
  const timed = lines.some((l) => l.words && l.words.length > 0);
  const setting = opts.pauseSetting ?? "off";
  const cuts = timed ? applyPauseCuts(lines, opts.sections, setting) : [];
  const cutting = timed && setting !== "off" && cuts.length > opts.sections.length;
  const out: AutoEditPayload = {};
  if (cutting) out.keptRanges = toJoinedTimeline(opts.sections, cuts);
  if (timed && opts.captionsOn) {
    const words = captionWordsInRanges(lines, cutting ? cuts : opts.sections);
    const captions = splitCaptions(words, { maxChars: clampChars(opts.captionChars), maxWords: clampWords(opts.captionWords) });
    if (captions.length > 0) out.captionsAss = buildCaptionAss(captions, opts.burnStyle ?? GLOW_CAPTION_STYLE, opts.verticalOn ? VERTICAL_CANVAS : CANVAS);
  }
  if (opts.verticalOn) out.vertical = true;
  // Sent even when this function couldn't compute real cuts/captions itself (no reliable word
  // timing), so the engine knows to time the downloaded clip's own audio and compute them there
  // instead, rather than silently doing nothing (the gap PR #365 flagged).
  if (setting !== "off") out.pauseSetting = setting;
  if (opts.captionsOn) {
    out.captionsOn = true;
    out.captionChars = opts.captionChars;
    out.captionWords = opts.captionWords;
    // Only needed when captionsAss couldn't be built above, so the engine knows which look to
    // burn once IT times the clip's own audio (computeAutoEditFromAudio.ts) — left out when
    // it's Glow Caption, the engine's own default, to keep the payload at today's size.
    if (!out.captionsAss && opts.burnStyle && opts.burnStyle.id !== GLOW_CAPTION_STYLE.id) out.burnCaptionStyle = opts.burnStyle;
  }
  // Liam's card: every auto-edited clip gets Clipr's own Whisper timing when pause cuts are on,
  // not only ones lacking reliable caption timing — so the engine can also run repeat/false-start/
  // filler cuts on a clip whose captions are already perfectly well timed. Send the transcript's
  // own words (full joined timeline, unaffected by any cut this function already computed — the
  // engine re-derives cuts from these against its own Whisper run) so the engine can align its
  // transcription against them and keep the caption's own spelling.
  if (timed && setting !== "off") out.transcriptWords = captionWordsInRanges(lines, opts.sections);
  return out.keptRanges || out.captionsAss || out.vertical || out.pauseSetting || out.captionsOn ? out : undefined;
}
