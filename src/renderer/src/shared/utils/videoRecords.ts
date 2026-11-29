/**
 * File: videoRecords.ts
 * Path: src/renderer/src/shared/utils/videoRecords.ts
 * Description: Per-video records (the Markers list's memory, when each video was last clipped from) are kept for every
 *   video ever opened and never shrank. On launch, drop the ones for videos that are in no campaign, bank, History row or
 *   open tab. Nothing the person sees changes. Pure; the launch effect calls it.
 */
import { extractVideoId } from "./clip";

export type VideoRefs = {
  /** Each campaign's usedRanges, keyed by video id. */
  campaigns: ReadonlyArray<{ usedRanges?: Record<string, unknown> }>;
  /** The bank: campaign id to video id to clips. */
  bank: Record<string, Record<string, unknown>>;
  downloads: ReadonlyArray<{ videoId?: string }>;
  tabs: ReadonlyArray<{ url?: string }>;
};

/** Every video something still refers to. */
export function referencedVideos(r: VideoRefs): Set<string> {
  const keep = new Set<string>();
  for (const c of r.campaigns) for (const id of Object.keys(c.usedRanges ?? {})) keep.add(id);
  for (const videos of Object.values(r.bank)) for (const id of Object.keys(videos ?? {})) keep.add(id);
  for (const d of r.downloads) if (d.videoId) keep.add(d.videoId);
  for (const t of r.tabs) {
    const id = t.url ? extractVideoId(t.url) : null;
    if (id) keep.add(id);
  }
  return keep;
}

/** The record without the videos nothing refers to; the same object when nothing is dropped. */
export function pruned<T>(record: Record<string, T>, keep: ReadonlySet<string>): Record<string, T> {
  const ids = Object.keys(record);
  if (ids.every((id) => keep.has(id))) return record;
  const out: Record<string, T> = {};
  for (const id of ids) if (keep.has(id)) out[id] = record[id];
  return out;
}
