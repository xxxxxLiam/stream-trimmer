/**
 * File: captionLook.ts
 * Path: src/common/utils/captionLook.ts
 * Description: A user's own Final Cut caption style (a Motion title template, e.g. "Glow Caption"),
 *   read from an export with at least one caption on it — same reasoning and pattern as fcpLook.ts
 *   (nothing personal built into the app; the colour and size Liam sets in Final Cut live on each
 *   title, not in the .moti template, so the export is the source). Pure string work: no disk, no
 *   Electron. In common because main reads the file a user picks and the renderer writes the style
 *   into projects (plans/transcript-captions-plan.md).
 */
import { find, findAll, plainTextOf, readElements } from "./fcpLook";

export interface CaptionStyle {
  /** FCPXML version of the export the style came from, e.g. "1.15". */
  version: string;
  /** The title's `<effect>` resource, renamed to "cfx1". */
  effect: string;
  /** The title's kept children (its `<param>`s and `<text-style-def>`), ref renamed to match `effect`. */
  title: string;
  /** The title's own `role` attribute, e.g. "subtitles.en-ZA". */
  role: string;
  /** The title's own `lane` attribute, e.g. "1". */
  lane: string;
  /** Plain words for what was found, shown in the dialog, e.g. "Glow Caption, Avenir Next Condensed". */
  found: string[];
}

export type CaptionStyleResult = { ok: true; style: CaptionStyle } | { ok: false; message: string };

/** Narrow runtime check for a value crossing an IPC boundary claiming to be a CaptionStyle. */
export function isCaptionStyle(v: unknown): v is CaptionStyle {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.version === "string" &&
    typeof s.effect === "string" &&
    typeof s.title === "string" &&
    typeof s.role === "string" &&
    typeof s.lane === "string" &&
    Array.isArray(s.found) &&
    s.found.every((x) => typeof x === "string")
  );
}

const NOT_AN_EXPORT =
  "That does not look like a Final Cut XML export. In Final Cut choose File, then Export XML, and choose that file here.";
const NO_CAPTION =
  "No caption title was found in that export. Export a project with a caption on it (a title connected above a clip), then choose that file here.";

const ESCAPE_REGEX = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Read a caption style off the first title whose role starts with "subtitles" in an export, else
 * the first title connected to a clip. Everything else in the export (the clip itself, markers,
 * other titles) belongs to that one project and is never kept.
 */
export function parseCaptionStyle(text: string): CaptionStyleResult {
  let source: string;
  try {
    source = plainTextOf(text).trim();
  } catch {
    return { ok: false, message: NOT_AN_EXPORT };
  }
  if (!source) return { ok: false, message: "That file is empty. Export your Final Cut project again." };

  const version = /<fcpxml\b[^>]*\sversion="(\d+\.\d+)"/.exec(source)?.[1];
  if (!version) return { ok: false, message: NOT_AN_EXPORT };

  let tree;
  try {
    tree = readElements(source);
  } catch {
    return { ok: false, message: NOT_AN_EXPORT };
  }

  const titles = findAll(tree, "title");
  if (titles.length === 0) return { ok: false, message: NO_CAPTION };
  const titleNode = titles.find((t) => /\srole="subtitles/.test(t.open)) ?? titles[0];

  const attr = (open: string, k: string) => new RegExp(`\\s${k}="([^"]*)"`).exec(open)?.[1] ?? "";
  const ref = attr(titleNode.open, "ref");
  const role = attr(titleNode.open, "role");
  const lane = attr(titleNode.open, "lane");

  const resources = find(tree, "resources");
  const effectNode = (resources?.children ?? []).find(
    (n) => n.name === "effect" && new RegExp(`\\sid="${ESCAPE_REGEX(ref || "\u0000")}"`).test(n.open),
  );
  if (!effectNode) return { ok: false, message: NO_CAPTION };

  const renamedId = "cfx1";
  const effectWhole = source.slice(effectNode.start, effectNode.end);
  const effect = effectWhole.replace(/\sid="[^"]*"/, ` id="${renamedId}"`);
  const effectName = attr(effectNode.open, "name");

  // Keep the title's params and text-style-def; drop offset, start, duration, name and the text itself.
  const KEPT_CHILDREN = /^(?:param|text-style-def)$/;
  const kept = titleNode.children.filter((n) => KEPT_CHILDREN.test(n.name));
  if (kept.length === 0) return { ok: false, message: NO_CAPTION };
  const title = kept
    .map((n) => source.slice(n.start, n.end))
    .join("\n")
    .replace(/(\sref=")([^"]+)(")/g, (_m, a: string, id: string, z: string) => (id === ref ? `${a}${renamedId}${z}` : `${a}${id}${z}`));

  const font = /<text-style\b[^>]*\sfont="([^"]*)"/.exec(title)?.[1];
  const found = [effectName, font].filter((s): s is string => Boolean(s));
  if (found.length === 0) found.push("Your caption style");

  return { ok: true, style: { version, effect, title, role, lane, found: [found.join(", ")] } };
}
