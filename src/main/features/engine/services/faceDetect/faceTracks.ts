/**
 * File: faceTracks.ts
 * Path: src/main/features/engine/services/faceDetect/faceTracks.ts
 * Description: Speaker-crop brief item 1 — extends #366's single nearest-position pick
 *   (pickFace in yunetDecode.ts, still used by the plain "follow the one face" path) into
 *   tracking a SMALL LIST of faces (one per person), by greedy nearest-neighbour matching each
 *   frame's detections onto the existing tracks. Pure position math, same 0-1 source-fraction
 *   space as faceCropSmoothing.ts's FaceSample — no onnxruntime here either.
 */

export interface TrackedDetection {
  x: number;
  y: number;
  score: number;
}

export interface FaceTrackState<T extends TrackedDetection> {
  /** Stable index into the track list — callers key mouth scores/samples off this, not array position (which can shift as tracks are added/dropped). */
  id: number;
  last: T;
  /** Seconds since this track was last matched to a real detection — for dropping stale tracks. */
  age: number;
}

export interface AssignTracksOptions {
  /** Detections farther than this (0-1 source-fraction units) from every existing track never match an existing one — they start a new track instead (space for a second person to appear mid-clip). */
  maxMatchDistance?: number;
  /** Track list is capped here — brief only ever needs "a small list", not unbounded tracking of a busy background. */
  maxTracks?: number;
  /** A track not matched for longer than this (seconds) is dropped rather than held forever on a stale position. */
  maxAge?: number;
}

const DEFAULT_MAX_MATCH_DISTANCE = 0.2; // 0-1 fraction of the frame
const DEFAULT_MAX_TRACKS = 2; // the brief's own case: two people in frame
const DEFAULT_MAX_AGE = 2; // seconds

let nextTrackId = 0;
/** Reset between independent runs (e.g. tests, or a new clip) so ids stay small and predictable. */
export function resetTrackIds(): void {
  nextTrackId = 0;
}

/**
 * Matches `detections` (one frame's worth) onto `tracks` (the previous frame's state) by nearest
 * distance, greedily (closest pair first, so one track never "steals" a match another track was
 * genuinely closer to). Unmatched detections start a new track, up to `maxTracks`. Tracks not
 * matched this frame age by `dt` seconds and are dropped once stale past `maxAge`.
 */
export function assignFaceTracks<T extends TrackedDetection>(
  tracks: readonly FaceTrackState<T>[],
  detections: readonly T[],
  dt: number,
  opts: AssignTracksOptions = {},
): FaceTrackState<T>[] {
  const maxMatchDistance = opts.maxMatchDistance ?? DEFAULT_MAX_MATCH_DISTANCE;
  const maxTracks = opts.maxTracks ?? DEFAULT_MAX_TRACKS;
  const maxAge = opts.maxAge ?? DEFAULT_MAX_AGE;

  const distSq = (a: TrackedDetection, b: TrackedDetection) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const pairs: { trackIdx: number; detIdx: number; d: number }[] = [];
  tracks.forEach((t, trackIdx) =>
    detections.forEach((d, detIdx) => {
      const dist = Math.sqrt(distSq(t.last, d));
      if (dist <= maxMatchDistance) pairs.push({ trackIdx, detIdx, d: dist });
    }),
  );
  pairs.sort((a, b) => a.d - b.d);

  const matchedTrack = new Set<number>();
  const matchedDet = new Set<number>();
  const updated: FaceTrackState<T>[] = tracks.map((t) => ({ ...t, age: t.age + dt }));
  for (const { trackIdx, detIdx } of pairs) {
    if (matchedTrack.has(trackIdx) || matchedDet.has(detIdx)) continue;
    matchedTrack.add(trackIdx);
    matchedDet.add(detIdx);
    updated[trackIdx] = { ...updated[trackIdx], last: detections[detIdx], age: 0 };
  }

  const survivors = updated.filter((t) => t.age <= maxAge);
  const unmatchedDets = detections.filter((_, i) => !matchedDet.has(i));
  // New tracks only fill remaining capacity, highest-scoring detection first (so a strong new
  // face wins a free slot over a weak one if both appear in the same frame).
  const freeSlots = Math.max(0, maxTracks - survivors.length);
  const newTracks = [...unmatchedDets]
    .sort((a, b) => b.score - a.score)
    .slice(0, freeSlots)
    .map((d) => ({ id: nextTrackId++, last: d, age: 0 }));
  return [...survivors, ...newTracks];
}
