/**
 * File: captionStyles.ts
 * Path: src/renderer/src/shared/utils/captionStyles.ts
 * Description: The saved Final Cut caption styles and a campaign's caption limits. Every uploaded style is kept
 *   once in one list and a campaign keeps only the id of the one it uses (the same shape as fcpLooks.ts).
 *   The limits (characters and words per caption) are clamped here so the stepper, the saved record and the
 *   splitter all agree. Pure; persistence is at the bottom.
 */
import { parseCaptionStyle, type CaptionStyle } from "../../../../common/utils/captionLook";
import { parseMotiCaptionStyle } from "../../../../common/utils/motiCaptionStyle";
import { FCP_LOOK_MAX_BYTES } from "../../../../common/types/fcpLook";
import { GLOW_CAPTION_STYLE, PURPLE_CAPTION_STYLE, type BurnCaptionStyle } from "../../../../common/utils/burnCaptionStyle";
import { splitCaptionText } from "../../../../common/utils/captionSplit";
import { CAPTION_CHARS, CAPTION_WORDS, clampChars, clampWords } from "../../../../common/utils/captionLimits";
import type { BuiltInTitleSource } from "../../../../common/utils/fcpxmlCaptions";
import { readSetting, writeSetting } from "./persist";

export { CAPTION_CHARS, CAPTION_WORDS, clampChars, clampWords };

/**
 * `kind` is left out for a style read from a Final Cut export (today's only shape, already saved
 * by users before .moti import existed) and set to "moti" for one read off a Motion template —
 * the only kind with a burned-in look of its own to offer (burnStyleFor below); an "fcp" style has
 * no BurnCaptionStyle, same as today, because a raw Final Cut export carries no decoded colours of
 * its own either (captionLook.ts's own header: those live on the applied title, not the template).
 */
export type SavedCaptionStyle =
  | { id: string; name: string; kind?: "fcp"; style: CaptionStyle; addedAt: number }
  | { id: string; name: string; kind: "moti"; burnStyle: BurnCaptionStyle; addedAt: number; fileName?: string };

export const KEY_CAPTION_STYLES = "clipper.captionStyles";

/** Clipr's own starter look (the finished video burns it in). A campaign that picks it stores this id as captionStyleId. */
export const GLOW_STYLE_ID = GLOW_CAPTION_STYLE.id;
/** Clipr's second built-in look, read off a user's Motion template — see burnCaptionStyle.ts. */
export const PURPLE_STYLE_ID = PURPLE_CAPTION_STYLE.id;

/** Purple Caption's own real source file (Liam's upload, 4 Dec) — kept here only to point an
 * assumed Final Cut title reference at where Final Cut expects it installed (fcpxmlCaptions.ts's
 * BuiltInTitleSource). Never shown in the UI: the user-facing name stays "Purple Caption". */
const PURPLE_CAPTION_TEMPLATE_FILE = "Dr. Shadee Clips Subtitles.moti";

export type CaptionCard = { id: string; name: string };

/** The cards in the Captions tab: the two built-in looks first, then every style the user has uploaded. */
export function captionCards(saved: readonly Pick<SavedCaptionStyle, "id" | "name">[]): CaptionCard[] {
  return [
    { id: GLOW_STYLE_ID, name: GLOW_CAPTION_STYLE.name },
    { id: PURPLE_STYLE_ID, name: PURPLE_CAPTION_STYLE.name },
    ...saved.map((s) => ({ id: s.id, name: s.name })),
  ];
}

/** The BurnCaptionStyle to actually burn into a finished video for a chosen caption-style id. Falls back to
 * Glow Caption when the id is unset, unknown, or points at an "fcp"-kind style (no burned-in look of its own —
 * same as today, before .moti import existed). */
export function burnStyleFor(id: string | null | undefined, saved: readonly SavedCaptionStyle[]): BurnCaptionStyle {
  if (id === PURPLE_STYLE_ID) return PURPLE_CAPTION_STYLE;
  const match = saved.find((s) => s.id === id);
  if (match && match.kind === "moti") return match.burnStyle;
  return GLOW_CAPTION_STYLE;
}

/** The real uploaded Final Cut CaptionStyle for a chosen id, when there is one — only an
 * "fcp"-kind (or kind-less, pre-.moti) saved style carries real title/effect XML of its own.
 * Built-in looks (Glow/Purple Caption) and "moti"-kind styles have none, and are never
 * fabricated one: undefined here means "no FCPXML titles for this style", not an error. */
export function captionStyleFor(id: string | null | undefined, saved: readonly SavedCaptionStyle[]): CaptionStyle | undefined {
  const match = saved.find((s) => s.id === id);
  return match && match.kind !== "moti" ? match.style : undefined;
}

/** How to reference a Final Cut title for a chosen style that has no real Final Cut title XML of
 * its own (a built-in look, or one read off a raw `.moti` file) — never called for an "fcp"-kind
 * style, which already has a real `captionStyleFor` result instead. Purple Caption points at its
 * own real "Dr. Shadee Clips Subtitles.moti" (Liam's own upload); a saved `.moti` style points at
 * its own real uploaded file name, when one was kept (styles saved before this existed have none,
 * so those fall back to Basic Title rather than guess a file name that might not match anything).
 * Everything else (Glow Caption, and any unknown/unset id) falls back to Basic Title too — see
 * `BuiltInTitleSource`'s own doc in fcpxmlCaptions.ts for exactly what each path assumes. */
export function finalCutTitleSourceFor(id: string | null | undefined, saved: readonly SavedCaptionStyle[]): BuiltInTitleSource {
  if (id === PURPLE_STYLE_ID) return { kind: "moti", templateFileName: PURPLE_CAPTION_TEMPLATE_FILE, burnStyle: PURPLE_CAPTION_STYLE };
  const match = saved.find((s) => s.id === id);
  if (match && match.kind === "moti" && match.fileName) return { kind: "moti", templateFileName: match.fileName, burnStyle: match.burnStyle };
  const burnStyle = match && match.kind === "moti" ? match.burnStyle : GLOW_CAPTION_STYLE;
  return { kind: "basic", burnStyle };
}

/** The name of the chosen style, or null when none is chosen (or the saved one is gone). */
export function captionStyleName(id: string | undefined, saved: readonly Pick<SavedCaptionStyle, "id" | "name">[]): string | null {
  if (!id) return null;
  return captionCards(saved).find((c) => c.id === id)?.name ?? null;
}

/** The one line the settings page runs through the real splitter, so a change to a number shows at once. */
export const CAPTION_EXAMPLE = "There is an encouragement to have somebody wake you up?";

/** The example line as captions, with the campaign's limits (or the defaults). */
export function exampleChips(maxChars: number | undefined, maxWords: number | undefined): string[] {
  return splitCaptionText(CAPTION_EXAMPLE, { maxChars: clampChars(maxChars), maxWords: clampWords(maxWords) });
}

/** "Glow.fcpxml" -> "Glow"; a file with no name of its own is "My caption style". */
export function captionNameFromFile(fileName: string): string {
  const name = fileName.replace(/\.(fcpxmld|fcpxml|txt|xml|rtf|moti)$/i, "").replace(/\s+copy(\s+\d+)?$/i, "").trim();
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

const isMotiText = (text: string) => /<!DOCTYPE\s+ozxmlscene/i.test(text) || /<ozml\b/i.test(text);

/** The text of a chosen file as a saved style, or one plain sentence for the row. The same file again is the same style.
 * Sniffs the TEXT (not the file extension) to tell a Motion template from a Final Cut export, so a renamed or
 * extensionless file still reads correctly. */
export function addCaptionStyle(
  list: readonly SavedCaptionStyle[],
  input: { fileName: string; text: string; size?: number },
  now: number = Date.now(),
  makeId: () => string = newCaptionStyleId,
): { ok: true; styles: SavedCaptionStyle[]; saved: SavedCaptionStyle } | { ok: false; message: string } {
  if ((input.size ?? 0) > FCP_LOOK_MAX_BYTES) return { ok: false, message: "That file is too big to be a Final Cut export or Motion template. Choose the exported XML or the .moti file." };
  const name = uniqueName(list, captionNameFromFile(input.fileName));

  if (isMotiText(input.text)) {
    const parsedMoti = parseMotiCaptionStyle(input.text, makeId(), name);
    if (!parsedMoti.ok) return { ok: false, message: parsedMoti.message };
    const sameMoti = list.find(
      (s) => s.kind === "moti" && JSON.stringify(s.burnStyle) === JSON.stringify({ ...parsedMoti.style, id: s.burnStyle.id, name: s.burnStyle.name }),
    );
    if (sameMoti) return { ok: true, styles: [...list], saved: sameMoti };
    const saved: SavedCaptionStyle = { id: parsedMoti.style.id, name, kind: "moti", burnStyle: parsedMoti.style, addedAt: now, fileName: input.fileName };
    return { ok: true, styles: [...list, saved], saved };
  }

  const parsed = parseCaptionStyle(input.text);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  const same = list.find((s) => s.kind !== "moti" && s.style.effect === parsed.style.effect && s.style.title === parsed.style.title && s.style.version === parsed.style.version);
  if (same) return { ok: true, styles: [...list], saved: same };
  const saved: SavedCaptionStyle = { id: makeId(), name, style: parsed.style, addedAt: now };
  return { ok: true, styles: [...list, saved], saved };
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** Defensive read of the stored list; a malformed entry is dropped rather than half used. */
export function normalizeCaptionStyles(raw: unknown): SavedCaptionStyle[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedCaptionStyle[] = [];
  for (const item of raw) {
    const r = item as Record<string, unknown> | null;
    if (!r || typeof r.id !== "string" || !r.id || typeof r.name !== "string") continue;
    const addedAt = typeof r.addedAt === "number" && Number.isFinite(r.addedAt) ? r.addedAt : 0;
    if (r.kind === "moti") {
      const b = r.burnStyle as Record<string, unknown> | undefined;
      if (!b || typeof b.id !== "string" || typeof b.fontFamily !== "string" || typeof b.fontColor !== "string") continue;
      if (out.some((x) => x.id === r.id)) continue;
      const fileName = typeof r.fileName === "string" ? r.fileName : undefined;
      out.push({ id: r.id, name: r.name, kind: "moti", burnStyle: b as unknown as BurnCaptionStyle, addedAt, ...(fileName ? { fileName } : {}) });
      continue;
    }
    const s = r.style as Record<string, unknown> | undefined;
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
