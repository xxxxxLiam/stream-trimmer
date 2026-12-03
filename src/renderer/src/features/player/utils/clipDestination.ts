/**
 * File: clipDestination.ts
 * Path: src/renderer/src/features/player/utils/clipDestination.ts
 * Description: Where clips go. The Clip arrow menu is the only place an editor is chosen; the choice
 *   sticks and nothing is chosen for the user (Save to folder is the baseline). Also the reason
 *   Clip is dimmed, which shows on hover and on focus.
 */
import { overCapMessage } from "../../../shared/utils/clip";
import type { AfterCutting, EditorHandoffSettings } from "../../../shared/utils/fcpxml";

export type ClipDestination = "folder" | "video" | "premiere" | "finalcut" | "resolve" | "capcut";

/** `soon`: shown in the menu but disabled, "Coming soon" (Premiere Pro, Liam 25 Nov). It can never be the chosen destination. */
export const DESTINATIONS: readonly { id: ClipDestination; label: string; soon?: boolean }[] = [
  { id: "folder", label: "Save to folder" },
  { id: "video", label: "Finished video" },
  { id: "premiere", label: "Premiere Pro", soon: true },
  { id: "finalcut", label: "Final Cut Pro" },
  { id: "resolve", label: "DaVinci Resolve" },
  { id: "capcut", label: "CapCut" },
];

export const destinationLabel = (id: ClipDestination): string => DESTINATIONS.find((d) => d.id === id)?.label ?? "";

/** The editors this system offers (Final Cut is not offered on Windows); undefined = all. */
export function availableDestinations(offered: readonly string[] | undefined) {
  return DESTINATIONS.filter((d) => d.id === "folder" || d.id === "video" || !offered || offered.includes(d.id));
}

export function normalizeDestination(raw: unknown, offered?: readonly string[]): ClipDestination {
  // A choice remembered from before an editor became "coming soon" falls back to Save to folder.
  const hit = availableDestinations(offered).find((d) => d.id === raw && !d.soon);
  return hit ? hit.id : "folder";
}

/** Folder and Finished video both just save the file; neither opens an editor. */
export const savesOnly = (d: ClipDestination): boolean => d === "folder" || d === "video";

/**
 * The destination in force. With Auto-edit on the finished video is the default and "Save to folder"
 * is not offered; with it off "Finished video" does not exist and the plain folder stands (golden rule).
 */
export function effectiveDestination(stored: ClipDestination, autoEditOn: boolean): ClipDestination {
  if (autoEditOn) return stored === "folder" ? "video" : stored;
  return stored === "video" ? "folder" : stored;
}

/** The rows of the Where clips go page, in order. Auto-edit on: Finished video, then the editors under a heading. */
export function whereClipsGo<T extends { id: ClipDestination }>(all: readonly T[], autoEditOn: boolean): { first: T[]; editors: T[] } {
  if (!autoEditOn) return { first: all.filter((d) => d.id !== "video"), editors: [] };
  const editorOrder: ClipDestination[] = ["finalcut", "capcut", "premiere", "resolve"];
  return {
    first: all.filter((d) => d.id === "video"),
    editors: editorOrder.map((id) => all.find((d) => d.id === id)).filter((d): d is T => !!d),
  };
}

/** Final Cut has its own pipeline (FCPXML); the other editors are opened with the saved clip. */
export function toAfterCutting(d: ClipDestination): AfterCutting {
  return d === "finalcut" ? "finalcut" : "nothing";
}

/**
 * Why Clip cannot run, or null. A clip being made is not a reason: the next one joins the line.
 * totalSeconds is the whole joined clip (every locked section plus the current range), because the
 * cap applies to what is cut, not to the part last marked. startSet/endSet say which ends are typed
 * or marked: one end alone is no range.
 */
export function clipReason(s: {
  hasRange: boolean;
  segments: number;
  totalSeconds?: number;
  startSet?: boolean;
  endSet?: boolean;
  /** A4-4: no campaign yet, so there is no folder to clip into. */
  noCampaign?: boolean;
}): string | null {
  const over = s.totalSeconds !== undefined ? overCapMessage(s.totalSeconds) : "";
  if (over && (s.hasRange || s.segments > 0)) return over;
  if (!s.hasRange && s.segments === 0) {
    if (s.startSet && s.endSet) return "The end has to come after the start";
    if (s.endSet) return "Set a start first: click the timeline or press I";
    return "Set an end first: click the timeline or press O";
  }
  return s.noCampaign ? "Make a campaign first: Settings, Add campaign" : null;
}

type Section = { start: number; end: number };

/**
 * What Clip makes: the locked sections in order, then the part currently marked (if it is a real
 * range and not already the last locked section).
 */
export function clipSections(segments: readonly Section[], range: Section | null): Section[] {
  const out = segments.map((s) => ({ start: s.start, end: s.end }));
  const last = out[out.length - 1];
  if (range && range.end > range.start && !(last && last.start === range.start && last.end === range.end)) out.push({ ...range });
  return out;
}

export const sectionsLength = (s: readonly Section[]) => s.reduce((n, x) => n + Math.max(0, x.end - x.start), 0);

/** The editor to open with the saved clip, for the editors without a project pipeline. */
export function openInFor(d: ClipDestination): "premiere" | "resolve" | "capcut" | undefined {
  return d === "premiere" || d === "resolve" || d === "capcut" ? d : undefined;
}

/** The campaign's handoff settings with the chosen destination applied: what happens after a clip is saved. */
export function settingsWithDestination(settings: EditorHandoffSettings, d: ClipDestination): EditorHandoffSettings {
  return { ...settings, afterCutting: toAfterCutting(d), openIn: openInFor(d) };
}
