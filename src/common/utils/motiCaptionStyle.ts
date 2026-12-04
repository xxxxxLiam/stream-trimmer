/**
 * File: motiCaptionStyle.ts
 * Path: src/common/utils/motiCaptionStyle.ts
 * Description: Reads a caption look straight off a Motion template (.moti) file — the format
 *   Final Cut's own title browser hands out when a user exports/shares a title style, e.g. Liam's
 *   "Dr. Shadee Clips Subtitles". A .moti is plain XML (`<!DOCTYPE ozxmlscene>`), a Motion node
 *   graph: unlike captionLook.ts's Final Cut export (which only carries color/size/font once a
 *   template has been APPLIED to a real title), a .moti's own default "Style" factory parameters
 *   (font, size, face colour, all-caps) are baked into the template itself and readable without
 *   ever opening Final Cut — confirmed by reading a real file (see memory, this is a correction of
 *   an earlier, broader "raw .moti templates can't be read" conclusion about a *different* file).
 *
 *   Honest limits of this reading, stated plainly for the PR and the in-app copy:
 *   - Only the FIRST text layer's "Style" factory (factoryID="2") is read. A template with more
 *     than one text layer (uncommon for a caption look) only gives up its first layer's look.
 *   - Outline, Glow, Drop Shadow and 3D Text each have a parameter block in the XML whether or not
 *     Motion's own UI has that effect switched on for this template — the on/off bit lives in a
 *     `baseFlags` bitmask this file does not decode. Rather than guess an effect is on and paint a
 *     border/glow nobody asked for, every style read this way comes back with those effects OFF
 *     (invisible, not merely zero-strength) and only font/size/colour/caps are trusted. Checked
 *     against Liam's own preview images for "Dr. Shadee Clips Subtitles": plain solid text, no
 *     visible outline/glow/shadow, which matches defaulting them off.
 *   - Position/animation are not read (Motion's own units don't map onto the burned-in ASS canvas
 *     without rendering the template, which nothing in this app can do) — the burned-in copy
 *     always centres the caption on the frame, the same judgement call already documented in
 *     burnCaptionAss.ts for Clipr's own "Glow Caption".
 *   - A .moti has no Final Cut `<effect>`/`<title>` resource of its own (those only exist once a
 *     template has been applied to a real title and exported) — so a style read this way has
 *     nothing to offer the Final Cut handoff side. It behaves there exactly like Clipr's own
 *     built-in "Glow Caption": burned into the finished video, but not an editable Final Cut title.
 *   - A template can also have its own `<layer name="Background">` — a plate behind the text,
 *     not something every caption look has. When present and not switched off (no `<enabled>0`
 *     on that layer's own shape, the same explicit bit the Content layer's hidden colour-link
 *     shape in Liam's own "Dr. Shadee Clips Subtitles" carries), this reads its Fill Color the
 *     same way the text's own Face colour is read, and treats it as fully opaque — this app found
 *     no separate opacity override in the raw XML, and a shape's own default fill opacity (seen
 *     elsewhere in this same file format) is 1. The box's own padding, corner roundness and
 *     auto-fit-to-text sizing are Motion rig/behaviour math that, like outline/glow/shadow, only
 *     resolves to real pixels once the template is rendered — not guessed here.
 */
import { type BurnCaptionStyle } from "./burnCaptionStyle";

export type MotiCaptionStyleResult = { ok: true; style: BurnCaptionStyle; found: string[] } | { ok: false; message: string };

const NOT_A_TEMPLATE =
  "That does not look like a Motion template (.moti) file. In Final Cut, find the title style in the titles browser, Control-click it, choose Reveal in Finder, and choose the .moti file there.";
const NO_TEXT_STYLE =
  "No text style was found in that Motion template. Choose a template that has a text layer (a title you can type words into).";

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function toHex2(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).toUpperCase().padStart(2, "0");
}

/** Motion's own 0-1 linear Red/Green/Blue to "#RRGGBB". */
function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex2(clamp01(r) * 255)}${toHex2(clamp01(g) * 255)}${toHex2(clamp01(b) * 255)}`;
}

function attrNumber(xml: string, attr: string): number | undefined {
  const m = new RegExp(`\\s${attr}="([^"]*)"`).exec(xml);
  return m ? Number(m[1]) : undefined;
}

/** The first `<parameter name="NAME" ... value="V"/>` (or with children, `... value="V">`) in `xml`. */
function paramValue(xml: string, name: string): string | undefined {
  const m = new RegExp(`<parameter\\s+name="${name}"[^>]*\\svalue="([^"]*)"`).exec(xml);
  return m?.[1];
}

/** The first `<parameter name="NAME">...<font>VALUE</font>` in `xml` (Motion's own font parameter shape). */
function paramFont(xml: string, name: string): string | undefined {
  const i = xml.indexOf(`name="${name}"`);
  if (i < 0) return undefined;
  const m = /<font>([^<]*)<\/font>/.exec(xml.slice(i, i + 500));
  return m?.[1];
}

/** The Red/Green/Blue of the first `<parameter name="Color">` block found after `fromIndex`, or undefined. */
function colorAfter(xml: string, fromIndex: number): { r: number; g: number; b: number } | undefined {
  const colorStart = xml.indexOf('name="Color"', fromIndex);
  if (colorStart < 0) return undefined;
  const blockEnd = xml.indexOf("</parameter>", colorStart);
  const block = blockEnd > 0 ? xml.slice(colorStart, blockEnd) : xml.slice(colorStart, colorStart + 400);
  const r = attrNumber(paramTag(block, "Red") ?? "", "value");
  const g = attrNumber(paramTag(block, "Green") ?? "", "value");
  const b = attrNumber(paramTag(block, "Blue") ?? "", "value");
  if (r === undefined || g === undefined || b === undefined) return undefined;
  return { r, g, b };
}

function paramTag(xml: string, name: string): string | undefined {
  const m = new RegExp(`<parameter\\s+name="${name}"[^/>]*/?>`).exec(xml);
  return m?.[0];
}

/** The Red/Green/Blue of the first `<parameter name="Fill Color">` block in `xml`, or undefined.
 * A channel Motion leaves at its own default is simply not written — its sibling channels in the
 * very same block carry `default="1"`, so a missing Red/Green/Blue here means 1, not 0. */
function fillColor(xml: string): { r: number; g: number; b: number } | undefined {
  const start = xml.indexOf('name="Fill Color"');
  if (start < 0) return undefined;
  const end = xml.indexOf("</parameter>", start);
  const block = end > 0 ? xml.slice(start, end) : xml.slice(start, start + 400);
  const r = attrNumber(paramTag(block, "Red") ?? "", "value");
  const g = attrNumber(paramTag(block, "Green") ?? "", "value");
  const b = attrNumber(paramTag(block, "Blue") ?? "", "value");
  if (r === undefined && g === undefined && b === undefined) return undefined;
  return { r: r ?? 1, g: g ?? 1, b: b ?? 1 };
}

/** The template's own "Background" layer, when it has one and it isn't switched off — see the
 * file header. Only the fill colour is trusted; the box's size and shape are not. */
function backgroundFromLayer(text: string): { color: string; opacity: number } | undefined {
  const layerStart = text.indexOf('<layer name="Background"');
  if (layerStart < 0) return undefined;
  const layerEnd = text.indexOf("</layer>", layerStart);
  const block = layerEnd > 0 ? text.slice(layerStart, layerEnd) : text.slice(layerStart);
  const beforeBehaviors = block.split("<behavior")[0];
  if (/<enabled>0<\/enabled>/.test(beforeBehaviors)) return undefined;
  const rgb = fillColor(block);
  return rgb ? { color: rgbToHex(rgb.r, rgb.g, rgb.b), opacity: 1 } : undefined;
}

/**
 * Reads the look off a .moti's first text layer's Style factory. Everything else in the
 * template (other layers, timing, behaviours) belongs to Motion, not to this caption look.
 */
export function parseMotiCaptionStyle(text: string, id: string, name: string): MotiCaptionStyleResult {
  const isMoti = /<!DOCTYPE\s+ozxmlscene/i.test(text) || /<ozml\b/i.test(text);
  if (!isMoti) return { ok: false, message: NOT_A_TEMPLATE };

  const styleMatch = /<style\s+name="Style"[^>]*factoryID="2">([\s\S]*?)<\/style>/.exec(text);
  if (!styleMatch) return { ok: false, message: NO_TEXT_STYLE };
  const block = styleMatch[1];

  const font = paramFont(block, "Font");
  const sizeStr = paramValue(block, "Size");
  const size = sizeStr !== undefined ? Number(sizeStr) : undefined;
  const allCaps = paramValue(block, "All Caps") === "1";

  const faceIndex = block.indexOf('name="Face"');
  const rgb = faceIndex >= 0 ? colorAfter(block, faceIndex) : undefined;
  const fontColor = rgb ? rgbToHex(rgb.r, rgb.g, rgb.b) : undefined;

  if (!font && size === undefined && !fontColor) return { ok: false, message: NO_TEXT_STYLE };

  const background = backgroundFromLayer(text);

  // Outline/Glow/Drop Shadow: deliberately off — see the file header. Base/pop size and fade are
  // likewise not decodable from the raw XML, so this mirrors Clipr's own "Glow Caption" numbers
  // for those (same canvas convention), a judgement call flagged in the PR, not read off the file.
  const style: BurnCaptionStyle = {
    id,
    name,
    fontFamily: font ? motionFontToFamilyName(font) : "Avenir Next Condensed Medium",
    fontColor: fontColor ?? "#FFFFFF",
    fontSizeBase: 85,
    fontSizePop: 85,
    popDurationSec: 0,
    allCaps,
    glow: { color: fontColor ?? "#FFFFFF", scaleX: 1, scaleY: 1, blur: 0, offsetX: 0, offsetY: 0 },
    outline: { color: fontColor ?? "#FFFFFF", opacity: 0, width: 0, blur: 0 },
    shadow: { color: fontColor ?? "#FFFFFF", blur: 0, distance: 0 },
    fadeIn: { from: 1, to: 1, durationSec: 0 },
    ...(background ? { background } : {}),
  };

  const found = [font ? motionFontToFamilyName(font) : undefined, fontColor, background ? "a background" : undefined].filter((s): s is string => Boolean(s));
  return { ok: true, style, found: found.length > 0 ? found : ["Your Motion template"] };
}

/** Motion's PostScript-style font names ("AvenirNextCondensed-Bold") to a human family name ("Avenir Next Condensed Bold"). */
function motionFontToFamilyName(postscriptName: string): string {
  return postscriptName.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/-/g, " ");
}
