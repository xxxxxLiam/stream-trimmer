/**
 * File: fcpxml.ts
 * Path: src/renderer/src/shared/utils/fcpxml.ts
 * Description: Pure FCPXML generator for handing finished clips to an editor
 *   (BUILD-SPEC section 11c). Targets FCPXML 1.10, the version Apple's current
 *   "Document Type Definition" page documents (developer.apple.com/documentation/
 *   professional-video-applications/document-type-definition). Final Cut Pro
 *   rejects a document that does not match the DTD, so every element and
 *   attribute emitted here is one that DTD declares, in the order it declares.
 *
 *   Time values are rational seconds ("1001/30000s"), never decimal seconds, and
 *   are derived from the frame rate probed off the real file. The format block
 *   (frameDuration, width, height) is likewise taken from ffprobe, never assumed.
 *
 *   Nothing here touches the disk or a process: callers hand in the ffprobe
 *   output. No em dash is emitted (user style rule).
 */

import type { Look } from "../../../../common/utils/fcpLook";
import type { CaptionStyle } from "../../../../common/utils/captionLook";
import { splitCaptions, type Caption, type CaptionWord } from "../../../../common/utils/captionSplit";
import { colourFor, HOOK_BOX_COLOUR, HOOK_SECONDS, HOOK_TEXT_COLOUR, keyWordIndex, speakerAt, withCaptionRuns, type SpeakerSpan } from "../../../../common/utils/captionRuns";
import { MIN_PIECE_SECONDS, pauseCutRanges, type PauseSetting } from "./pauseCuts";
import { punchInZooms, type ZoomKeyframe } from "./autoZooms";

/**
 * One vertical-crop keyframe: the crop box's own center as a fraction (0-1) of the SOURCE
 * frame, already clamped so the box never runs off it. Defined again here rather than
 * imported from the main-process face detector (faceCropSmoothing.ts) that computes it — main,
 * preload and renderer never import each other (CLAUDE.md); the main process hands the
 * finished numbers across the IPC bridge, and this is their renderer-side shape.
 */
export interface CropKeyframe {
  t: number;
  x: number;
  y: number;
}

/**
 * The FCPXML version this generator writes. When a project carries the user's
 * own look, the version of the export that look came from is written instead,
 * because that is the version the user's Final Cut is known to accept.
 */
export const FCPXML_VERSION = "1.10";

// ---------------------------------------------------------------------------
// Settings (the per-campaign "After cutting" choice)
// ---------------------------------------------------------------------------

/**
 * "premiere" was removed: Adobe documents that Premiere Pro cannot import
 * .fcpxml directly (it needs a paid third-party converter), so a send button
 * could never work. A stored "premiere" falls back to "nothing".
 */
export type AfterCutting = "nothing" | "reveal" | "finalcut";

export const AFTER_CUTTING_VALUES: readonly AfterCutting[] = ["nothing", "reveal", "finalcut"];

/** "look": the size and rate of the campaign's saved look (Engine reads it; until then the project is vertical). */
export type TimelineKind = "vertical" | "source" | "custom" | "look";

export interface TimelineFormat {
  kind: TimelineKind;
  /** Used by "custom" (the vertical preset fixes 1080x1920). */
  width: number;
  height: number;
  /** An explicit rate such as "30" or "29.97", or "source" (match source only). */
  fps: string;
}

export const VERTICAL_SIZE = { width: 1080, height: 1920 } as const;

/** Rates offered in the UI; any parseable rate is accepted when stored. */
export const FRAME_RATE_CHOICES: readonly string[] = [
  "23.976",
  "24",
  "25",
  "29.97",
  "30",
  "50",
  "59.94",
  "60",
];

/** Vertical at the video's own frame rate: a 25 fps clip gets a 25 fps project, not a converted 30. */
export const DEFAULT_TIMELINE: TimelineFormat = {
  kind: "vertical",
  width: VERTICAL_SIZE.width,
  height: VERTICAL_SIZE.height,
  fps: "source",
};

export const DEFAULT_PROJECT_PATTERN = "{clipId} {label}";

export type EventNameSource = "campaign" | "source";

/**
 * How clips are laid out in the editor (Final Cut names are used here).
 * export: one event (the campaign's Event, "Export" if blank) with a folder per source video (the default).
 * video: one event per source video. day: one event per day with a folder per video. flat: one event, no folders.
 */
export type FcpLayout = "export" | "video" | "day" | "flat";
export const FCP_LAYOUTS: readonly FcpLayout[] = ["export", "video", "day", "flat"];
export const DEFAULT_FCP_LAYOUT: FcpLayout = "export";
/** Event name when the campaign's Event field is blank and the layout needs one. */
export const DEFAULT_EXPORT_EVENT = "Export";

export interface EditorHandoffSettings {
  afterCutting: AfterCutting;
  /** Set per cut from the Clip arrow menu (never stored): open this editor with the saved clip. */
  openIn?: "premiere" | "resolve" | "capcut";
  /** Where the FCPXML event name comes from. */
  eventName: EventNameSource;
  /** CapCut has no project import; this is just a folder it can browse. */
  capcutDropDir: string;
  /** Also launch CapCut after a cut (only meaningful when it is installed). */
  openCapCut: boolean;
  /**
   * Absolute path of the .fcpbundle the import must land in (or a file:// URL).
   * Blank means the document names no library and Final Cut picks its own.
   * Written as <import-options><option key="library location">, the only
   * mechanism Apple documents for import (the <library location> attribute is
   * export-only and ignored on import).
   */
  fcpLibrary: string;
  /** Event that holds the raw clip. Blank means use the campaign/source name. */
  mediaEvent: string;
  /** How clips are laid out in the editor. Default: one "Export" event with a folder per video. */
  layout?: FcpLayout;
  /** Event that holds the created projects. Blank means create no project. */
  projectEvent: string;
  /** Off by default: also create a project with the clip on its timeline. */
  createProject: boolean;
  /** Copy the user's own look (see look.ts) onto every project clip. */
  applyLook?: boolean;
  /** Text of a Final Cut XML export of one clip that already has the look on it. */
  lookXml?: string;
  /** Tokens: {clipId} {label} {campaign} {source}. */
  projectNamePattern: string;
  timelineFormat: TimelineFormat;
}

export const DEFAULT_EDITOR_SETTINGS: EditorHandoffSettings = {
  afterCutting: "nothing",
  eventName: "campaign",
  capcutDropDir: "",
  openCapCut: false,
  fcpLibrary: "",
  mediaEvent: "",
  layout: DEFAULT_FCP_LAYOUT,
  projectEvent: "",
  createProject: false,
  applyLook: false,
  lookXml: "",
  projectNamePattern: DEFAULT_PROJECT_PATTERN,
  timelineFormat: DEFAULT_TIMELINE,
};

function dimension(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 16 && n <= 16384 ? n : fallback;
}

/** Coerce a stored timeline format; a bad value falls back to vertical 1080x1920 at 30. */
export function normalizeTimeline(raw: unknown): TimelineFormat {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const kind: TimelineKind =
    r.kind === "source" || r.kind === "custom" || r.kind === "vertical" || r.kind === "look" ? r.kind : "vertical";
  const fpsText = typeof r.fps === "string" ? r.fps.trim() : typeof r.fps === "number" ? String(r.fps) : "";
  let fps = DEFAULT_TIMELINE.fps;
  // D3-2, D4-2: a stored rate (the old default 30, or one picked in the old Frame rate list) cannot be seen or changed on the
  // Timeline switch, which says the rate follows the video, so for every kind but a custom size it is dropped. Custom keeps its own.
  if (kind === "custom" && fpsText !== "source" && parseRational(fpsText)) fps = fpsText;
  return {
    kind,
    width: dimension(r.width, VERTICAL_SIZE.width),
    height: dimension(r.height, VERTICAL_SIZE.height),
    fps,
  };
}

/** Coerce anything stored (older versions, hand edits) into valid settings. */
export function normalizeEditorSettings(raw: unknown): EditorHandoffSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    afterCutting: AFTER_CUTTING_VALUES.includes(r.afterCutting as AfterCutting)
      ? (r.afterCutting as AfterCutting)
      : DEFAULT_EDITOR_SETTINGS.afterCutting,
    eventName: r.eventName === "source" ? "source" : "campaign",
    capcutDropDir: typeof r.capcutDropDir === "string" ? r.capcutDropDir : "",
    openCapCut: r.openCapCut === true,
    fcpLibrary: typeof r.fcpLibrary === "string" ? r.fcpLibrary.trim() : "",
    mediaEvent: typeof r.mediaEvent === "string" ? r.mediaEvent : "",
    layout: FCP_LAYOUTS.includes(r.layout as FcpLayout) ? (r.layout as FcpLayout) : DEFAULT_FCP_LAYOUT,
    projectEvent: typeof r.projectEvent === "string" ? r.projectEvent : "",
    createProject: r.createProject === true,
    applyLook: r.applyLook === true,
    lookXml: typeof r.lookXml === "string" ? r.lookXml : "",
    // A blank pattern is kept as typed (so the field can be edited); naming falls back to the default.
    projectNamePattern:
      typeof r.projectNamePattern === "string" ? r.projectNamePattern : DEFAULT_PROJECT_PATTERN,
    timelineFormat: normalizeTimeline(r.timelineFormat),
  };
}

/** The event name: campaign name or source title, with a plain fallback. */
export function resolveEventName(opts: {
  from: EventNameSource;
  campaignName?: string;
  sourceTitle?: string;
}): string {
  const pick = opts.from === "source" ? opts.sourceTitle : opts.campaignName;
  const other = opts.from === "source" ? opts.campaignName : opts.sourceTitle;
  const name = (pick ?? "").trim() || (other ?? "").trim();
  return name || "Clips";
}

/**
 * How a send is laid out in Final Cut, in ONE place: today every clip of a campaign goes into one
 * event (the Event typed in the campaign's settings, else the campaign name) and each source video
 * is a keyword collection inside it (its title, without the commas that split a keyword list). A
 * layout setting switches this function; the sending code only calls it.
 */
export function importLayout(
  settings: { mediaEvent?: string },
  ctx: { campaignName?: string; sourceTitle?: string },
): { eventName: string; keyword: string } {
  return {
    eventName: resolveEventName({ from: "campaign", campaignName: (settings.mediaEvent ?? "").trim() || ctx.campaignName }),
    keyword: (ctx.sourceTitle ?? "").replace(/[,\u0000-\u001F]/g, " ").replace(/\s+/g, " ").trim(),
  };
}

// ---------------------------------------------------------------------------
// Rational time
// ---------------------------------------------------------------------------

export interface Rational {
  num: number;
  den: number;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

function reduce(r: Rational): Rational {
  const g = gcd(r.num, r.den);
  return { num: r.num / g, den: r.den / g };
}

/** Parse "30000/1001", "25", "29.97". Returns null when not a positive rate. */
export function parseRational(text: unknown): Rational | null {
  if (typeof text === "number") {
    return Number.isFinite(text) && text > 0 ? decimalToRational(text) : null;
  }
  if (typeof text !== "string") return null;
  const t = text.trim();
  const m = /^(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (m) {
    const num = Number(m[1]);
    const den = Number(m[2]);
    return num > 0 && den > 0 ? reduce({ num, den }) : null;
  }
  const n = Number(t);
  return t !== "" && Number.isFinite(n) && n > 0 ? decimalToRational(n) : null;
}

function decimalToRational(n: number): Rational {
  if (Number.isInteger(n)) return { num: n, den: 1 };
  // Only reached for a plain decimal such as "29.97": scale to an integer ratio.
  const scale = 1000;
  return reduce({ num: Math.round(n * scale), den: scale });
}

/** Broadcast rates that ffprobe and ffmpeg report in rounded or odd forms. */
const NTSC_RATES: Rational[] = [
  { num: 24000, den: 1001 },
  { num: 30000, den: 1001 },
  { num: 48000, den: 1001 },
  { num: 60000, den: 1001 },
  { num: 120000, den: 1001 },
];

/**
 * Snap a rate to the exact NTSC rational when it is within rounding distance of
 * one (so "29.97" or "2997/100" becomes 30000/1001). Anything else is returned
 * as given.
 */
export function snapFrameRate(rate: Rational): Rational {
  const value = rate.num / rate.den;
  for (const ntsc of NTSC_RATES) {
    if (Math.abs(value - ntsc.num / ntsc.den) < 0.01) return ntsc;
  }
  return reduce(rate);
}

/** "1001/30000s" for a frame, "300300/30000s" for 300 frames at 29.97. */
export function formatTime(frames: number, fps: Rational): string {
  if (!Number.isInteger(frames) || frames < 0) {
    throw new RangeError(`frame count must be a whole number, got ${frames}`);
  }
  if (frames === 0) return "0s";
  return `${frames * fps.den}/${fps.num}s`;
}

/** Whole frames in `seconds`, rounded down so a clip never runs past its media. */
export function secondsToFrames(seconds: number, fps: Rational): number {
  // The small epsilon keeps 10.0s at 30000/1001 from losing a frame to float error.
  return Math.max(0, Math.floor((seconds * fps.num) / fps.den + 1e-6));
}

/**
 * A zoomed piece (see `punchInZooms`) as a `scale` param held at `zoom.scale` for the whole piece: one
 * keyframe at the piece's start and nothing after it, so there is no animation inside a piece, the
 * level changes only on the cut itself. Uses `param name="scale"` rather than a Motion-template `key`
 * id, since "scale" is one of `adjust-transform`'s own documented attributes (DTD: "if key does not
 * exist, name is used") — the DTD validates this, but it has not been checked against a real Final Cut
 * (macOS only).
 */
function scaleParamXml(zoom: ZoomKeyframe, _pieceEndSec: number, fps: Rational): string {
  return (
    `              <param name="scale">\n` +
    `                <keyframeAnimation>\n` +
    `                    <keyframe time="${formatTime(secondsToFrames(zoom.start, fps), fps)}" value="${zoom.scale} ${zoom.scale}"/>\n` +
    `                </keyframeAnimation>\n` +
    `              </param>`
  );
}

/** Two decimal places, trimmed — plenty of precision for a pixel offset, far shorter than a raw float. */
function round2(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

/** A face that moves less than this fraction of the source frame inside one piece is held still. */
export const CROP_HOLD_SPREAD = 0.04;

/**
 * Item 6's smoothed face-crop track (faceCropSmoothing.ts, run against the clip's own FULL
 * 0-based timeline, not yet cut) as a keyframed `position` param, clipped to one piece's own
 * [start, end) window and re-offset to the piece's local time — the same re-timing technique
 * captions already use through a cut. A piece with no sample inside its own window (shorter
 * than one sample interval) gets no crop pan rather than a single, possibly stale point.
 *
 * `adjust-conform type="fill"` (written alongside this) scales the source so it fills the
 * project's own frame in whichever dimension is otherwise short, by `fillScale`; `position` is
 * the offset in that same filled, project-pixel space, measured from frame center, written in
 * FCPXML's own unit: 1% of the frame's height (Liam's hand-set positions in his Never Dependent
 * edit are all multiples of 50 px / 19.2, e.g. 18.2292 = 350 px, 57.29 = 1100 px). Written in
 * raw pixels it was 19x too far, so the picture left the frame and the viewer showed black.
 *
 * Sign convention — UNVERIFIED against a real Final Cut (macOS only, mac-test-list.md): moving
 * the crop window right/down means the clip's own CONTENT has to shift left/up to keep the
 * window centered on it, and FCPXML's own Y axis points up while this crop's `y` fraction is
 * measured top-down like any image — so Y's two sign flips (content-vs-window, then axis
 * direction) cancel out while X keeps its one.
 */
function positionParamXml(
  keyframes: readonly CropKeyframe[],
  pieceStart: number,
  pieceEnd: number,
  sourceWidth: number,
  sourceHeight: number,
  fillScale: number,
  fps: Rational,
  /** The project frame's height in pixels: FCPXML's position unit is 1% of it. */
  frameHeight: number,
  timeBase = 0,
): string {
  const window = keyframes.filter((k) => k.t >= pieceStart && k.t < pieceEnd);
  if (window.length === 0) return "";
  // Liam's own edit (5 Dec) holds one position per piece and moves only when the speaker changes. A face that
  // only drifts a little inside a piece is written as ONE held position (the middle value, at the piece start),
  // not a keyframe every sample that makes the picture wander. A real move (a speaker switch) keeps its keyframes.
  const spread = (f: (k: CropKeyframe) => number) => Math.max(...window.map(f)) - Math.min(...window.map(f));
  const mid = (f: (k: CropKeyframe) => number) => [...window.map(f)].sort((a, b) => a - b)[Math.floor(window.length / 2)];
  const inRange =
    spread((k) => k.x) <= CROP_HOLD_SPREAD && spread((k) => k.y) <= CROP_HOLD_SPREAD
      ? [{ t: pieceStart, x: mid((k) => k.x), y: mid((k) => k.y) }]
      : window;
  const points = inRange
    .map((k): [number, string] => {
      const frame = secondsToFrames(k.t - pieceStart + timeBase, fps);
      // Pixels in the filled project space, then FCPXML's own unit: 1% of the frame's height (1080x1920: 19.2 px).
      const unit = frameHeight / 100;
      const px = ((0.5 - k.x) * sourceWidth * fillScale) / unit;
      const py = ((k.y - 0.5) * sourceHeight * fillScale) / unit;
      return [frame, `${round2(px)} ${round2(py)}`];
    })
    .filter((p, i, arr) => i === 0 || p[0] !== arr[i - 1][0]);
  const lines = points.map(([frame, value]) => `                    <keyframe time="${formatTime(frame, fps)}" value="${value}"/>`);
  return (
    `              <param name="position">\n` +
    `                <keyframeAnimation>\n${lines.join("\n")}\n                </keyframeAnimation>\n` +
    `              </param>`
  );
}

/** Wraps one or two `<param>` blocks (scale, position) in the ONE `<adjust-transform>` the DTD allows per clip, with `<adjust-conform type="fill"/>` right before it when a crop pan is among them (so the source fills the frame instead of the default letterboxed "fit"). */
function transformXml(params: readonly string[], hasCrop: boolean): string {
  if (params.length === 0) return "";
  const conform = hasCrop ? `              <adjust-conform type="fill"/>\n` : "";
  return `${conform}              <adjust-transform>\n${params.join("\n")}\n              </adjust-transform>`;
}

// ---------------------------------------------------------------------------
// Probing: ffprobe JSON, or ffmpeg -i text when ffprobe is not installed
// ---------------------------------------------------------------------------

export interface MediaInfo {
  width: number;
  height: number;
  /** Frames per second as an exact rational, e.g. 30000/1001. */
  fps: Rational;
  durationSec: number;
  hasAudio: boolean;
  /** FCPXML audioRate token ("48k"), only when it is one the DTD allows. */
  audioRate?: string;
  audioChannels?: number;
}

export class ProbeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProbeError";
  }
}

const AUDIO_RATES: Record<number, string> = {
  32000: "32k",
  44100: "44.1k",
  48000: "48k",
  88200: "88.2k",
  96000: "96k",
  176400: "176.4k",
  192000: "192k",
};

function num(v: unknown): number {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : NaN;
}

function isQuarterTurn(deg: number): boolean {
  const d = ((Math.round(deg) % 180) + 180) % 180;
  return d === 90;
}

type FfStream = Record<string, unknown>;

/** Build MediaInfo from `ffprobe -print_format json -show_streams -show_format`. */
export function parseFfprobe(json: unknown): MediaInfo {
  const root = (json && typeof json === "object" ? json : {}) as {
    streams?: FfStream[];
    format?: Record<string, unknown>;
  };
  const streams = Array.isArray(root.streams) ? root.streams : [];
  const video = streams.find((s) => {
    const disposition = (s.disposition ?? {}) as Record<string, unknown>;
    return s.codec_type === "video" && disposition.attached_pic !== 1;
  });
  if (!video) throw new ProbeError("ffprobe found no video stream in this file");

  let width = num(video.width);
  let height = num(video.height);
  if (!(width > 0) || !(height > 0)) {
    throw new ProbeError("ffprobe did not report a frame size for this file");
  }

  let rotation = num((video.tags as Record<string, unknown> | undefined)?.rotate);
  const sideData = Array.isArray(video.side_data_list) ? video.side_data_list : [];
  for (const item of sideData) {
    const r = num((item as Record<string, unknown>).rotation);
    if (Number.isFinite(r)) rotation = r;
  }
  if (Number.isFinite(rotation) && isQuarterTurn(rotation)) {
    [width, height] = [height, width];
  }

  const rate =
    parseRational(video.avg_frame_rate) ?? parseRational(video.r_frame_rate);
  if (!rate) throw new ProbeError("ffprobe did not report a frame rate for this file");

  const durationSec = [num(root.format?.duration), num(video.duration)].find(
    (d) => d > 0,
  );
  if (!durationSec) throw new ProbeError("ffprobe did not report a duration for this file");

  const audio = streams.find((s) => s.codec_type === "audio");
  const sampleRate = audio ? num(audio.sample_rate) : NaN;
  const channels = audio ? num(audio.channels) : NaN;
  return {
    width,
    height,
    fps: snapFrameRate(rate),
    durationSec,
    hasAudio: Boolean(audio),
    audioRate: AUDIO_RATES[sampleRate],
    audioChannels: channels > 0 ? channels : undefined,
  };
}

/**
 * Fallback for machines with no ffprobe: parse the stream summary `ffmpeg -i`
 * prints to stderr. ffmpeg rounds the frame rate ("29.97 fps"), so the rate is
 * accepted only when it is a whole number or a standard NTSC rate. Anything
 * else is refused rather than guessed.
 */
export function parseFfmpegInfo(stderr: string): MediaInfo {
  const text = String(stderr);
  const dur = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(text);
  if (!dur) throw new ProbeError("ffmpeg did not report a duration for this file");
  const durationSec = Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]);

  const videoLine = text
    .split("\n")
    .find((l) => /Stream #.*Video:/.test(l) && !/attached pic/.test(l));
  if (!videoLine) throw new ProbeError("ffmpeg found no video stream in this file");
  const size = /(?<![\w])(\d{2,5})x(\d{2,5})(?![\w])/.exec(videoLine);
  const fpsMatch = /([\d.]+)\s*fps/.exec(videoLine);
  if (!size) throw new ProbeError("ffmpeg did not report a frame size for this file");
  if (!fpsMatch) throw new ProbeError("ffmpeg did not report a frame rate for this file");

  let width = Number(size[1]);
  let height = Number(size[2]);
  const rot = /rotation of\s*(-?[\d.]+)\s*degrees/.exec(text);
  if (rot && isQuarterTurn(Number(rot[1]))) [width, height] = [height, width];

  const approx = Number(fpsMatch[1]);
  const snapped = snapFrameRate(decimalToRational(approx));
  const exactNtsc = NTSC_RATES.some((n) => n.num === snapped.num && n.den === snapped.den);
  if (!exactNtsc && !Number.isInteger(approx)) {
    throw new ProbeError(
      `The frame rate (${fpsMatch[1]} fps) cannot be read exactly without ffprobe`,
    );
  }
  const fps = exactNtsc ? snapped : { num: approx, den: 1 };

  const audioLine = text.split("\n").find((l) => /Stream #.*Audio:/.test(l));
  let audioRate: string | undefined;
  let audioChannels: number | undefined;
  if (audioLine) {
    const hz = /(\d+)\s*Hz/.exec(audioLine);
    if (hz) audioRate = AUDIO_RATES[Number(hz[1])];
    if (/\bmono\b/.test(audioLine)) audioChannels = 1;
    else if (/\bstereo\b/.test(audioLine)) audioChannels = 2;
    else {
      const n = /(\d+)\s*channels/.exec(audioLine);
      if (n) audioChannels = Number(n[1]);
    }
  }
  return {
    width,
    height,
    fps,
    durationSec,
    hasAudio: Boolean(audioLine),
    audioRate,
    audioChannels,
  };
}

/** What the main process returns from its probe call. */
export type RawProbe =
  | { kind: "ffprobe"; json: unknown }
  | { kind: "ffmpeg"; text: string };

export function parseProbe(raw: RawProbe): MediaInfo {
  return raw.kind === "ffprobe" ? parseFfprobe(raw.json) : parseFfmpegInfo(raw.text);
}

// ---------------------------------------------------------------------------
// XML helpers
// ---------------------------------------------------------------------------

/** Remove characters XML 1.0 cannot carry (control chars, lone surrogates). */
function stripInvalidXml(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
}

/** Escape for an attribute value or text node. Quotes are escaped for both. */
export function xmlEscape(text: string): string {
  return stripInvalidXml(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Em dashes are never emitted. */
function noEmDash(text: string): string {
  return text.replace(/\s*—\s*/g, " - ");
}

// ---------------------------------------------------------------------------
// Captions: the user's own caption style, filled in with the clip's own words
// ---------------------------------------------------------------------------

/** The Motion template's display name, e.g. "Glow Caption"; a plain fallback when the effect names none. */
function captionEffectName(effect: string): string {
  return /\sname="([^"]*)"/.exec(effect)?.[1]?.trim() || "Caption";
}

/**
 * CaptionStyle.title keeps the title's params and its text-style-def(s), in their original
 * document order, with the <text> element (dropped by captionLook.ts) missing from between them.
 * The DTD requires (param*, text*, text-style-def*), so the <text> this function builds for one
 * caption's words has to be reinserted right before the first text-style-def, not merely appended.
 * Every title in the document shares one style, so each occurrence renames its own copy of the
 * text-style-def's id (uniqueId) rather than repeating the one the saved style carries — the DTD
 * requires every id to be unique in the document, and two titles would otherwise both write it.
 */
function withCaptionText(title: string, text: string, uniqueId: string, opts: { colour?: string; emphasis?: number; attrs?: Record<string, string> } = {}): string {
  const tsId = /<text-style-def\b[^>]*\sid="([^"]+)"/.exec(title)?.[1];
  if (!tsId) return `${title}\n`;
  return withCaptionRuns(title, text, uniqueId, {
    attrs: { ...(opts.colour ? { fontColor: opts.colour } : {}), ...(opts.attrs ?? {}) },
    ...(opts.emphasis !== undefined ? { emphasis: opts.emphasis } : {}),
  });
}

/** One connected <title> for one caption, in the style's own effect, lane and role. */
function captionTitleXml(style: CaptionStyle, caption: Caption, fps: Rational, uniqueId: string): string {
  const startFrames = secondsToFrames(caption.start, fps);
  const durFrames = Math.max(1, secondsToFrames(caption.end - caption.start, fps));
  const name = attrText(`${caption.text} - ${captionEffectName(style.effect)}`);
  const roleAttr = style.role ? ` role="${attrText(style.role)}"` : "";
  return (
    `              <title ref="cfx1" lane="${attrText(style.lane || "1")}" offset="${formatTime(startFrames, fps)}" ` +
    `name="${name}" start="3600s" duration="${formatTime(durFrames, fps)}"${roleAttr}>\n` +
    `${withCaptionText(style.title, caption.text, uniqueId, { colour: colourFor(caption.speaker), emphasis: keyWordIndex(caption.text) })}` +
    `              </title>`
  );
}

/**
 * The hook box: the same title effect as the captions, one lane above them, black bold text on a white
 * box, up for HOOK_SECONDS from `offsetFrames`. `offset` is in the parent clip's own time.
 */
function hookTitleXml(style: CaptionStyle, text: string, offset: string, durFrames: number, fps: Rational, uniqueId: string): string {
  const lane = Number(style.lane || "1");
  const name = attrText(`Hook - ${captionEffectName(style.effect)}`);
  const roleAttr = style.role ? ` role="${attrText(style.role)}"` : "";
  return (
    `              <title ref="cfx1" lane="${Number.isFinite(lane) ? lane + 1 : 2}" offset="${offset}" ` +
    `name="${name}" start="3600s" duration="${formatTime(Math.max(1, durFrames), fps)}"${roleAttr}>\n` +
    `${withCaptionText(style.title, text, uniqueId, { attrs: { fontColor: HOOK_TEXT_COLOUR, backgroundColor: HOOK_BOX_COLOUR, bold: "1" } })}` +
    `              </title>`
  );
}

/** Newlines inside an attribute would be normalised away by XML; use a space. */
function attrText(text: string): string {
  return xmlEscape(noEmDash(text).replace(/\s+/g, " ").trim());
}

/**
 * Absolute path to a file:// URL. Every byte outside the unreserved set is
 * percent-encoded (including apostrophes, parentheses and non-Latin text, as
 * UTF-8), so the URL survives XML and Final Cut's parser unchanged.
 */
export function fileUrl(absPath: string): string {
  const win = /^[A-Za-z]:[\\/]/.exec(absPath);
  const unix = absPath.startsWith("/");
  if (!win && !unix) {
    throw new Error(`Cannot make a file URL from a relative path: ${absPath}`);
  }
  const p = absPath.replace(/\\/g, "/");
  const encoded = p
    .split("/")
    .map((seg, i) =>
      win && i === 0
        ? seg
        : encodeURIComponent(seg).replace(
            /[!'()*]/g,
            (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
          ),
    )
    .join("/");
  return win ? `file:///${encoded}` : `file://${encoded}`;
}

// ---------------------------------------------------------------------------
// Metadata text
// ---------------------------------------------------------------------------

/** HH:MM:SS, with .mmm only when the time is not a whole second. */
export function sourceTimecode(seconds: number): string {
  const total = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const ms = Math.round(total * 1000);
  const whole = Math.floor(ms / 1000);
  const frac = ms % 1000;
  const hh = String(Math.floor(whole / 3600)).padStart(2, "0");
  const mm = String(Math.floor((whole % 3600) / 60)).padStart(2, "0");
  const ss = String(whole % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}${frac ? "." + String(frac).padStart(3, "0") : ""}`;
}

export interface FcpSegment {
  start: number;
  end: number;
}

export interface FcpClip {
  /** The clip id, e.g. "M-aBcDeFg-05". */
  id: string;
  label?: string;
  /** Absolute path of the finished file. */
  path: string;
  /** Source-video ranges that were joined into this one file, in order. */
  segments: FcpSegment[];
  /** Canonical source link for this clip's video. */
  sourceUrl?: string;
  /** Exact project name typed for this clip; wins over the campaign pattern. */
  projectName?: string;
  /** The source video's title: names its folder (or event) in the layouts that group by video. */
  sourceTitle?: string;
  /** When the clip was cut (ms since 1970): the day it belongs to in the per-day layout. */
  cutAt?: number;
  /** Keyword and keyword collection this clip gets in the event (see `importLayout`); blank for none. */
  keyword?: string;
  /**
   * This file is another language of the clip with this id. It gets no project of its own: it is a
   * disabled connected clip in its parent's project, so one clip is one project.
   */
  parentId?: string;
  /** From ffprobe on this exact file. */
  media: MediaInfo;
  /**
   * Speech said inside this finished file, timed from its own start (0s), the same timeline as
   * `media.durationSec` — not the source video's times `segments` uses. Absent: no captions on
   * this clip even when the project carries a caption style. A dub's own words (never shown: its
   * project is its parent's, with this clip disabled on a lane) are ignored.
   */
  captionWords?: CaptionWord[];
  /**
   * Item 6: the clip's own smoothed face-crop track, timed on the same 0-based finished-file
   * timeline as `captionWords` — absent (not merely empty) means no vertical crop on this clip.
   * Computed engine-side (faceDetect/, main process) against the plain rebuilt file
   * (handoffRebuild.ts), via the `editor:faceTrack` IPC bridge — never here.
   */
  verticalCropKeyframes?: CropKeyframe[];
  /**
   * Script cuts (plans/script-cut-plan.md): the exact ranges of this finished file to keep, on its
   * own 0-based timeline. When present it replaces the pause-cut calculation (the list already
   * folds the pause setting in). Ignored for a clip that has a dub: that clip is never cut.
   */
  keptRanges?: { start: number; end: number }[];
  /** Final Cut markers at spots in this finished file's own timeline ("Check: 'ten' not heard"). */
  markers?: { at: number; text: string }[];
  /** Who speaks when, on this file's own timeline (interviewer orange, guest white); absent when not known. */
  speakers?: SpeakerSpan[];
  /** The hook (import's hook column): shown in a white box over the first HOOK_SECONDS of the clip. */
  hook?: string;
}

/** Clip name: the id plus its label, joined with a plain hyphen. */
export function clipName(clip: Pick<FcpClip, "id" | "label">): string {
  // One name everywhere: the clip's own (its file's name, no extension, no id prefix).
  const label = (clip.label ?? "").trim().replace(/\.(mp4|mp3|mov|m4a)$/i, "");
  return label || clip.id;
}

/** Notes: the source link, then every segment's SOURCE timecodes in order. */
export function clipNotes(clip: Pick<FcpClip, "sourceUrl" | "segments">): string {
  const lines: string[] = [];
  if (clip.sourceUrl) lines.push(`Source: ${clip.sourceUrl}`);
  if (clip.segments.length > 0) {
    const ranges = clip.segments
      .map((s) => `${sourceTimecode(s.start)} to ${sourceTimecode(s.end)}`)
      .join("; ");
    lines.push(
      clip.segments.length > 1
        ? `Source timecodes (${clip.segments.length} segments, joined in this order): ${ranges}`
        : `Source timecodes: ${ranges}`,
    );
  }
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Project names, timeline and library targeting
// ---------------------------------------------------------------------------

/**
 * A look's clip children split where its filters begin. Final Cut's DTD wants a clip's children in
 * this order: adjust-*, then connected items (titles, dub clips), then audio-channel-source,
 * audio-role-source and filter-video/filter-audio.
 * So captions and dubs go BETWEEN the two halves, never after the filters (Final Cut refuses the
 * whole file otherwise: "Element asset-clip content does not follow the DTD").
 */
/** The scale the user's look puts on a clip (`<adjust-transform scale="3.5 3.5"/>`); 1 when it sets none. */
export function lookScaleOf(look: string | undefined): number {
  const m = look ? /<adjust-transform\b[^>]*\bscale="([\d.]+)(?:\s+[\d.]+)?"/.exec(look) : null;
  const v = m ? Number(m[1]) : 1;
  return Number.isFinite(v) && v > 0 ? v : 1;
}

function splitLookAtFilters(look: string | undefined): [string, string] {
  if (!look) return ["", ""];
  // Everything from the first audio-channel-source / audio-role-source / filter goes after the
  // connected items. A real export puts audio-channel-source (holding loudness and voice
  // isolation) before its filters, and that too must follow the titles.
  const at = look.search(/<(?:audio-channel-source|audio-role-source|filter-)/);
  return at < 0 ? [look, ""] : [look.slice(0, at).trimEnd(), look.slice(at)];
}

export interface FcpxmlProject {
  /** The user's own Final Cut look, copied onto every project clip. */
  look?: Look;
  /** The user's own caption style (a Motion title template, e.g. "Glow Caption"). */
  captionStyle?: CaptionStyle;
  /** Caption limits; defaults match captionStyles.ts's (16 chars, 3 words). */
  captionMaxChars?: number;
  captionMaxWords?: number;
  /**
   * Auto-edit phase 1 (briefs/engine-auto-edit-phase1.md item 1): "off" (the default, and the
   * only setting on a clip with no captionWords) emits one asset-clip spanning the whole file,
   * byte for byte as before pause cutting existed. Natural/Tight split it into several
   * back-to-back asset-clips of the SAME file — a non-destructive ripple cut Final Cut shows
   * as real, editable clips — whenever pauseCutRanges actually finds a gap to cut; dub lines
   * are only ever attached when there is no cut (see auto-edit-phase1 memory).
   */
  pauseSetting?: PauseSetting;
  /** Shortest kept piece when pauses are cut (default MIN_PIECE_SECONDS); tests set 0 to see raw cut geometry. */
  minPieceSeconds?: number;
  /** The campaign's Zooms switch: `false` leaves out the punch-in zoom on each cut; anything else keeps it. */
  zooms?: boolean;
  /** Event that will hold the projects. */
  eventName: string;
  namePattern: string;
  timeline: TimelineFormat;
  campaignName?: string;
  sourceTitle?: string;
}

/** Name for one project: the clip's own override, else the pattern filled in. */
export function projectNameFor(
  clip: Pick<FcpClip, "id" | "label" | "projectName">,
  pattern: string,
  ctx: { campaignName?: string; sourceTitle?: string } = {},
): string {
  const own = (clip.projectName ?? "").replace(/\s+/g, " ").trim();
  if (own) return noEmDash(own);
  const values: Record<string, string> = {
    clipId: clip.id,
    label: (clip.label ?? "").trim(),
    campaign: (ctx.campaignName ?? "").trim(),
    source: (ctx.sourceTitle ?? "").trim(),
  };
  const filled = (pattern.trim() || DEFAULT_PROJECT_PATTERN)
    .replace(/\{(clipId|label|campaign|source)\}/g, (_m, k: string) => values[k] ?? "")
    .replace(/\s+/g, " ")
    // An empty token leaves its separator dangling ("M-01 -"); trim those ends.
    .replace(/^[\s\-:|,]+|[\s\-:|,]+$/g, "");
  return noEmDash(filled) || clip.id;
}

/**
 * Names for every project in a batch. A repeated name gets " 2", " 3" so one
 * document never holds two projects Final Cut might merge or overwrite.
 */
export function resolveProjectNames(
  clips: Pick<FcpClip, "id" | "label" | "projectName">[],
  project: Pick<FcpxmlProject, "namePattern" | "campaignName" | "sourceTitle">,
): string[] {
  const seen = new Set<string>();
  return clips.map((c) => {
    const base = projectNameFor(c, project.namePattern, project);
    let name = base;
    for (let n = 2; seen.has(name); n++) name = `${base} ${n}`;
    seen.add(name);
    return name;
  });
}

/** Project names aligned to the clips; a dub (a clip with a parent in the batch) has no project, so its name is "". */
export function projectNamesFor(
  clips: Pick<FcpClip, "id" | "label" | "projectName" | "parentId">[],
  project: Pick<FcpxmlProject, "namePattern" | "campaignName" | "sourceTitle">,
): string[] {
  const owners = clips.filter((c) => !(c.parentId && clips.some((p) => p.id === c.parentId)));
  const names = resolveProjectNames(owners, project);
  let n = 0;
  return clips.map((c) => (owners.includes(c) ? names[n++] : ""));
}

/**
 * The frame size and rate a clip's timeline uses. A rate of "source" (the default) follows the video, for
 * every kind. Kind "look" uses the look's own size and rate when the look has them, else it is vertical.
 */
export function resolveTimeline(
  fmt: TimelineFormat,
  media: MediaInfo,
  look?: Look["format"],
): { width: number; height: number; fps: Rational } {
  const rate = fmt.fps === "source" ? null : parseRational(fmt.fps);
  const fps = rate ? snapFrameRate(rate) : media.fps;
  if (fmt.kind === "look" && look) {
    const lookRate = parseRational(look.fps);
    return { width: look.width, height: look.height, fps: lookRate ? snapFrameRate(lookRate) : fps };
  }
  if (fmt.kind === "source") return { width: media.width, height: media.height, fps };
  if (fmt.kind === "custom") return { width: fmt.width, height: fmt.height, fps };
  return { ...VERTICAL_SIZE, fps };
}

/**
 * The value for the "library location" import option: the file:// URL of the
 * .fcpbundle itself (a path or a URL is accepted; no trailing slash). Relative
 * paths throw, so a typo can never become a silent wrong-library import.
 */
export function libraryLocation(library: string): string {
  const t = library.trim();
  if (!t) return "";
  const url = /^file:\/\//i.test(t) ? t : fileUrl(t);
  return url.replace(/\/+$/, "");
}

/** The local path behind a library setting (path or file:// URL), for existence checks. */
export function libraryPath(library: string): string {
  const url = libraryLocation(library);
  if (!url) return "";
  try {
    return decodeURIComponent(url.replace(/^file:\/\//i, ""));
  } catch {
    return url.replace(/^file:\/\//i, "");
  }
}

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------

export interface FcpxmlInput {
  /**
   * The event that holds the raw clips. With `layout` it is the campaign's own Event field and may be
   * blank (the layout then falls back: "Export", or "Clips" for the flat layout).
   */
  eventName: string;
  /** How events and folders are laid out. Omitted: one event named `eventName` (the old behaviour). */
  layout?: FcpLayout;
  clips: FcpClip[];
  /** .fcpbundle path or file:// URL. Omitted: no import-options, Final Cut decides. */
  library?: string;
  /** Present: also create one project per clip in its own event. */
  project?: FcpxmlProject;
}

// ---------------------------------------------------------------------------
// Layouts: events and per-video folders
// ---------------------------------------------------------------------------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "25 Nov 2026", in the clipper's own time zone. */
export function dayLabel(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export interface VideoGroup {
  /** Unique name inside one document: the video title, "Video 2" when it has none, " 2" when two share one. */
  name: string;
  /** Clip indexes, in order. */
  indexes: number[];
}

/** Group clips by source video (its link, else its title), keeping first-seen order. */
export function groupByVideo(clips: Pick<FcpClip, "sourceUrl" | "sourceTitle">[]): VideoGroup[] {
  const groups: (VideoGroup & { key: string })[] = [];
  const names = new Set<string>();
  clips.forEach((c, i) => {
    const key = (c.sourceUrl ?? "").trim() || (c.sourceTitle ?? "").trim() || "?";
    let g = groups.find((x) => x.key === key);
    if (!g) {
      const base = noEmDash((c.sourceTitle ?? "").trim()).replace(/\s+/g, " ") || `Video ${groups.length + 1}`;
      let name = base;
      for (let n = 2; names.has(name); n++) name = `${base} ${n}`;
      names.add(name);
      g = { key, name, indexes: [] };
      groups.push(g);
    }
    g.indexes.push(i);
  });
  return groups.map(({ name, indexes }) => ({ name, indexes }));
}

/** A keyword value: commas separate keywords in Final Cut, so a title's own comma becomes a space. */
export const keywordText = (name: string) => name.replace(/,/g, " ").replace(/\s+/g, " ").trim();

function legacyEvents(
  mediaEvent: string,
  projectEvent: string,
  mediaItems: string[],
  projectItems: string[],
  hasProject: boolean,
  collections: string[] = [],
): string[] {
  const merged = hasProject && projectEvent.trim() === mediaEvent.trim();
  const events: string[] = [
    `    <event name="${attrText(mediaEvent)}">`,
    ...collections,
    ...mediaItems,
    ...(merged ? projectItems.filter(Boolean) : []),
    `    </event>`,
  ];
  if (hasProject && !merged) {
    events.push(`    <event name="${attrText(projectEvent)}">`, ...projectItems.filter(Boolean), `    </event>`);
  }
  return events;
}

/**
 * Events for a layout. Raw clips get a keyword per video, which Final Cut shows as a keyword
 * collection. A project cannot carry keywords (the DTD gives <project> only a <sequence>), so each
 * video's projects are gathered by a smart collection that names them, next to the raw-clips folder.
 */
function laidOutEvents(o: {
  layout: FcpLayout;
  eventName: string;
  groups: VideoGroup[];
  clips: FcpClip[];
  mediaItems: string[];
  projectItems: string[];
  projectNames: string[];
}): string[] {
  const hasProjects = o.projectItems.length > 0;
  const body = (g: VideoGroup, withFolder: boolean): string[] => [
    ...(withFolder ? [`      <keyword-collection name="${attrText(keywordText(g.name))}"/>`] : []),
    ...(withFolder && hasProjects
      ? [
          // Named exactly like the keyword collection, and matching by the video's name (written into each
          // project's note), so a later import of another clip from the same video joins it.
          `      <smart-collection name="${attrText(keywordText(g.name))}" match="any">`,
          `        <match-text rule="includes" scope="notes" value="${attrText(keywordText(g.name))}"/>`,
          `      </smart-collection>`,
        ]
      : []),
    ...g.indexes.flatMap((i) => [o.mediaItems[i], ...(hasProjects && o.projectItems[i] ? [o.projectItems[i]] : [])]),
  ];
  const event = (name: string, lines: string[]) => [`    <event name="${attrText(name)}">`, ...lines, `    </event>`];

  switch (o.layout) {
    case "flat":
      return event(
        o.eventName.trim() || DEFAULT_EXPORT_EVENT,
        o.groups.flatMap((g) => body(g, false)),
      );
    case "video":
      return o.groups.flatMap((g) => event(g.name, body(g, false)));
    case "day": {
      const days: { name: string; groups: VideoGroup[] }[] = [];
      for (const g of o.groups) {
        // A video's clips may span days: each day gets its own part of the group.
        const byDay = new Map<string, number[]>();
        g.indexes.forEach((i) => {
          const day = dayLabel(o.clips[i].cutAt ?? Date.now());
          byDay.set(day, [...(byDay.get(day) ?? []), i]);
        });
        for (const [day, indexes] of byDay) {
          let d = days.find((x) => x.name === day);
          if (!d) days.push((d = { name: day, groups: [] }));
          d.groups.push({ name: g.name, indexes });
        }
      }
      return days.flatMap((d) =>
        event(
          d.name,
          d.groups.flatMap((g) => body(g, true)),
        ),
      );
    }
    default:
      return event(
        o.eventName.trim() || DEFAULT_EXPORT_EVENT,
        o.groups.flatMap((g) => body(g, true)),
      );
  }
}

/**
 * One FCPXML document. Every clip becomes ONE asset plus an asset-clip in the
 * media event; with `project`, each clip also gets a project in the project
 * event whose timeline references that same asset (not a copy). Clips sharing a
 * frame size and rate share one <format>. If both events share a name they are
 * merged into one, since two same-named events would be ambiguous.
 */
export function buildFcpxml(input: FcpxmlInput): string {
  if (input.clips.length === 0) throw new Error("There are no clips to export");

  const formats: { id: string; xml: string }[] = [];
  const formatIds = new Map<string, string>();
  const formatFor = (width: number, height: number, fps: Rational): string => {
    const frameDuration = formatTime(1, fps);
    const key = `${width}x${height}@${frameDuration}`;
    let id = formatIds.get(key);
    if (!id) {
      id = `r${formatIds.size + 1}`;
      formatIds.set(key, id);
      formats.push({
        id,
        xml:
          `    <format id="${id}" frameDuration="${frameDuration}" ` +
          `width="${width}" height="${height}" colorSpace="1-1-1 (Rec. 709)"/>`,
      });
    }
    return id;
  };

  const projectNames = input.project ? projectNamesFor(input.clips, input.project) : [];
  const layout = input.layout;
  const groups = layout ? groupByVideo(input.clips) : [];
  const folders = layout === "export" || layout === "day";
  const videoOf = new Map<number, string>();
  groups.forEach((g) => g.indexes.forEach((i) => videoOf.set(i, g.name)));
  const assets: string[] = [];
  const compoundMedia: string[] = [];
  const mediaItems: string[] = [];
  const projectItems: string[] = [];
  let captionStyleUsed = false;

  input.clips.forEach((clip, index) => {
    const m = clip.media;
    const formatId = formatFor(m.width, m.height, m.fps);
    const frames = secondsToFrames(m.durationSec, m.fps);
    if (frames < 1) throw new Error(`${clip.id}: the file is shorter than one frame`);
    const duration = formatTime(frames, m.fps);
    const assetId = `a${index + 1}`;
    const name = attrText(clipName(clip));

    const audioAttrs = m.hasAudio
      ? ` hasAudio="1" audioSources="1"` +
        (m.audioChannels ? ` audioChannels="${m.audioChannels}"` : "") +
        (m.audioRate ? ` audioRate="${m.audioRate}"` : "")
      : "";
    assets.push(
      `    <asset id="${assetId}" name="${name}" start="0s" duration="${duration}" ` +
        `hasVideo="1" format="${formatId}"${audioAttrs}>\n` +
        `      <media-rep kind="original-media" src="${xmlEscape(fileUrl(clip.path))}"/>\n` +
        `    </asset>`,
    );

    const notes = clipNotes(clip);
    const note = (pad: string) =>
      notes ? `>\n${pad}  <note>${xmlEscape(noEmDash(notes))}</note>\n${pad}</asset-clip>` : "/>";
    mediaItems.push(
      `      <asset-clip ref="${assetId}" name="${name}" start="0s" duration="${duration}" ` +
        `format="${formatId}" tcFormat="NDF">` + (notes ? `
        <note>${xmlEscape(noEmDash(notes))}</note>` : "") +
        (folders && videoOf.has(index)
          ? `\n        <keyword start="0s" duration="${duration}" value="${attrText(keywordText(videoOf.get(index) as string))}"/>`
          : !layout && clip.keyword?.trim()
            ? `\n        <keyword start="0s" duration="${duration}" value="${attrText(clip.keyword ?? "")}"/>`
          : "") +
        `
      </asset-clip>`,
    );

    if (input.project && clip.parentId && input.clips.some((c) => c.id === clip.parentId)) {
      projectItems.push(""); // a dub lives inside its parent's project
    } else if (input.project) {
      const tl = resolveTimeline(input.project.timeline, m, input.project.look?.format);
      const tlFormat = formatFor(tl.width, tl.height, tl.fps);
      // Whole timeline frames, rounded down, so the clip never overruns its media.
      const assetSec = (frames * m.fps.den) / m.fps.num;
      const tlFrames = secondsToFrames(assetSec, tl.fps);
      if (tlFrames < 1) throw new Error(`${clip.id}: the file is shorter than one timeline frame`);
      const tlDuration = formatTime(tlFrames, tl.fps);
      const lookClip = input.project.look?.clip;
      const [lookHead, lookFilters] = splitLookAtFilters(lookClip);
      // A dub's own timing was never built against pause cuts (a different language's speech
      // doesn't share the same gaps), so a clip with a dub never gets cut at all: Liam's own
      // decision (plans/decisions-current.md, 3 Dec) is to keep it whole and in sync, with a
      // short note saying why, rather than cut the picture and risk the dub drifting.
      const hasDub = input.clips.some((d) => d.parentId === clip.id);
      const pauseOn = input.project.pauseSetting && input.project.pauseSetting !== "off";
      const dubSkipNote = hasDub && pauseOn ? "Pause cuts skipped: this clip has a dubbed language track, kept whole so the dub stays in sync." : "";
      // Every piece of the asset's own 0-based timeline to keep, once pauses are cut: one piece
      // (the whole clip, unchanged) when the setting is off, there are no words to cut by, or a
      // dub makes a cut unsafe.
      const scripted = !hasDub && clip.keptRanges && clip.keptRanges.length > 0;
      const kept = scripted
        ? clip
            .keptRanges!.map((r) => ({ start: Math.max(0, r.start), end: Math.min(assetSec, r.end) }))
            .filter((r) => r.end > r.start)
        : pauseOn && !hasDub && clip.captionWords?.length
          ? pauseCutRanges(clip.captionWords, input.project.pauseSetting as PauseSetting, { start: 0, end: assetSec }, input.project.minPieceSeconds ?? MIN_PIECE_SECONDS)
          : [{ start: 0, end: assetSec }];
      if (kept.length === 0) kept.push({ start: 0, end: assetSec });
      // A single kept range that is not the whole file (a script trim) is still a cut.
      const cutting = kept.length > 1 || kept[0].start > 1e-6 || kept[0].end < assetSec - 1e-6;
      const markerLines = (base: (at: number) => number, from: number, to: number, last: boolean) =>
        (clip.markers ?? [])
          .filter((mk) => (mk.at >= from && mk.at < to) || (last && mk.at >= to))
          .map(
            (mk) =>
              `              <marker start="${formatTime(secondsToFrames(base(Math.min(Math.max(mk.at, from), to - 1e-3)), tl.fps), tl.fps)}" duration="${formatTime(1, tl.fps)}" value="${attrText(mk.text)}"/>`,
          );
      const allCaptions: Caption[] = (
        input.project.captionStyle && clip.captionWords && clip.captionWords.length > 0
          ? splitCaptions(clip.captionWords, {
              maxChars: input.project.captionMaxChars,
              maxWords: input.project.captionMaxWords,
            })
          : []
      ).map((c) => {
        const who = speakerAt(clip.speakers, (c.start + c.end) / 2);
        return who ? { ...c, speaker: who } : c;
      });
      const hookText = input.project.captionStyle && !hasDub ? (clip.hook ?? "").replace(/\s+/g, " ").trim() : "";
      if (hookText) captionStyleUsed = true;
      if (allCaptions.length > 0) captionStyleUsed = true;
      const dubLines = input.clips.flatMap((d, di) => {
        if (d.parentId !== clip.id) return [];
        const dubFrames = Math.min(tlFrames, secondsToFrames(d.media.durationSec, tl.fps));
        if (dubFrames < 1) return [];
        return [
          `              <asset-clip ref="a${di + 1}" lane="-${di + 1}" offset="0s" name="${attrText(clipName(d))}" start="0s" ` +
            `duration="${formatTime(dubFrames, tl.fps)}" enabled="0" tcFormat="NDF"/>`,
        ];
      });

      const projectNotes = [notes, dubSkipNote].filter(Boolean).join("\n");
      // Item 6: the clip's own face-crop track (already timed on this same 0-based finished-file
      // timeline, like captionWords). `fillScale` is only meaningful once a track exists.
      const cropKeyframes = clip.verticalCropKeyframes ?? [];
      // Without a look the clip is conformed to fill the frame. With one, the look's own scale (Liam's
      // 3.5) sits on a clip Final Cut has FITTED, so the picture is that much bigger than a plain
      // fill and the face moves further per unit of crop: using the fill size there left every
      // pan short of the face by about a tenth of the shift.
      const fillScale =
        cropKeyframes.length > 0
          ? lookClip
            ? Math.min(tl.width / m.width, tl.height / m.height) * lookScaleOf(lookClip)
            : Math.max(tl.width / m.width, tl.height / m.height)
          : 1;
      const seqAttrs =
        ` tcStart="0s" tcFormat="NDF"` +
        (m.audioChannels ? ` audioLayout="${m.audioChannels === 1 ? "mono" : "stereo"}"` : "") +
        (m.audioRate ? ` audioRate="${m.audioRate}"` : "");
      let spineClips: string;
      let sequenceDuration: string;
      if (!cutting) {
        const captionLines = allCaptions.map((c, i) =>
          captionTitleXml(input.project!.captionStyle as CaptionStyle, c, tl.fps, `cts-${assetId}-${i + 1}`),
        );
        if (hookText) {
          captionLines.push(
            hookTitleXml(input.project.captionStyle as CaptionStyle, hookText, "0s", secondsToFrames(Math.min(HOOK_SECONDS, assetSec), tl.fps), tl.fps, `cts-${assetId}-hook`),
          );
        }
        sequenceDuration = tlDuration;
        const wholeMarkers = markerLines((at) => at, 0, assetSec, true);
        // No cut here, so there is no punch-in zoom (item 3 is "one zoom per cut") — but a vertical
        // crop pans continuously, cut or not, so it still needs the same one-adjust-transform-per-
        // clip escape into a compound clip when a look is also set (see the cutting branch below).
        const positionParam = cropKeyframes.length > 0 ? positionParamXml(cropKeyframes, 0, assetSec, m.width, m.height, fillScale, tl.fps, tl.height) : "";
        const transformBlock = transformXml(positionParam ? [positionParam] : [], Boolean(positionParam));
        if (positionParam && lookClip) {
          const mediaId = `comp-${assetId}-0`;
          compoundMedia.push(
            `    <media id="${mediaId}" name="${name}">\n` +
              `      <sequence format="${tlFormat}" duration="${tlDuration}">\n` +
              `        <spine>\n` +
              `          <asset-clip ref="${assetId}" offset="0s" name="${name}" start="0s" ` +
              `duration="${tlDuration}" tcFormat="NDF">\n${lookClip}\n          </asset-clip>\n` +
              `        </spine>\n` +
              `      </sequence>\n` +
              `    </media>`,
          );
          const body = `${projectNotes ? `\n              <note>${xmlEscape(noEmDash(projectNotes))}</note>` : ""}\n${transformBlock}\n${[...dubLines, ...captionLines].join("\n")}${dubLines.length || captionLines.length ? "\n" : ""}${wholeMarkers.length ? `${wholeMarkers.join("\n")}\n` : ""}`;
          spineClips = `            <ref-clip ref="${mediaId}" offset="0s" name="${name}" duration="${tlDuration}">${body}            </ref-clip>`;
        } else {
          spineClips =
            `            <asset-clip ref="${assetId}" offset="0s" name="${name}" start="0s" ` +
            `duration="${tlDuration}" tcFormat="NDF"` +
            (lookClip || dubLines.length > 0 || captionLines.length > 0 || projectNotes || transformBlock || wholeMarkers.length > 0
              ? `>${projectNotes ? `\n              <note>${xmlEscape(noEmDash(projectNotes))}</note>` : ""}${transformBlock ? `\n${transformBlock}` : ""}${lookHead ? `\n${lookHead}` : ""}${dubLines.length || captionLines.length ? `\n${[...dubLines, ...captionLines].join("\n")}` : ""}${wholeMarkers.length ? `\n${wholeMarkers.join("\n")}` : ""}${lookFilters ? `\n${lookFilters}` : ""}\n            </asset-clip>`
              : note("            "));
        }
      } else {
        // One punch-in zoom per cut (item 3), written as a keyframed scale (item 4b); a vertical
        // crop (item 6) pans continuously across every piece, written as a keyframed position.
        // Both are `<param>` children of the SAME `<adjust-transform>` (the DTD allows at most
        // one per asset-clip, but any number of params inside it). When a piece also has a look,
        // a look's own clip XML is an opaque, user-uploaded fragment that may already carry its
        // own adjust-transform — so the look's asset-clip moves into a one-piece compound clip (a
        // <media>/<sequence> resource referenced by a <ref-clip>), with the combined
        // <adjust-transform> on the outer ref-clip instead. Liam's decision (3 Dec): the zoom
        // should still apply even when a look is set, not be skipped. Not checked against a real
        // Final Cut yet (macOS only, see mac-test-list.md); the crop's own position sign
        // convention is a further best-effort guess, flagged on positionParamXml itself.
        const zooms = input.project.zooms === false ? [] : punchInZooms(clip.captionWords!, kept);
        let offsetFrames = 0;
        const pieces = kept.map((r, i) => {
          // A kept range's start rounds down and its end up, so a kept word is never shaved by
          // frame rounding; never past the end of the media.
          const startFrame = secondsToFrames(r.start, tl.fps);
          const endFrame = Math.min(tlFrames, Math.max(startFrame + 1, Math.ceil((r.end * tl.fps.num) / tl.fps.den - 1e-6)));
          const segFrames = endFrame - startFrame;
          const segOffset = formatTime(offsetFrames, tl.fps);
          const segStart = formatTime(startFrame, tl.fps);
          const segDuration = formatTime(segFrames, tl.fps);
          offsetFrames += segFrames;
          // Times inside a clip are in that clip's own local time. An asset-clip's local time is the
          // source's (it begins at its `start`), but a ref-clip's begins at 0. So titles and
          // keyframes are placed from `base`: r.start on an asset-clip piece, 0 on a ref-clip one.
          const zoom = zooms.find((z) => z.start === r.start);
          const hasCrop = cropKeyframes.some((k) => k.t >= r.start && k.t < r.end);
          const isRef = Boolean((zoom || hasCrop) && lookClip);
          const base = isRef ? 0 : r.start;
          const segCaptionLines = allCaptions
            .filter((c) => c.start >= r.start && c.start < r.end)
            .map((c, ci) =>
              captionTitleXml(
                input.project!.captionStyle as CaptionStyle,
                { start: c.start - r.start + base, end: Math.min(c.end, r.end) - r.start + base, text: c.text, ...(c.speaker ? { speaker: c.speaker } : {}) },
                tl.fps,
                `cts-${assetId}-${i + 1}-${ci + 1}`,
              ),
            );
          if (hookText && i === 0) {
            const outSec = kept.reduce((sum, k) => sum + (k.end - k.start), 0);
            segCaptionLines.push(
              hookTitleXml(
                input.project!.captionStyle as CaptionStyle,
                hookText,
                formatTime(secondsToFrames(base, tl.fps), tl.fps),
                secondsToFrames(Math.min(HOOK_SECONDS, outSec), tl.fps),
                tl.fps,
                `cts-${assetId}-hook`,
              ),
            );
          }
          const segMarkers = markerLines((at) => at - r.start + base, r.start, r.end, i === kept.length - 1);
          const noteLine = i === 0 && projectNotes ? `\n              <note>${xmlEscape(noEmDash(projectNotes))}</note>` : "";
          const shift = base - r.start;
          const scaleParam = zoom ? scaleParamXml({ ...zoom, start: zoom.start + shift, end: zoom.end + shift }, r.end + shift, tl.fps) : "";
          const positionParam = hasCrop ? positionParamXml(cropKeyframes, r.start, r.end, m.width, m.height, fillScale, tl.fps, tl.height, base) : "";
          const transformBlock = transformXml([scaleParam, positionParam].filter(Boolean), Boolean(positionParam));
          if (isRef) {
            const mediaId = `comp-${assetId}-${i + 1}`;
            compoundMedia.push(
              `    <media id="${mediaId}" name="${name}">\n` +
                `      <sequence format="${tlFormat}" duration="${segDuration}">\n` +
                `        <spine>\n` +
                `          <asset-clip ref="${assetId}" offset="0s" name="${name}" start="${segStart}" ` +
                `duration="${segDuration}" tcFormat="NDF">\n${lookClip}\n          </asset-clip>\n` +
                `        </spine>\n` +
                `      </sequence>\n` +
                `    </media>`,
            );
            const body = `${noteLine}${transformBlock ? `\n${transformBlock}` : ""}${segCaptionLines.length ? `\n${segCaptionLines.join("\n")}` : ""}${segMarkers.length ? `\n${segMarkers.join("\n")}` : ""}`;
            return (
              `            <ref-clip ref="${mediaId}" offset="${segOffset}" name="${name}" ` +
              `duration="${segDuration}">${body}\n            </ref-clip>`
            );
          }
          const body = `${noteLine}${transformBlock ? `\n${transformBlock}` : ""}${lookHead ? `\n${lookHead}` : ""}${segCaptionLines.length ? `\n${segCaptionLines.join("\n")}` : ""}${segMarkers.length ? `\n${segMarkers.join("\n")}` : ""}${lookFilters ? `\n${lookFilters}` : ""}`;
          return (
            `            <asset-clip ref="${assetId}" offset="${segOffset}" name="${name}" start="${segStart}" ` +
            `duration="${segDuration}" tcFormat="NDF"` +
            (body ? `>${body}\n            </asset-clip>` : "/>")
          );
        });
        sequenceDuration = formatTime(offsetFrames, tl.fps);
        // Liam's own workflow (6 Dec): the cut source becomes ONE compound clip holding every cut back to back (zooms,
        // captions and markers inside it), and the project holds just that compound clip.
        const cutsId = `comp-cuts-${assetId}`;
        compoundMedia.push(
          `    <media id="${cutsId}" name="${name} cuts">\n` +
            `      <sequence format="${tlFormat}" duration="${sequenceDuration}"${seqAttrs}>\n` +
            `        <spine>\n${pieces.join("\n")}\n        </spine>\n` +
            `      </sequence>\n` +
            `    </media>`,
        );
        spineClips = `            <ref-clip ref="${cutsId}" offset="0s" name="${name}" duration="${sequenceDuration}"/>`;
      }

      const seq = seqAttrs;
      projectItems.push(
        [
          `      <project name="${attrText(projectNames[index])}">`,
          `        <sequence format="${tlFormat}" duration="${sequenceDuration}"${seq}>`,
          // The video's name, so the video's smart collection finds this project (layouts A and C).
          ...(folders && videoOf.has(index) ? [`          <note>${xmlEscape(keywordText(videoOf.get(index) as string))}</note>`] : []),
          `          <spine>`,
          spineClips,
          `          </spine>`,
          `        </sequence>`,
          `      </project>`,
        ].join("\n"),
      );
    }
  });

  const collections = [...new Set(input.clips.map((c) => (c.keyword ?? "").trim()).filter(Boolean))].map(
    (k) => `      <keyword-collection name="${attrText(k)}"/>`,
  );
  const events: string[] = layout
    ? laidOutEvents({
        layout,
        eventName: input.eventName,
        groups,
        clips: input.clips,
        mediaItems,
        projectItems,
        projectNames,
      })
    : legacyEvents(input.eventName, input.project?.eventName ?? "", mediaItems, projectItems, !!input.project, collections);

  const location = libraryLocation(input.library ?? "");
  // Apple's import shape: import-options first (the DTD requires it before
  // resources), then resources, then bare events. If nothing exists at the
  // location Final Cut creates a library there, so callers check it first.
  // The DTD lists format and asset under one <resources>; formats first so each
  // asset's format reference resolves in document order.
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!DOCTYPE fcpxml>`,
    ``,
    `<fcpxml version="${input.project?.look?.version ?? FCPXML_VERSION}">`,
    ...(location
      ? [
          `  <import-options>`,
          `    <option key="library location" value="${xmlEscape(location)}"/>`,
          `  </import-options>`,
        ]
      : []),
    `  <resources>`,
    ...formats.map((f) => f.xml),
    ...assets,
    ...compoundMedia,
    ...(input.project?.look?.effects ?? []),
    ...(captionStyleUsed && input.project?.captionStyle ? [input.project.captionStyle.effect] : []),
    `  </resources>`,
    ...events.map((l) => l.slice(2)),
    `</fcpxml>`,
    ``,
  ].join("\n");
}

/** A filename for the document: event name made safe, with the extension. */
export function fcpxmlFilename(eventName: string, clipId?: string): string {
  const clean = (t: string) =>
    noEmDash(t)
      .replace(/[\\/:*?"<>|\u0000-\u001F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^\.+/, "");
  const MAX = 80;
  const clip = clipId ? clean(clipId).slice(0, MAX) : "";
  // The clip's name is the part that tells two documents apart, so it is what survives the cut: the Event name
  // gives way, never the clip (a long Event name used to push every clip's name off the end).
  const event = clean(eventName).slice(0, clip ? Math.max(0, MAX - clip.length - 1) : MAX).trim();
  const safe = [event, clip].filter(Boolean).join(" ").trim();
  return `${safe || "Clips"}.fcpxml`;
}

// ---------------------------------------------------------------------------
// Session batch: probe every file, then emit ONE document
// ---------------------------------------------------------------------------

export interface SessionClip {
  id: string;
  label?: string;
  path: string;
  segments: FcpSegment[];
  sourceUrl?: string;
  /** Exact project name for this clip, overriding the campaign pattern. */
  projectName?: string;
  /** The source video's title (its folder or event in the layouts that group by video). */
  sourceTitle?: string;
  /** When the clip was cut, ms since 1970 (its day in the per-day layout). */
  cutAt?: number;
  /** Keyword and keyword collection this clip gets in the event (see `importLayout`). */
  keyword?: string;
  /** Set on a dub: the id of the clip (the original) whose project holds it. */
  parentId?: string;
  /** See `FcpClip.captionWords`: this clip's own words, timed from its own finished-file start. */
  captionWords?: CaptionWord[];
  /** See `FcpClip.verticalCropKeyframes`: this clip's own face-crop track. */
  verticalCropKeyframes?: CropKeyframe[];
  /**
   * Auto-edit phase 1 item 5d: true when `path` is a BAKED file (pauses cut and/or captions
   * burned into the bytes) rather than the plain joined clip. "Send to an editor" must never
   * hand Final Cut a baked file as if it were raw media — it rebuilds the uncut version fresh
   * from `sourceUrl`/`segments`/`format`/`quality`/`audioLanguage` instead (handoffRebuild.ts).
   * Liam's decision (2 Dec): only the baked file is ever saved, so there is no "original" to
   * reuse — a rebuild is the only way to get FCPXML-editable pieces for this clip.
   */
  autoEdited?: boolean;
  /** Needed only to rebuild an auto-edited clip's uncut version (see `autoEdited`). */
  format?: string;
  quality?: string;
  audioLanguage?: string;
  /**
   * Item 6: this clip was cut with the campaign's vertical crop on, baked or not (a clip cut
   * straight to Final Cut is not baked, and is the one that needs it). It says whether
   * EditorHandoff.tsx should ask the engine (via the `editor:faceTrack` IPC bridge) for this
   * clip's own crop track against the plain file, not whether `verticalCropKeyframes` is already filled in.
   */
  vertical?: boolean;
  /**
   * The exact ranges the delivered file was actually joined from (`segments` may be the
   * unpadded marked ranges instead — see `cutClip`'s own padding). Rebuilding from anything
   * else would hand the editor different footage than what was clipped. Falls back to
   * `segments` when absent (true for a banked clip, which pads nothing).
   */
  downloadSegments?: FcpSegment[];
  /**
   * Script cuts: where each section sits in the joined file and the words it should hold (empty
   * script: keep as marked). Set when any section was imported with a script; EditorHandoff turns
   * it into `keptRanges`, `captionWords` and `markers` once Whisper has timed the file.
   */
  scriptSections?: { spanStart: number; spanEnd: number; script: string }[];
  /** See `FcpClip.keptRanges` and `FcpClip.markers`. */
  keptRanges?: { start: number; end: number }[];
  markers?: { at: number; text: string }[];
  /** See `FcpClip.speakers` and `FcpClip.hook`. */
  speakers?: SpeakerSpan[];
  hook?: string;
}

export interface SessionResult {
  xml: string;
  filename: string;
  included: number;
  /** Project names in the document, in clip order; empty when none were created. */
  projectNames: string[];
  /** Clips left out, each with the plain-words reason. Never silent. */
  skipped: { id: string; reason: string }[];
}

/**
 * Probe each finished file and build one document for the whole session. A clip
 * whose file cannot be probed is reported and left out; it never aborts the
 * rest. `probe` is injected so this stays free of Electron.
 */
export async function buildSessionFcpxml(
  clips: SessionClip[],
  eventName: string,
  probe: (path: string) => Promise<RawProbe>,
  options: {
    library?: string;
    project?: FcpxmlProject;
    /** How events and folders are laid out; see FcpLayout. Omitted: one event named `eventName`. */
    layout?: FcpLayout;
    /**
     * Required when `library` is set. Final Cut CREATES a library when nothing
     * exists at the location, so a typo would silently spawn a stray one; the
     * build is refused instead. Receives the local path of the .fcpbundle.
     */
    libraryExists?: (localPath: string) => Promise<boolean>;
  } = {},
): Promise<SessionResult> {
  const libraryText = (options.library ?? "").trim();
  if (libraryText) {
    const local = libraryPath(libraryText); // throws on a relative path
    if (!options.libraryExists) {
      throw new Error("The library could not be checked, so nothing was sent. Clear the Library field or use the desktop app.");
    }
    if (!(await options.libraryExists(local))) {
      throw new Error(
        `There is no library at ${local}. Final Cut would create a new one there, so nothing was sent. Check the path, or clear the Library field.`,
      );
    }
  }
  const ready: FcpClip[] = [];
  const skipped: SessionResult["skipped"] = [];
  const dropped = new Set<string>();
  for (const clip of clips) {
    if (clip.parentId && dropped.has(clip.parentId)) {
      dropped.add(clip.id);
      skipped.push({ id: clip.id, reason: "Its clip could not be sent, so this language was left out too." });
      continue;
    }
    try {
      const media = parseProbe(await probe(clip.path));
      const candidate: FcpClip = { ...clip, media };
      // Building the clip alone surfaces anything that makes it unusable (shorter than a
      // frame of the file or of the timeline). That is this clip's problem, not the batch's.
      buildFcpxml({ eventName, clips: [candidate], project: options.project, layout: options.layout });
      ready.push(candidate);
    } catch (err) {
      dropped.add(clip.id);
      skipped.push({
        id: clip.id,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }
  if (ready.length === 0) {
    const why = skipped[0]?.reason ?? "There are no clips to export";
    throw new Error(why);
  }
  // Clips that stand on their own: a dub rides inside its clip's project and is not counted or named again.
  const owners = ready.filter((c) => !(c.parentId && ready.some((p) => p.id === c.parentId)));
  return {
    xml: buildFcpxml({ eventName, clips: ready, library: options.library, project: options.project, layout: options.layout }),
    // One clip per document is named for the clip, so a later send never overwrites an earlier file.
    filename: fcpxmlFilename(options.layout ? eventName.trim() || DEFAULT_EXPORT_EVENT : eventName, owners.length === 1 ? owners[0].id : undefined),
    included: owners.length,
    projectNames: options.project ? projectNamesFor(ready, options.project).filter(Boolean) : [],
    skipped,
  };
}
