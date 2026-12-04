import assert from "node:assert/strict";
import test from "node:test";
import { assignFaceTracks, resetTrackIds, type FaceTrackState, type TrackedDetection } from "./faceTracks";

function det(x: number, y: number, score = 0.9): TrackedDetection {
  return { x, y, score };
}

test("one detection starts one new track", () => {
  resetTrackIds();
  const tracks = assignFaceTracks([], [det(0.2, 0.5)], 0.5);
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].last.x, 0.2);
  assert.equal(tracks[0].age, 0);
});

test("two people stay two separate tracks across frames, each keeping its own identity", () => {
  resetTrackIds();
  let tracks: FaceTrackState<TrackedDetection>[] = assignFaceTracks([], [det(0.2, 0.5), det(0.8, 0.5)], 0.5);
  assert.equal(tracks.length, 2);
  const [leftId, rightId] = [tracks[0].id, tracks[1].id];
  // Next frame: both move slightly, still clearly nearest to their own previous position.
  tracks = assignFaceTracks(tracks, [det(0.21, 0.5), det(0.79, 0.5)], 0.1);
  assert.equal(tracks.length, 2);
  const left = tracks.find((t) => t.id === leftId);
  const right = tracks.find((t) => t.id === rightId);
  assert.ok(left && Math.abs(left.last.x - 0.21) < 1e-9);
  assert.ok(right && Math.abs(right.last.x - 0.79) < 1e-9);
});

test("a third face is dropped once maxTracks (default 2) is already full", () => {
  resetTrackIds();
  const tracks = assignFaceTracks([], [det(0.1, 0.5), det(0.5, 0.5), det(0.9, 0.5)], 0.5);
  assert.equal(tracks.length, 2, "only the two highest-scoring detections should become tracks");
});

test("a track not seen for longer than maxAge is dropped, not held forever on a stale position", () => {
  resetTrackIds();
  let tracks = assignFaceTracks([], [det(0.2, 0.5)], 0.5);
  assert.equal(tracks.length, 1);
  // No detections for 3 seconds — past the default 2s maxAge.
  tracks = assignFaceTracks(tracks, [], 3);
  assert.equal(tracks.length, 0, "a track unseen past maxAge should be dropped");
});

test("negative control: without greedy nearest-first ordering, a closer track could lose its match to a farther one that happened to be matched first", () => {
  resetTrackIds();
  // Track A at 0.50, track B at 0.52 — both plausible matches for a detection at 0.51, but A is closer.
  const tracks: FaceTrackState<TrackedDetection>[] = [
    { id: 0, last: det(0.5, 0.5), age: 0 },
    { id: 1, last: det(0.52, 0.5), age: 0 },
  ];
  const updated = assignFaceTracks(tracks, [det(0.51, 0.5)], 0.1, { maxMatchDistance: 0.05 });
  const matchedTrack = updated.find((t) => t.last.x === 0.51);
  assert.equal(matchedTrack?.id, 0, "the detection should match the genuinely nearest track (id 0), proving pairs are sorted by distance before assignment");
});
