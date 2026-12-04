/**
 * File: burnCaptionAss.ts
 * Path: src/renderer/src/shared/utils/burnCaptionAss.ts
 * Description: Auto-edit phase 1 item 5: turns split captions into an ASS subtitle
 *   document for `burnCaptionStyle.ts`'s styles, meant for ffmpeg's `subtitles`/`ass`
 *   filter (libass) to burn into the finished MP4. Each caption becomes two ASS
 *   Dialogue lines sharing the same timing: a blurred, offset "Glow" line behind it,
 *   and the crisp "Main" line on top, both popping in size and fading in opacity
 *   together via ASS `\t()` transforms. A style with its own `background` (Purple Caption's own
 *   plate, read off a Motion template) draws it as a plain opaque box the "Main" line's `BorderStyle:
 *   3` fits tight to the text — not Motion's own rounded, padded one, which can't be computed
 *   without rendering the template. Pure: no ffmpeg, no file I/O.
 *
 *   The exact visual match to Liam's own Motion template is NOT verified — there is
 *   no way to preview a burned-in render or compare it to Final Cut/Motion from this
 *   cloud session. Two things here are judgement calls, not read off the spec, and
 *   should be checked once there's a Mac to preview against the real "Glow Caption":
 *   the caption's vertical position (the spec says "centred" but gives no vertical
 *   offset, so this centres on the whole frame), and the outline/shadow blur, which
 *   ASS can only apply as one `\blur` value per line, not Motion's two separate ones
 *   (averaged here).
 */
import type { Caption } from "./captionSplit";
import type { BurnCaptionStyle } from "./burnCaptionStyle";

function toHex2(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .toUpperCase()
    .padStart(2, "0");
}

/** "#RRGGBB" + 0-1 opacity (the ordinary sense) to ASS's "&HAABBGGRR" (alpha inverted, channels reversed). */
function assColor(hex: string, opacity = 1): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const a = toHex2((1 - opacity) * 255);
  return `&H${a}${toHex2(b)}${toHex2(g)}${toHex2(r)}`;
}

/** 0-1 opacity to an ASS `\alpha` override value ("&HXX&", alpha inverted: 00 opaque, FF transparent). */
function assAlpha(opacity: number): string {
  return `&H${toHex2((1 - opacity) * 255)}&`;
}

/** Seconds to ASS's "H:MM:SS.cc" (centiseconds). */
export function assTime(seconds: number): string {
  const cs = Math.max(0, Math.round(seconds * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
}

function escapeAssText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}").replace(/\n/g, "\\N");
}

function pct(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

function styleLine(
  name: string,
  style: BurnCaptionStyle,
  primary: string,
  outlineColour: string,
  backColour: string,
  outline: number,
  shadow: number,
  scaleX: number,
  scaleY: number,
  borderStyle: number,
): string {
  return (
    `Style: ${name},${style.fontFamily},${style.fontSizeBase},${primary},&H000000FF,${outlineColour},` +
    `${backColour},0,0,0,0,${pct(scaleX)},${pct(scaleY)},0,0,${borderStyle},${pct(outline)},${pct(shadow)},5,0,0,0,1`
  );
}

/** Builds a full ASS document burning `captions` in `style`, for a `canvas.width` x `canvas.height` video. */
export function buildCaptionAss(
  captions: readonly Caption[],
  style: BurnCaptionStyle,
  canvas: { width: number; height: number },
): string {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const popMs = Math.round(style.popDurationSec * 1000);
  const fadeMs = Math.round(style.fadeIn.durationSec * 1000);
  const mainPopPct = (style.fontSizePop / style.fontSizeBase) * 100;
  const glowBasePctX = style.glow.scaleX * 100;
  const glowBasePctY = style.glow.scaleY * 100;
  const popRatio = style.fontSizePop / style.fontSizeBase;
  const glowPopPctX = glowBasePctX * popRatio;
  const glowPopPctY = glowBasePctY * popRatio;
  const outlineShadowBlur = (style.outline.blur + style.shadow.blur) / 2;
  const fadeFromAlpha = assAlpha(style.fadeIn.from);
  const fadeToAlpha = assAlpha(style.fadeIn.to);

  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${canvas.width}`,
    `PlayResY: ${canvas.height}`,
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    styleLine(
      "Main",
      style,
      assColor(style.fontColor),
      assColor(style.outline.color, style.outline.opacity),
      style.background ? assColor(style.background.color, style.background.opacity) : assColor(style.shadow.color),
      style.outline.width,
      style.shadow.distance,
      100,
      100,
      style.background ? 3 : 1,
    ),
    styleLine("Glow", style, assColor(style.glow.color), "&H00000000", "&H00000000", 0, 0, glowBasePctX, glowBasePctY, 1),
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ].join("\n");

  const events = captions.flatMap((c) => {
    const start = assTime(c.start);
    const end = assTime(c.end);
    const text = escapeAssText(style.allCaps ? c.text.toUpperCase() : c.text);
    const glowX = cx + style.glow.offsetX;
    const glowY = cy + style.glow.offsetY;
    const glow =
      `Dialogue: 0,${start},${end},Glow,,0,0,0,,` +
      `{\\pos(${pct(glowX)},${pct(glowY)})\\blur${pct(style.glow.blur)}` +
      `\\fscx${pct(glowBasePctX)}\\fscy${pct(glowBasePctY)}\\t(0,${popMs},\\fscx${pct(glowPopPctX)}\\fscy${pct(glowPopPctY)})` +
      `\\alpha${fadeFromAlpha}\\t(0,${fadeMs},\\alpha${fadeToAlpha})}${text}`;
    const main =
      `Dialogue: 1,${start},${end},Main,,0,0,0,,` +
      `{\\pos(${pct(cx)},${pct(cy)})\\blur${pct(outlineShadowBlur)}` +
      `\\fscx100\\fscy100\\t(0,${popMs},\\fscx${pct(mainPopPct)}\\fscy${pct(mainPopPct)})` +
      `\\alpha${fadeFromAlpha}\\t(0,${fadeMs},\\alpha${fadeToAlpha})}${text}`;
    return [glow, main];
  });

  return events.length > 0 ? `${header}\n${events.join("\n")}\n` : `${header}\n`;
}
