/**
 * File: selectionHold.ts
 * Path: src/renderer/src/features/clips/utils/selectionHold.ts
 * Description: Clip pressed with a waiting moment loaded on the timeline: the selection clears the moment the cut starts
 *   (so the timeline and the dimmed Clip button show it is being made), and comes back exactly as it was if the cut is
 *   cancelled or fails. Nothing comes back over a selection the person has made since.
 */
import type { Segment } from "../../../shared/utils/segments";

export type HeldSelection = { clipId: string; segments: Segment[]; startText: string; endText: string };

type Store = {
  get(): { segments: readonly Segment[]; bankId: string | null };
  clear(): void;
  load(segments: readonly Segment[], bankId?: string): void;
};
type Texts = { startText: string; endText: string; setStartText(v: string): void; setEndText(v: string): void };

/** Clears the selection if it is this clip's; returns what was cleared, or null when the clip is not the selection. */
export function holdSelection(store: Store, clipId: string, t: Texts): HeldSelection | null {
  const cur = store.get();
  if (cur.bankId !== clipId) return null;
  const held = { clipId, segments: cur.segments.map((s) => ({ start: s.start, end: s.end })), startText: t.startText, endText: t.endText };
  store.clear();
  t.setStartText("");
  t.setEndText("");
  return held;
}

/** Puts the held selection back, unless something else has been selected meanwhile. Returns whether it did. */
export function restoreSelection(store: Store, held: HeldSelection, t: Pick<Texts, "setStartText" | "setEndText">): boolean {
  const cur = store.get();
  if (cur.segments.length > 0 || cur.bankId !== null) return false;
  store.load(held.segments, held.clipId);
  t.setStartText(held.startText);
  t.setEndText(held.endText);
  return true;
}
