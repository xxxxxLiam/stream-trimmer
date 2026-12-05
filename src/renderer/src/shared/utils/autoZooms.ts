/**
 * File: autoZooms.ts
 * Path: src/renderer/src/shared/utils/autoZooms.ts
 * Description: Auto-edit phase 1 item 3, calmed on 5 Dec and sized to Liam's own Never Dependent edit (wide 3.2,
 *   punched in 4.0 = x1.25, level held about 4 s): the picture alternates between wide and a
 *   slight punch-in, changing only at a cut that starts a new sentence and no more often than every
 *   few seconds, so a clip cut at every pause does not pop on every piece. Takes the kept ranges
 *   `pauseCuts.ts` produces. Pure: no storage, no React, no ffmpeg; fcpxml.ts writes each zoomed piece
 *   as a held scale.
 */
import type { TimeRange } from "./transcriptWords";

const SENTENCE_END = /[.?!]$/;

export const PUNCH_IN_SCALE = 1.25;

export interface ZoomKeyframe {
  start: number;
  end: number;
  scale: number;
}

/** The picture stays at one zoom for at least this long (finished-clip seconds) before it may change. */
export const ZOOM_MIN_HOLD_SECONDS = 4;

/**
 * Calm punch-ins. The first version zoomed at EVERY cut and released at every sentence end, and with a
 * cut at every 0.15 s pause that was a pop on nearly every piece (Liam, 5 Dec, Never Dependent: 44 pieces
 * in a minute, "all over the place"). Now the picture is at one level, wide or punched in, and changes
 * only at a cut that starts a new sentence, and only after it has held for ZOOM_MIN_HOLD_SECONDS. The
 * change happens on the cut itself, so it needs no animation: each zoomed piece is simply held at
 * `scale` for its whole length. Pieces at the wide level get no entry.
 */
export function punchInZooms(
  words: readonly { start: number; end: number; text: string }[],
  cutRanges: readonly TimeRange[],
  scale: number = PUNCH_IN_SCALE,
): ZoomKeyframe[] {
  const sorted = [...words].sort((a, b) => a.start - b.start);
  const out: ZoomKeyframe[] = [];
  let zoomedIn = false;
  let outputTime = 0;
  let lastChange = 0;
  cutRanges.forEach((r, i) => {
    const inRange = sorted.filter((w) => w.start >= r.start && w.start < r.end);
    if (i > 0 && outputTime - lastChange >= ZOOM_MIN_HOLD_SECONDS && inRange.length > 0) {
      // A new sentence starts here when the last word before this piece closed one.
      const before = [...sorted].reverse().find((w) => w.start < r.start);
      if (before && SENTENCE_END.test(before.text.trim())) {
        zoomedIn = !zoomedIn;
        lastChange = outputTime;
      }
    }
    if (zoomedIn) out.push({ start: r.start, end: r.end, scale });
    outputTime += r.end - r.start;
  });
  return out;
}
