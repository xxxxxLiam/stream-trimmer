/**
 * File: holdKeyframes.ts
 * Path: src/main/features/engine/services/faceDetect/holdKeyframes.ts
 * Description: Speaker-crop brief item 6 — the Final Cut handoff needs each speaker switch to
 *   CUT, not glide: FCPXML's own `<keyframe>` has no "hold" attribute this project trusts (the
 *   DTD is strict enough elsewhere that guessing at `interp="hold"` is riskier than this), so
 *   instead we insert one extra keyframe a frame before each switch, holding the OLD speaker's
 *   position — the interpolation then has nowhere to go but flat until the cut, then jumps.
 *   Pure data transform on the already-smoothed CropKeyframe[] track; no FCPXML knowledge here.
 */

import type { CropKeyframe } from "./faceCropSmoothing";

/**
 * For each `switchTime`, inserts a keyframe at `switchTime - frameDurationSec` holding whatever
 * position was active immediately before the switch, so a Final Cut interpolation has already
 * arrived at the old position one frame early and the actual cut lands as a jump, not a glide.
 * `keyframes` must be in time order. A switch with no earlier keyframe to hold (e.g. before the
 * track's first sample) is skipped — there is nothing yet to hold a position on.
 */
export function insertHoldKeyframes(keyframes: readonly CropKeyframe[], switchTimes: readonly number[], frameDurationSec: number): CropKeyframe[] {
  if (keyframes.length === 0 || switchTimes.length === 0) return [...keyframes];

  const out: CropKeyframe[] = [...keyframes];
  for (const switchTime of switchTimes) {
    // The last real sample strictly before this switch — that's the position to hold.
    let holdValue: CropKeyframe | null = null;
    for (const k of out) {
      if (k.t < switchTime) holdValue = k;
      else break;
    }
    if (!holdValue) continue;

    const holdTime = switchTime - frameDurationSec;
    if (holdTime <= holdValue.t) continue; // no room for a hold frame before the prior sample

    const insertAt = out.findIndex((k) => k.t >= holdTime);
    const holdKeyframe: CropKeyframe = { t: holdTime, x: holdValue.x, y: holdValue.y };
    if (insertAt === -1) {
      out.push(holdKeyframe);
    } else if (out[insertAt].t === holdTime) {
      out[insertAt] = holdKeyframe; // an existing sample at exactly this time just gets pinned to the hold value
    } else {
      out.splice(insertAt, 0, holdKeyframe);
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
