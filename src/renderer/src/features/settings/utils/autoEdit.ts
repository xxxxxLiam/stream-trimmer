/**
 * File: autoEdit.ts
 * Path: src/renderer/src/features/settings/utils/autoEdit.ts
 * Description: Words for the Auto-edit row and page (canvas 03.8.1, 03.8.2): the summary line that lists
 *   what is on, and the one-line look summary. Pure.
 */
import type { Campaign } from "../../../shared/utils/campaigns";
import { clampChars, clampWords } from "../../../shared/utils/captionStyles";

export type AutoEditState = Pick<Campaign, "pauseSetting" | "captionsOn" | "zoomsOn" | "verticalOn" | "autoEditOff">;

/** Whether Auto-edit may touch this campaign's clips at all: not a location, and the master switch not off. */
export function autoEditActive(c: (AutoEditState & { kind?: string }) | null | undefined): boolean {
  return !!c && c.kind !== "location" && c.autoEditOff !== true;
}

/** "Natural pauses · Captions · Zooms", "Vertical" last; "Off" when nothing is on. */
export function autoEditSummary(c: AutoEditState): string {
  if (c.autoEditOff) return "Off";
  const parts: string[] = [];
  if (c.pauseSetting === "natural") parts.push("Natural pauses");
  if (c.pauseSetting === "tight") parts.push("Tight pauses");
  if (c.captionsOn) parts.push("Captions");
  if (c.zoomsOn) parts.push("Zooms");
  if (c.verticalOn) parts.push("Vertical");
  return parts.length ? parts.join(" · ") : "Off";
}

/** "Glow Caption · 16 letters · 3 words" (the style's name when one is chosen). */
export function lookSummary(styleName: string | null, chars: number | undefined, words: number | undefined): string {
  const c = clampChars(chars);
  const w = clampWords(words);
  return `${styleName ?? "No caption style yet"} · ${c} letters · ${w} ${w === 1 ? "word" : "words"}`;
}
