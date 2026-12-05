/**
 * File: fcpxmlCaptions.ts
 * Path: src/common/utils/fcpxmlCaptions.ts
 * Description: A single-clip FCPXML of connected caption titles for "Auto-caption a video for
 *   Final Cut…" (Liam, 4 Dec: "I already have a project open for it... I don't want to re-edit
 *   the video again"). Writes one event/project/sequence/spine holding the picked video's whole
 *   length as one asset-clip, with one connected <title> per caption in the user's own uploaded
 *   Final Cut caption style (captionLook.ts's CaptionStyle) — never a fabricated style.
 *
 *   This deliberately duplicates the small, pure time/XML/caption-title helpers already in
 *   `src/renderer/src/shared/utils/fcpxml.ts` (Rational, formatTime, xmlEscape, captionTitleXml,
 *   ...) rather than importing them: main, preload and renderer never import each other (CLAUDE.md's
 *   process boundary), and this writer is built and called from the main process, right where the
 *   whisper timing and the picked video's own ffmpeg probe already happen. `fcpxml.ts` itself is
 *   also far larger than this needs (multi-clip layouts, pause cuts, punch-in zooms, vertical-crop
 *   keyframes, dub tracks — all keyed to Clipr's own "clip" concept, not an arbitrary picked video),
 *   so a second, narrower writer here is more honest than stretching that one to fit or moving its
 *   whole 1470 lines into common for one caller. The DTD-level pieces that must still agree with it
 *   (title's `ref IDREF #REQUIRED`, resource ordering, the <text-style-def> reinsertion rule) are
 *   copied verbatim, with the same reasoning kept in each function's comment.
 */
import type { Caption } from "./captionSplit";
import type { CaptionStyle } from "./captionLook";
import { isBurnCaptionStyle, type BurnCaptionStyle } from "./burnCaptionStyle";

// ---------------------------------------------------------------------------
// Rational time (copied from fcpxml.ts — see its own header for why)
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
  const scale = 1000;
  return reduce({ num: Math.round(n * scale), den: scale });
}

const NTSC_RATES: Rational[] = [
  { num: 24000, den: 1001 },
  { num: 30000, den: 1001 },
  { num: 48000, den: 1001 },
  { num: 60000, den: 1001 },
  { num: 120000, den: 1001 },
];

export function snapFrameRate(rate: Rational): Rational {
  const value = rate.num / rate.den;
  for (const ntsc of NTSC_RATES) {
    if (Math.abs(value - ntsc.num / ntsc.den) < 0.01) return ntsc;
  }
  return reduce(rate);
}

export function formatTime(frames: number, fps: Rational): string {
  if (!Number.isInteger(frames) || frames < 0) {
    throw new RangeError(`frame count must be a whole number, got ${frames}`);
  }
  if (frames === 0) return "0s";
  return `${frames * fps.den}/${fps.num}s`;
}

export function secondsToFrames(seconds: number, fps: Rational): number {
  return Math.max(0, Math.floor((seconds * fps.num) / fps.den + 1e-6));
}

// ---------------------------------------------------------------------------
// Probing: ffmpeg -i text only (ffprobe is not one of Clipr's bundled binaries)
// ---------------------------------------------------------------------------

export interface MediaInfo {
  width: number;
  height: number;
  fps: Rational;
  durationSec: number;
  hasAudio: boolean;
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

function isQuarterTurn(deg: number): boolean {
  const d = ((Math.round(deg) % 180) + 180) % 180;
  return d === 90;
}

/** Parse the stream summary `ffmpeg -i` prints to stderr. Same rules as fcpxml.ts's own
 * parseFfmpegInfo: a frame rate is only accepted when it's a whole number or a standard NTSC
 * rate (ffmpeg rounds "29.97 fps" in its text output, so anything else can't be read exactly). */
export function parseFfmpegInfo(stderr: string): MediaInfo {
  const text = String(stderr);
  const dur = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(text);
  if (!dur) throw new ProbeError("ffmpeg did not report a duration for this file");
  const durationSec = Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]);

  const videoLine = text.split("\n").find((l) => /Stream #.*Video:/.test(l) && !/attached pic/.test(l));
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
    throw new ProbeError(`The frame rate (${fpsMatch[1]} fps) cannot be read exactly without ffprobe`);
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
  return { width, height, fps, durationSec, hasAudio: Boolean(audioLine), audioRate, audioChannels };
}

// ---------------------------------------------------------------------------
// XML helpers (copied from fcpxml.ts)
// ---------------------------------------------------------------------------

function stripInvalidXml(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
}

export function xmlEscape(text: string): string {
  return stripInvalidXml(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function noEmDash(text: string): string {
  return text.replace(/\s*—\s*/g, " - ");
}

function attrText(text: string): string {
  return xmlEscape(noEmDash(text).replace(/\s+/g, " ").trim());
}

/** Absolute path to a file:// URL (copied from fcpxml.ts's own fileUrl). */
export function fileUrl(absPath: string): string {
  const win = /^[A-Za-z]:[\\/]/.exec(absPath);
  const unix = absPath.startsWith("/");
  if (!win && !unix) throw new Error(`Cannot make a file URL from a relative path: ${absPath}`);
  const p = absPath.replace(/\\/g, "/");
  const encoded = p
    .split("/")
    .map((seg, i) =>
      win && i === 0 ? seg : encodeURIComponent(seg).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()),
    )
    .join("/");
  return win ? `file:///${encoded}` : `file://${encoded}`;
}

// ---------------------------------------------------------------------------
// Captions: the user's own real uploaded Final Cut style, never fabricated
// ---------------------------------------------------------------------------

function captionEffectName(effect: string): string {
  return /\sname="([^"]*)"/.exec(effect)?.[1]?.trim() || "Caption";
}

/** Same reinsertion rule as fcpxml.ts's withCaptionText — see that file's comment for why. */
function withCaptionText(title: string, text: string, uniqueId: string): string {
  const tsId = /<text-style-def\b[^>]*\sid="([^"]+)"/.exec(title)?.[1];
  const renamed = tsId ? title.replace(new RegExp(`\\sid="${tsId}"`), ` id="${uniqueId}"`) : title;
  const at = renamed.indexOf("<text-style-def");
  const textEl = tsId ? `  <text>\n    <text-style ref="${uniqueId}">${xmlEscape(text)}</text-style>\n  </text>\n` : "";
  return at < 0 ? `${renamed}\n${textEl}` : `${renamed.slice(0, at)}${textEl}${renamed.slice(at)}`;
}

function captionTitleXml(style: CaptionStyle, caption: Caption, fps: Rational, uniqueId: string): string {
  const startFrames = secondsToFrames(caption.start, fps);
  const durFrames = Math.max(1, secondsToFrames(caption.end - caption.start, fps));
  const name = attrText(`${caption.text} - ${captionEffectName(style.effect)}`);
  const roleAttr = style.role ? ` role="${attrText(style.role)}"` : "";
  return (
    `              <title ref="cfx1" lane="${attrText(style.lane || "1")}" offset="${formatTime(startFrames, fps)}" ` +
    `name="${name}" start="3600s" duration="${formatTime(durFrames, fps)}"${roleAttr}>\n` +
    `${withCaptionText(style.title, caption.text, uniqueId)}` +
    `              </title>`
  );
}

// ---------------------------------------------------------------------------
// The document
// ---------------------------------------------------------------------------

/** The widest-compatible FCPXML version Final Cut reads; unrelated to style.version, which is
 * just where the uploaded caption style itself came from. */
export const FCPXML_VERSION = "1.10";

export interface FinalCutCaptionsInput {
  /** Absolute path to the picked video (becomes the one asset). */
  sourcePath: string;
  media: MediaInfo;
  captions: readonly Caption[];
  /** The user's own uploaded Final Cut caption style — real effect/title XML, never fabricated. */
  style: CaptionStyle;
}

/** Shared resources/event/project/sequence/spine wrapper for both the real-style writer below and
 * the built-in-style one further down — the only difference between them is the `<effect>` resource
 * and how each `<title>` is built, never this envelope. */
function renderFcpxmlDocument(sourcePath: string, m: MediaInfo, effectXml: string, titles: string[]): string {
  const frameDuration = formatTime(1, m.fps);
  const frames = secondsToFrames(m.durationSec, m.fps);
  if (frames < 1) throw new Error("This video is shorter than one frame.");
  const duration = formatTime(frames, m.fps);
  const baseName = sourcePath.replace(/[/\\]+$/, "").split(/[/\\]/).pop() || sourcePath;
  const name = attrText(baseName);

  const audioAttrs = m.hasAudio
    ? ` hasAudio="1" audioSources="1"` + (m.audioChannels ? ` audioChannels="${m.audioChannels}"` : "") + (m.audioRate ? ` audioRate="${m.audioRate}"` : "")
    : "";
  const seqAttrs = ` tcStart="0s" tcFormat="NDF"` + (m.audioChannels ? ` audioLayout="${m.audioChannels === 1 ? "mono" : "stereo"}"` : "") + (m.audioRate ? ` audioRate="${m.audioRate}"` : "");

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!DOCTYPE fcpxml>`,
    ``,
    `<fcpxml version="${FCPXML_VERSION}">`,
    `  <resources>`,
    `    <format id="r1" frameDuration="${frameDuration}" width="${m.width}" height="${m.height}" colorSpace="1-1-1 (Rec. 709)"/>`,
    `    <asset id="a1" name="${name}" start="0s" duration="${duration}" hasVideo="1" format="r1"${audioAttrs}>`,
    `      <media-rep kind="original-media" src="${xmlEscape(fileUrl(sourcePath))}"/>`,
    `    </asset>`,
    effectXml,
    `  </resources>`,
    `  <event name="${name}">`,
    `    <project name="${name}">`,
    `      <sequence format="r1" duration="${duration}"${seqAttrs}>`,
    `        <spine>`,
    `          <asset-clip ref="a1" offset="0s" name="${name}" start="0s" duration="${duration}" format="r1" tcFormat="NDF"${titles.length ? ">" : "/>"}`,
    ...(titles.length ? [...titles, `          </asset-clip>`] : []),
    `        </spine>`,
    `      </sequence>`,
    `    </project>`,
    `  </event>`,
    `</fcpxml>`,
    ``,
  ].join("\n");
}

/** One asset-clip spanning the whole video, with one connected <title> per caption, in the
 * user's own real Final Cut caption style. The event/project both take the video's own file
 * name, so Liam can tell at a glance which project goes with which Final Cut timeline. */
export function buildFinalCutCaptionsFcpxml(input: FinalCutCaptionsInput): string {
  const { media: m, captions, style } = input;
  const titles = captions.map((c, i) => captionTitleXml(style, c, m.fps, `cts-a1-${i + 1}`));
  return renderFcpxmlDocument(input.sourcePath, m, style.effect, titles);
}

// ---------------------------------------------------------------------------
// Captions: built-in looks (Glow/Purple Caption) and .moti-sourced styles — an ASSUMED Final
// Cut title reference, never a real one read off an export. See BuiltInTitleSource's own doc.
// ---------------------------------------------------------------------------

/**
 * How to reference a Final Cut title for a style that carries only burn-in parameters
 * (`BurnCaptionStyle`), never real Final Cut title XML of its own:
 *
 * - `"glow"`: Glow Caption, Clipr's one real shipped built-in look. Liam sent a genuine Final Cut
 *   export using it (4 Dec, Info.fcpxml) — `GLOW_EFFECT_UID`/`GLOW_EFFECT_SRC` below are copied
 *   verbatim from that real file's own `<effect>` resource, not guessed. This is the only kind here
 *   backed by an actual real export rather than an assumption.
 * - `"moti"`: the style came from a real `.moti` Motion title template a user uploaded (not Clipr's
 *   own Glow/Purple built-ins — Liam, 4 Dec: "I don't want to have the purple one built in... I'll
 *   add my own custom purple... motion template" — so Purple Caption no longer gets a synthesized
 *   Final Cut title at all; selecting it with no real uploaded export just writes the .srt). The
 *   `<effect>` resource this writes points at where Final Cut expects an INSTALLED Motion template
 *   to live (`~/Titles.localized/<name>.localized/<name>.moti`, Final Cut's own real convention,
 *   confirmed against Info.fcpxml's own Glow Caption effect uid shape) on the user's own Mac —
 *   **this is an assumption, not a guarantee**: Clipr has no way to check whether that exact file
 *   has actually been installed there. If it hasn't, Final Cut shows the title as missing/offline
 *   (its text and timing are unaffected — only the look is). The title's own `<text-style-def>` is
 *   still written from the style's real numbers (see `builtInTextStyleAttrs`), so the caption reads
 *   correctly even if the template itself is offline.
 * - `"basic"`: a narrow fallback for a saved `.moti` style that lost its own file name (saved before
 *   file names were kept) — falls back to Final Cut's own built-in "Basic Title" effect
 *   (`BASIC_TITLE_UID` — this is the best current information on its real uid, not independently
 *   verified against a real Final Cut install), with the style's own font/colour/size/outline/glow/
 *   background set as Basic Title's own text-style parameters. Basic Title ships with every copy of
 *   Final Cut, so this one never depends on anything being installed.
 */
export type BuiltInTitleSource =
  | { kind: "glow"; burnStyle: BurnCaptionStyle }
  | { kind: "moti"; templateFileName: string; burnStyle: BurnCaptionStyle }
  | { kind: "basic"; burnStyle: BurnCaptionStyle };

/** Narrow runtime check for a value crossing an IPC boundary claiming to be a BuiltInTitleSource. */
export function isBuiltInTitleSource(v: unknown): v is BuiltInTitleSource {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  if (!isBurnCaptionStyle(s.burnStyle)) return false;
  if (s.kind === "basic" || s.kind === "glow") return true;
  return s.kind === "moti" && typeof s.templateFileName === "string" && s.templateFileName.length > 0;
}

/** "#RRGGBB" -> "r g b a" in Final Cut's own 0-1-per-channel text-style attribute shape (see the
 * real sample in captionLook.fixture.ts: `fontColor="0 0.811938 1 1"`). */
function hexToFcpColor(hex: string, alpha = 1): string {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return `1 1 1 ${alpha}`;
  const c = (h: string) => (parseInt(h, 16) / 255).toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
  return `${c(m[1])} ${c(m[2])} ${c(m[3])} ${alpha}`;
}

/** Final Cut's own real, stable uid for the built-in "Basic Title" generator — what most fcpxml
 * caption tools emit for it (confirmed against real-world fcpxml samples, not guessed from this
 * sandbox). Ships with every copy of Final Cut, so this never depends on anything being installed. */
const BASIC_TITLE_UID = ".../Titles.localized/Bumper:Opener.localized/Basic Title.localized/Basic Title.moti";

/** Glow Caption's own real `<effect>` resource, copied verbatim from Liam's actual Final Cut export
 * (Info.fcpxml, 4 Dec) — not guessed. `src` is the real, absolute, sandboxed install path Final Cut
 * itself wrote (Clipr is built for Liam's one Mac only, per CLAUDE.md, so this is safe to hardcode). */
const GLOW_EFFECT_UID = "~/Titles.localized/Subtitles.localized/Glow Caption/Glow Caption.moti";
const GLOW_EFFECT_SRC =
  "file:///Users/liam/Library/Containers/com.apple.FinalCutApp/Data/Movies/Motion%20Templates.localized/Titles.localized/Subtitles.localized/Glow%20Caption/Glow%20Caption.moti";

function builtInEffectXml(source: BuiltInTitleSource): string {
  if (source.kind === "glow") {
    return `    <effect id="cfx1" name="Glow Caption" uid="${attrText(GLOW_EFFECT_UID)}" src="${attrText(GLOW_EFFECT_SRC)}"/>`;
  }
  if (source.kind === "moti") {
    const base = source.templateFileName.replace(/\.moti$/i, "");
    const uid = `~/Titles.localized/${base}.localized/${base}.moti`;
    return `    <effect id="cfx1" name="${attrText(base)}" uid="${attrText(uid)}"/>`;
  }
  return `    <effect id="cfx1" name="Basic Title" uid="${BASIC_TITLE_UID}"/>`;
}

/**
 * A built-in look as the same `CaptionStyle` shape an uploaded export gives, so the project
 * writer (`buildFcpxml`) can place it like any other style: `effect` is the `<effect id="cfx1">`
 * resource and `title` the text-style definition it reinserts each caption's words into.
 * Everything the effect's reference does and does not verify is on `BuiltInTitleSource`.
 */
export function builtInCaptionStyle(source: BuiltInTitleSource): CaptionStyle {
  return {
    version: FCPXML_VERSION,
    effect: builtInEffectXml(source).trim(),
    title: `                <text-style-def id="cts-builtin">\n                  <text-style ${builtInTextStyleAttrs(source.burnStyle)}/>\n                </text-style-def>\n`,
    role: "",
    lane: "1",
    found: [builtInEffectName(source)],
  };
}

function builtInEffectName(source: BuiltInTitleSource): string {
  if (source.kind === "glow") return "Glow Caption";
  return source.kind === "moti" ? source.templateFileName.replace(/\.moti$/i, "") : "Basic Title";
}

/** Builds the `<text-style>` attribute string from a `BurnCaptionStyle`'s own real numbers, using
 * the same attributes a real Final Cut export uses for this (see captionLook.fixture.ts's own
 * GLOW_CAPTION_TITLE sample: strokeColor/strokeWidth for an outline, shadowColor/shadowBlurRadius
 * for a halo-style glow — that real sample is itself built exactly this way). The outline's and
 * glow's own pixel numbers are burn-in canvas units, not Final Cut's title-canvas units, so this
 * carries them over directly rather than inventing an exact conversion — same approximation this
 * app already documents for the burned-in render and the in-app preview. */
function builtInTextStyleAttrs(burnStyle: BurnCaptionStyle): string {
  const parts = [
    `font="${attrText(burnStyle.fontFamily)}"`,
    `fontSize="${burnStyle.fontSizeBase}"`,
    `fontColor="${hexToFcpColor(burnStyle.fontColor)}"`,
  ];
  if (burnStyle.outline.opacity > 0 && burnStyle.outline.width > 0) {
    parts.push(`strokeColor="${hexToFcpColor(burnStyle.outline.color, burnStyle.outline.opacity)}"`, `strokeWidth="${-Math.abs(burnStyle.outline.width)}"`);
  }
  if (burnStyle.glow.blur > 0) {
    parts.push(`shadowColor="${hexToFcpColor(burnStyle.glow.color)}"`, `shadowBlurRadius="${burnStyle.glow.blur}"`);
  } else if (burnStyle.shadow.blur > 0 || burnStyle.shadow.distance > 0) {
    parts.push(`shadowColor="${hexToFcpColor(burnStyle.shadow.color)}"`, `shadowBlurRadius="${burnStyle.shadow.blur}"`, `shadowOffset="0 ${burnStyle.shadow.distance}"`);
  }
  if (burnStyle.background) {
    parts.push(`backgroundColor="${hexToFcpColor(burnStyle.background.color, burnStyle.background.opacity)}"`);
  }
  parts.push(`alignment="center"`);
  return parts.join(" ");
}

/** A `<title>` built entirely from a `BurnCaptionStyle`'s own font/colour/size — no kept real
 * `<text-style-def>` to reinsert into (unlike captionTitleXml above), so this writes its own,
 * following the same attribute shape Final Cut itself writes (see hexToFcpColor's own comment). */
function builtInTitleXml(source: BuiltInTitleSource, caption: Caption, fps: Rational, uniqueId: string): string {
  const { burnStyle } = source;
  const startFrames = secondsToFrames(caption.start, fps);
  const durFrames = Math.max(1, secondsToFrames(caption.end - caption.start, fps));
  const name = attrText(`${caption.text} - ${builtInEffectName(source)}`);
  const text = burnStyle.allCaps ? caption.text.toUpperCase() : caption.text;
  const textStyleAttrs = builtInTextStyleAttrs(burnStyle);
  return (
    `              <title ref="cfx1" lane="1" offset="${formatTime(startFrames, fps)}" ` +
    `name="${name}" start="3600s" duration="${formatTime(durFrames, fps)}">\n` +
    `                <text>\n                  <text-style ref="${uniqueId}">${xmlEscape(text)}</text-style>\n                </text>\n` +
    `                <text-style-def id="${uniqueId}">\n                  <text-style ${textStyleAttrs}/>\n                </text-style-def>\n` +
    `              </title>`
  );
}

export interface BuiltInCaptionsInput {
  /** Absolute path to the picked video (becomes the one asset). */
  sourcePath: string;
  media: MediaInfo;
  captions: readonly Caption[];
  /** How to reference the Final Cut title for this built-in or `.moti`-sourced look. */
  source: BuiltInTitleSource;
}

/** Same single-clip envelope as `buildFinalCutCaptionsFcpxml`, but for a style that has no real
 * Final Cut title XML of its own (a built-in look, or one read off a raw `.moti` file) — every
 * `<title>` here references an ASSUMED Final Cut effect (see `BuiltInTitleSource`'s own doc on
 * exactly what is and isn't verified). */
export function buildBuiltInCaptionsFcpxml(input: BuiltInCaptionsInput): string {
  const { media: m, captions, source } = input;
  const titles = captions.map((c, i) => builtInTitleXml(source, c, m.fps, `cts-a1-${i + 1}`));
  return renderFcpxmlDocument(input.sourcePath, m, builtInEffectXml(source), titles);
}
