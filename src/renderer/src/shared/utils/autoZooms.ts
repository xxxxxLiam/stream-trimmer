/**
 * File: autoZooms.ts
 * Path: src/renderer/src/shared/utils/autoZooms.ts
 * Description: Auto-edit phase 1 (plans/free-editor-plan.md, briefs/engine-auto-edit-phase1.md),
 *   item 3: a punch-in zoom on the first sentence after a pause cut, to hide the jump the cut makes.
 *   Takes the kept ranges `pauseCuts.ts`'s `applyPauseCuts` already produces — every range after the
 *   first one starts right where a cut just happened — and finds, in the words of that range, where
 *   the first sentence (ends in . ? or !) finishes; the zoom holds from the cut to there. A range
 *   with no sentence end in it still gets a zoom, held to the range's own end. Pure: no storage, no
 *   React, no ffmpeg; the caller writes this out as a keyframed transform (fcpxml.ts, still to come).
 */
import type { TimeRange } from "./transcriptWords";

const SENTENCE_END = /[.?!]$/;

export const PUNCH_IN_SCALE = 1.1;

export interface ZoomKeyframe {
  start: number;
  end: number;
  scale: number;
}

/**
 * One punch-in zoom per cut (every range after the first in `cutRanges`), not one for the clip's
 * very first range — there was no cut to hide before it starts.
 */
export function punchInZooms(
  words: readonly { start: number; end: number; text: string }[],
  cutRanges: readonly TimeRange[],
  scale: number = PUNCH_IN_SCALE,
): ZoomKeyframe[] {
  const out: ZoomKeyframe[] = [];
  for (let i = 1; i < cutRanges.length; i++) {
    const r = cutRanges[i];
    const inRange = words
      .filter((w) => w.start >= r.start && w.start < r.end)
      .sort((a, b) => a.start - b.start);
    if (inRange.length === 0) continue;
    let end = r.end;
    for (const w of inRange) {
      if (SENTENCE_END.test(w.text.trim())) {
        end = w.end;
        break;
      }
    }
    out.push({ start: r.start, end, scale });
  }
  return out;
}
