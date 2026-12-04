/**
 * File: captionPreviewStyle.ts
 * Path: src/renderer/src/features/captions/utils/captionPreviewStyle.ts
 * Description: What a style card's own preview text should actually look like — Liam, 4 Dec, on his
 *   screenshot: every card showed the same plain white text with a generic shadow, matching neither
 *   style. For a built-in or uploaded `.moti` look (a real BurnCaptionStyle), this reflects its own
 *   font/colour/all-caps and approximates glow/outline/shadow as CSS text-shadow layers, plus its own
 *   background plate when it has one (Purple Caption's). For an uploaded Final Cut style, there is no
 *   BurnCaptionStyle to read — only the real exported `<text-style-def>` XML (captionLook.ts keeps it
 *   verbatim) — so this pulls font/colour straight off that, and nothing else: a Final Cut export never
 *   carries a burned-in look of its own to approximate glow/outline/shadow from. Pure: no DOM, no Electron.
 */
import { GLOW_STYLE_ID, PURPLE_STYLE_ID, type SavedCaptionStyle } from "../../../shared/utils/captionStyles";
import { GLOW_CAPTION_STYLE, PURPLE_CAPTION_STYLE, type BurnCaptionStyle } from "../../../../../common/utils/burnCaptionStyle";

export type CaptionPreviewStyle = {
  fontFamily?: string;
  color?: string;
  allCaps?: boolean;
  /** CSS `text-shadow` value approximating the style's own glow/outline/shadow, when it has any. */
  textShadow?: string;
  background?: { color: string; opacity: number };
};

function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/** "#RRGGBB" + 0-1 opacity to a CSS rgba() string, for a background plate's own fill. */
function rgba(hex: string, opacity: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, opacity))})`;
}

/** Final Cut's own 0-1 "r g b a" space-separated colour (e.g. `fontColor="0 0.811938 1 1"`) to "#RRGGBB". */
function fcpColorToHex(raw: string): string | undefined {
  const parts = raw.trim().split(/\s+/).map(Number);
  if (parts.length < 3 || parts.slice(0, 3).some((n) => Number.isNaN(n))) return undefined;
  const [r, g, b] = parts;
  const hex = (n: number) => clamp255(n * 255).toString(16).toUpperCase().padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function fromBurnStyle(s: BurnCaptionStyle): CaptionPreviewStyle {
  const shadows: string[] = [];
  if (s.glow.blur > 0) shadows.push(`0 0 ${Math.round(s.glow.blur)}px ${s.glow.color}`);
  if (s.outline.opacity > 0 && s.outline.width > 0) shadows.push(`0 0 ${Math.max(1, Math.round(s.outline.width / 6))}px ${s.outline.color}`);
  if (s.shadow.blur > 0 || s.shadow.distance > 0) shadows.push(`0 ${Math.round(s.shadow.distance)}px ${Math.round(s.shadow.blur)}px ${s.shadow.color}`);
  return {
    fontFamily: s.fontFamily,
    color: s.fontColor,
    allCaps: s.allCaps,
    textShadow: shadows.length > 0 ? shadows.join(", ") : undefined,
    background: s.background,
  };
}

/** The font/colour straight off an uploaded Final Cut style's own kept `<text-style-def>` XML — the
 * same real text already saved for the FCPXML handoff, not re-derived or guessed. */
function fromCaptionStyleXml(titleXml: string): CaptionPreviewStyle {
  const font = /<text-style\b[^>]*\sfont="([^"]*)"/.exec(titleXml)?.[1];
  const fontColorRaw = /<text-style\b[^>]*\sfontColor="([^"]*)"/.exec(titleXml)?.[1];
  // No BurnCaptionStyle exists for a Final Cut export (captionLook.ts's own header: outline/glow/
  // shadow live on the template, not the export), so this is the one card that keeps the old,
  // generic glow rather than claim a specific (and possibly wrong) effect.
  return { fontFamily: font, color: fontColorRaw ? fcpColorToHex(fontColorRaw) : undefined, textShadow: "var(--caption-glow)" };
}

/** The real look for one style card, for every card id `captionCards()` can produce. */
export function captionPreviewStyle(id: string, saved: readonly SavedCaptionStyle[]): CaptionPreviewStyle {
  if (id === GLOW_STYLE_ID) return fromBurnStyle(GLOW_CAPTION_STYLE);
  if (id === PURPLE_STYLE_ID) return fromBurnStyle(PURPLE_CAPTION_STYLE);
  const match = saved.find((s) => s.id === id);
  if (!match) return {};
  if (match.kind === "moti") return fromBurnStyle(match.burnStyle);
  return fromCaptionStyleXml(match.style.title);
}

/** A background plate as an inline style object, ready to spread onto a preview card's text span. */
export function backgroundCss(background: CaptionPreviewStyle["background"]): Record<string, string> | undefined {
  return background ? { backgroundColor: rgba(background.color, background.opacity) } : undefined;
}
