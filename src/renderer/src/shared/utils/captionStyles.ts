/**
 * File: captionStyles.ts
 * Path: src/renderer/src/shared/utils/captionStyles.ts
 * Description: The saved Final Cut caption styles and a campaign's caption limits. Every uploaded style is kept
 *   once in one list and a campaign keeps only the id of the one it uses (the same shape as fcpLooks.ts).
 *   The limits (characters and words per caption) are clamped here so the stepper, the saved record and the
 *   splitter all agree. Pure; persistence is at the bottom.
 */
import { parseCaptionStyle, type CaptionStyle } from "../../../../common/utils/captionLook";
import { FCP_LOOK_MAX_BYTES } from "../../../../common/types/fcpLook";
import { GLOW_CAPTION_STYLE } from "./burnCaptionStyle";
import { splitCaptionText } from "./captionSplit";
import { readSetting, writeSetting } from "./persist";

export type SavedCaptionStyle = { id: string; name: string; style: CaptionStyle; addedAt: number };

export const KEY_CAPTION_STYLES = "clipper.captionStyles";

/** Clipr's own starter look (the finished video burns it in). A campaign that picks it stores this id as captionStyleId. */
export const GLOW_STYLE_ID = GLOW_CAPTION_STYLE.id;

export type CaptionCard = { id: string; name: string };

/** The cards in the Captions tab: Glow Caption first, then every style the user has uploaded. */
export function captionCards(saved: readonly Pick<SavedCaptionStyle, "id" | "name">[]): CaptionCard[] {
  return [{ id: GLOW_STYLE_ID, name: GLOW_CAPTION_STYLE.name }, ...saved.map((s) => ({ id: s.id, name: s.name }))];
}

/** The name of the chosen style, or null when none is chosen (or the saved one is gone). */
export function captionStyleName(id: string | undefined, saved: readonly Pick<SavedCaptionStyle, "id" | "name">[]): string | null {
  if (!id) return null;
  return captionCards(saved).find((c) => c.id === id)?.name ?? null;
}

export const CAPTION_CHARS = { min: 6, max: 40, def: 16 } as const;
export const CAPTION_WORDS = { min: 1, max: 6, def: 3 } as const;
/** The one line the settings page runs through the real splitter, so a change to a number shows at once. */
export const CAPTION_EXAMPLE = "There is an encouragement to have somebody wake you up?";

export const clampChars = (n: unknown): number =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(CAPTION_CHARS.max, Math.max(CAPTION_CHARS.min, Math.round(n))) : CAPTION_CHARS.def;
export const clampWords = (n: unknown): number =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(CAPTION_WORDS.max, Math.max(CAPTION_WORDS.min, Math.round(n))) : CAPTION_WORDS.def;

/** The example line as captions, with the campaign's limits (or the defaults). */
export function exampleChips(maxChars: number | undefined, maxWords: number | undefined): string[] {
  return splitCaptionText(CAPTION_EXAMPLE, { maxChars: clampChars(maxChars), maxWords: clampWords(maxWords) });
}

/** "Glow.fcpxml" -> "Glow"; a file with no name of its own is "My caption style". */
export function captionNameFromFile(fileName: string): string {
  const name = fileName.replace(/\.(fcpxmld|fcpxml|txt|xml|rtf)$/i, "").replace(/\s+copy(\s+\d+)?$/i, "").trim();
  return !name || /^(textedit|untitled|document|new document)$/i.test(name) ? "My caption style" : name;
}

function uniqueName(list: readonly SavedCaptionStyle[], name: string): string {
  const taken = new Set(list.map((s) => s.name.toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  let n = 2;
  while (taken.has(`${name} ${n}`.toLowerCase())) n += 1;
  return `${name} ${n}`;
}

export function newCaptionStyleId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  const raw = typeof c?.randomUUID === "function" ? c.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `c-${raw.replace(/-/g, "").slice(0, 12)}`;
}

/** The text of a chosen file as a saved style, or one plain sentence for the row. The same file again is the same style. */
export function addCaptionStyle(
  list: readonly SavedCaptionStyle[],
  input: { fileName: string; text: string; size?: number },
  now: number = Date.now(),
  makeId: () => string = newCaptionStyleId,
): { ok: true; styles: SavedCaptionStyle[]; saved: SavedCaptionStyle } | { ok: false; message: string } {
  if ((input.size ?? 0) > FCP_LOOK_MAX_BYTES) return { ok: false, message: "That file is too big to be a Final Cut export. Choose the exported XML." };
  const parsed = parseCaptionStyle(input.text);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  const same = list.find((s) => s.style.effect === parsed.style.effect && s.style.title === parsed.style.title && s.style.version === parsed.style.version);
  if (same) return { ok: true, styles: [...list], saved: same };
  const saved: SavedCaptionStyle = { id: makeId(), name: uniqueName(list, captionNameFromFile(input.fileName)), style: parsed.style, addedAt: now };
  return { ok: true, styles: [...list, saved], saved };
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** Defensive read of the stored list; a malformed entry is dropped rather than half used. */
export function normalizeCaptionStyles(raw: unknown): SavedCaptionStyle[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedCaptionStyle[] = [];
  for (const item of raw) {
    const r = item as Record<string, unknown> | null;
    const s = r?.style as Record<string, unknown> | undefined;
    if (!r || typeof r.id !== "string" || !r.id || typeof r.name !== "string") continue;
    if (!s || typeof s.version !== "string" || typeof s.effect !== "string" || typeof s.title !== "string" || typeof s.role !== "string" || typeof s.lane !== "string" || !isStrings(s.found)) continue;
    if (out.some((x) => x.id === r.id)) continue;
    out.push({
      id: r.id,
      name: r.name,
      style: { version: s.version, effect: s.effect, title: s.title, role: s.role, lane: s.lane, found: s.found },
      addedAt: typeof r.addedAt === "number" && Number.isFinite(r.addedAt) ? r.addedAt : 0,
    });
  }
  return out;
}

export function loadCaptionStyles(): SavedCaptionStyle[] {
  return normalizeCaptionStyles(readSetting<unknown>(KEY_CAPTION_STYLES, []));
}

export function saveCaptionStyles(list: readonly SavedCaptionStyle[]): void {
  writeSetting(KEY_CAPTION_STYLES, list);
}
