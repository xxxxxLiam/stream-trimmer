/**
 * File: captionRuns.ts
 * Path: src/common/utils/captionRuns.ts
 * Description: The style extras read off Liam's finished Zuhd Ship edit (5 Dec), for the Final Cut
 *   caption titles: one bold italic key word in a caption, the interviewer's captions orange and the
 *   guest's white, and a white hook box. Pure string work. A caption's `<text-style-def>` is rewritten
 *   into a base definition and, when a key word is marked, a second one with bold and italic on, and the
 *   `<text>` is written as runs that point at them (the DTD wants every text-style-def id unique, so
 *   both take the caption's own id).
 */

export type SpeakerRole = "interviewer" | "guest";
export interface SpeakerSpan {
  start: number;
  end: number;
  role: SpeakerRole;
}

/** Final Cut's fontColor is "r g b a", each 0 to 1. */
export const INTERVIEWER_COLOUR = "1 0.55 0 1";
export const GUEST_COLOUR = "1 1 1 1";
export const HOOK_TEXT_COLOUR = "0 0 0 1";
export const HOOK_BOX_COLOUR = "1 1 1 1";
/** The hook box stays up for this long from the start of the finished clip. */
export const HOOK_SECONDS = 5;

const FILLER = new Set(
  ("a an the and or but nor so yet if as of to in on at by for with from into onto up out off over about than then that this these those " +
    "is are was were be been being am do does did have has had will would can could should may might must shall " +
    "i me my we us our you your he him his she her it its they them their there here not no just very really also too " +
    "who whom whose which what when where why how").split(" "),
);

const bare = (w: string) => w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");

/**
 * The one word to set bold italic: the longest word that is not filler (the first of equals). A caption
 * of only filler ("how are you") still gets its longest word, as every caption has one. A caption of a
 * single word has no contrast to give, so it gets none. -1 when nothing is marked.
 */
export function keyWordIndex(text: string): number {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return -1;
  const longest = (skipFiller: boolean) => {
    let best = -1;
    let bestLen = 0;
    words.forEach((w, i) => {
      const b = bare(w);
      if (!b || (skipFiller && FILLER.has(b))) return;
      if (b.length > bestLen) {
        best = i;
        bestLen = b.length;
      }
    });
    return best;
  };
  const real = longest(true);
  return real >= 0 ? real : longest(false);
}

/** Who is speaking at time `t`, from spans; undefined where none covers it. */
export function speakerAt(spans: readonly SpeakerSpan[] | undefined, t: number): SpeakerRole | undefined {
  if (!spans) return undefined;
  return spans.find((s) => t >= s.start && t < s.end)?.role;
}

/**
 * Turn face-track speaker segments into roles. The person who talks most is the guest, every other
 * face is the interviewer. With a single face there is nobody to tell apart, so nothing is returned.
 */
export function speakerRoles(segments: readonly { start: number; end: number; trackId: number }[]): SpeakerSpan[] {
  const total = new Map<number, number>();
  for (const s of segments) total.set(s.trackId, (total.get(s.trackId) ?? 0) + Math.max(0, s.end - s.start));
  if (total.size < 2) return [];
  const guest = [...total.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return segments.map((s) => ({ start: s.start, end: s.end, role: s.trackId === guest ? "guest" : "interviewer" }));
}

export function colourFor(role: SpeakerRole | undefined): string | undefined {
  return role === "interviewer" ? INTERVIEWER_COLOUR : role === "guest" ? GUEST_COLOUR : undefined;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** `attrs` with `name` set to `value`, replacing it when it is already there. */
function setAttr(attrs: string, name: string, value: string): string {
  const re = new RegExp(`\\s${name}="[^"]*"`);
  return re.test(attrs) ? attrs.replace(re, ` ${name}="${value}"`) : `${attrs} ${name}="${value}"`;
}

export interface CaptionRunOptions {
  /** Attribute overrides for every run, e.g. { fontColor: "1 0.55 0 1" }. */
  attrs?: Record<string, string>;
  /** Index of the word to set bold italic (see `keyWordIndex`); omit for none. */
  emphasis?: number;
}

/**
 * `title` is a style's kept children (params and one `<text-style-def>`, no `<text>`); returns it with
 * the caption's text written in and the definition renamed to `uniqueId`. The `<text>` goes right before
 * the first definition (the DTD wants param*, text*, text-style-def*).
 */
export function withCaptionRuns(title: string, text: string, uniqueId: string, opts: CaptionRunOptions = {}): string {
  const def = /<text-style-def\b[^>]*>[\s\S]*?<\/text-style-def>/.exec(title);
  const tsAttrs = def ? /<text-style(?![-\w])([^>]*?)\/?>/.exec(def[0])?.[1] : undefined;
  if (!def || tsAttrs === undefined) return `${title}\n`;

  let base = tsAttrs.replace(/\sref="[^"]*"/, "");
  for (const [k, v] of Object.entries(opts.attrs ?? {})) base = setAttr(base, k, v);
  const words = text.split(/\s+/).filter(Boolean);
  const mark = opts.emphasis !== undefined && opts.emphasis >= 0 && opts.emphasis < words.length ? opts.emphasis : -1;

  let strong = base;
  if (mark >= 0) {
    strong = setAttr(setAttr(base, "bold", "1"), "italic", "1");
    if (/\sfontFace="/.test(strong)) strong = setAttr(strong, "fontFace", "Bold Italic");
  }
  const defs =
    `                <text-style-def id="${uniqueId}">\n                  <text-style${base}/>\n                </text-style-def>\n` +
    (mark >= 0 ? `                <text-style-def id="${uniqueId}-e">\n                  <text-style${strong}/>\n                </text-style-def>\n` : "");

  const run = (id: string, s: string) => `    <text-style ref="${id}">${esc(s)}</text-style>\n`;
  let runs: string;
  if (mark < 0) runs = run(uniqueId, text);
  else {
    const before = words.slice(0, mark).join(" ");
    const after = words.slice(mark + 1).join(" ");
    runs =
      (before ? run(uniqueId, `${before} `) : "") +
      run(`${uniqueId}-e`, words[mark]) +
      (after ? run(uniqueId, ` ${after}`) : "");
  }
  const textEl = `  <text>\n${runs}  </text>\n`;
  return `${title.slice(0, def.index)}${textEl}${defs}${title.slice(def.index + def[0].length)}`;
}
