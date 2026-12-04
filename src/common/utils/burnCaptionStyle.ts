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
