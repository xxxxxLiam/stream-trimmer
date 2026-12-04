/**
 * File: burnCaptionStyle.ts
 * Path: src/renderer/src/shared/utils/burnCaptionStyle.ts
 * Description: Auto-edit phase 1 item 5: Clipr's own caption style, for burning captions
 *   directly into the finished MP4 (as opposed to captionLook.ts, which is the Final Cut
 *   side — the user's own uploaded Motion title, re-embedded into FCPXML). "Glow Caption"
 *   is Liam's agency's own style, numbers taken from his Motion template (Design board
 *   03.8.4, 3 Dec): Avenir Next Condensed Medium, white text, a black glow, a translucent
 *   black outline, a soft black drop shadow, a quick pop and a quick fade in. More agency
 *   styles come later; this is the first.
 */

/** 0-1. 0 is fully transparent, 1 is fully opaque — the usual CSS/UI sense, not ASS's inverted alpha. */
export interface BurnCaptionStyle {
  id: string;
  name: string;
  fontFamily: string;
  /** "#RRGGBB" */
  fontColor: string;
  /** Font size (ASS script pixels, at this style's own canvas) before/after the pop. */
  fontSizeBase: number;
  fontSizePop: number;
  /** How long the pop from base to pop size takes. */
  popDurationSec: number;
  glow: {
    /** "#RRGGBB" */
    color: string;
    scaleX: number;
    scaleY: number;
    blur: number;
    offsetX: number;
    offsetY: number;
  };
  outline: {
    color: string;
    opacity: number;
    width: number;
    blur: number;
  };
  shadow: {
    color: string;
    blur: number;
    distance: number;
  };
  /** Fades from `from` to `to` opacity over `durationSec` at the start of each caption. */
  fadeIn: { from: number; to: number; durationSec: number };
  /** Upper-cases every caption before burning it in (Motion's own "All Caps" style parameter). */
  allCaps?: boolean;
  /** A plate behind the caption text (Motion's own "Background" layer/shape, when a template has
   * one and it isn't switched off). Burned in as a simple opaque box fit to the text (ASS
   * `BorderStyle: 3`) — Motion's own box padding/corner-roundness/auto-fit math is not decodable
   * from raw XML without rendering the template, so only the fill colour and opacity are kept. */
  background?: { color: string; opacity: number };
}

/**
 * Liam's agency's "Glow Caption" (Design board 03.8.4, 3 Dec): size 85 popping to 90 over
 * ~0.17s, centred, black glow (scale 1.5x1.2, blur 10, offset 4.7/-4.2), black outline at
 * 30% (width 20, blur 40), black drop shadow (blur 10, distance 0), opacity 50% to 100%
 * over 0.1s. The canvas is the project's own 1080x1920 timeline, not part of the style.
 */
export const GLOW_CAPTION_STYLE: BurnCaptionStyle = {
  id: "glow-caption",
  name: "Glow Caption",
  fontFamily: "Avenir Next Condensed Medium",
  fontColor: "#FFFFFF",
  fontSizeBase: 85,
  fontSizePop: 90,
  popDurationSec: 0.17,
  glow: { color: "#000000", scaleX: 1.5, scaleY: 1.2, blur: 10, offsetX: 4.7, offsetY: -4.2 },
  outline: { color: "#000000", opacity: 0.3, width: 20, blur: 40 },
  shadow: { color: "#000000", blur: 10, distance: 0 },
  fadeIn: { from: 0.5, to: 1, durationSec: 0.1 },
};

/**
 * "Purple Caption" (built in, 4 Dec): bold condensed caps text in a solid purple/magenta fill,
 * no outline/glow/shadow — read off a Motion template a user uploaded, via motiCaptionStyle.ts's
 * generic .moti reader, so the same reader a user's own uploaded template goes through. Font
 * (Avenir Next Condensed Bold), size scale (100 vs Motion's own default of 48) and fill colour
 * (RGB 0.477/0.239/0.534 -> #7A3D88) are read straight off the file; base/pop size and fade match
 * Glow Caption's own numbers (same canvas convention) since Motion's internal units don't map
 * onto these pixels without rendering the template, which nothing in this app can do — flagged
 * here, not guessed silently. Named for how it looks, the same way "Glow Caption" is.
 *
 * Liam, 4 Dec: "Purple caption isn't [a look] because it's just purple. It's because there's the
 * background added to it as well." He's right — the real template has its own `<layer
 * name="Background">`, a rounded-rect shape auto-sized and positioned behind the text layer (its
 * own "Align To Text"/"Link Width/Height to Text" behaviours), not switched off. Its fill colour
 * (white, RGB 1/1/1, Motion's own default — "Green" is omitted in the raw XML, which Motion's own
 * convention means "use this channel's sibling default", confirmed against the Red/Blue channels
 * it DOES write) is read the same way the text's own Face colour is. Its exact box padding and
 * corner roundness are not: like outline/glow/shadow, Motion's own auto-fit rig maps onto pixels
 * only once the template is actually rendered, which this app can't do — so the burned-in box is
 * a plain opaque rectangle fit tight to the text (ASS `BorderStyle: 3`), not Motion's own rounded,
 * padded one. See motiCaptionStyle.ts's header for the full reasoning.
 */
export const PURPLE_CAPTION_STYLE: BurnCaptionStyle = {
  id: "purple-caption",
  name: "Purple Caption",
  fontFamily: "Avenir Next Condensed Bold",
  fontColor: "#7A3D88",
  fontSizeBase: 85,
  fontSizePop: 85,
  popDurationSec: 0,
  allCaps: true,
  glow: { color: "#7A3D88", scaleX: 1, scaleY: 1, blur: 0, offsetX: 0, offsetY: 0 },
  outline: { color: "#7A3D88", opacity: 0, width: 0, blur: 0 },
  shadow: { color: "#7A3D88", blur: 0, distance: 0 },
  fadeIn: { from: 1, to: 1, durationSec: 0 },
  background: { color: "#FFFFFF", opacity: 1 },
};

/** Narrow runtime check for a value crossing an IPC boundary claiming to be a BurnCaptionStyle. */
export function isBurnCaptionStyle(v: unknown): v is BurnCaptionStyle {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  const isNumTriplet = (o: unknown, keys: string[]) =>
    !!o && typeof o === "object" && keys.every((k) => typeof (o as Record<string, unknown>)[k] === "number");
  return (
    typeof s.id === "string" &&
    typeof s.name === "string" &&
    typeof s.fontFamily === "string" &&
    typeof s.fontColor === "string" &&
    typeof s.fontSizeBase === "number" &&
    typeof s.fontSizePop === "number" &&
    typeof s.popDurationSec === "number" &&
    isNumTriplet(s.glow, ["scaleX", "scaleY", "blur", "offsetX", "offsetY"]) &&
    typeof (s.glow as Record<string, unknown>)?.color === "string" &&
    isNumTriplet(s.outline, ["opacity", "width", "blur"]) &&
    typeof (s.outline as Record<string, unknown>)?.color === "string" &&
    isNumTriplet(s.shadow, ["blur", "distance"]) &&
    typeof (s.shadow as Record<string, unknown>)?.color === "string" &&
    isNumTriplet(s.fadeIn, ["from", "to", "durationSec"]) &&
    (s.background === undefined ||
      (typeof s.background === "object" &&
        typeof (s.background as Record<string, unknown>).color === "string" &&
        typeof (s.background as Record<string, unknown>).opacity === "number"))
  );
}
