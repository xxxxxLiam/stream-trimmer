/**
 * File: pauseCuts.ts
 * Path: src/renderer/src/shared/utils/pauseCuts.ts
 * Description: Auto-edit phase 1, item 2 (`applyPauseCuts`): turns a clip's own section ranges
 *   into the finer ranges with pauses cut out, ready to pass straight into
 *   `captionWordsInRanges`. The pure gap-finding core (`pauseCutRanges`) moved to
 *   `src/common/utils/pauseCuts.ts` (word-timing brief, step 5) since the engine now also calls
 *   it directly on whisper-cli's own timed words; re-exported here unchanged so existing callers
 *   of this file don't need to change their imports.
 */
import type { TranscriptLine } from "./clip";
import type { TimeRange } from "./transcriptWords";
import { MIN_PIECE_SECONDS, pauseCutRanges, type PauseSetting } from "../../../../common/utils/pauseCuts";

export type { PauseSetting };
export { pauseCutRanges, MIN_PIECE_SECONDS };
export { PAUSE_SETTINGS } from "../../../../common/utils/pauseCuts";

/**
 * A clip's own section ranges, with the pauses inside each one cut out. Ranges are taken in the
 * given order (not merged or reordered — same rule as `captionWordsInRanges`, which a caller is
 * meant to feed this straight into): each section is split on its own, using only the words whose
 * midpoint falls inside it, so a word can never be claimed by two sections at once.
 */
export function applyPauseCuts(
  lines: readonly TranscriptLine[],
  ranges: readonly TimeRange[],
  setting: PauseSetting,
  minPieceSeconds: number = MIN_PIECE_SECONDS,
): TimeRange[] {
  if (setting === "off") return [...ranges];
  const out: TimeRange[] = [];
  for (const r of ranges) {
    const words: { start: number; end: number }[] = [];
    for (const l of lines) {
      for (const w of l.words ?? []) {
        const mid = (w.start + w.end) / 2;
        if (mid >= r.start && mid < r.end) words.push(w);
      }
    }
    out.push(...pauseCutRanges(words, setting, r, minPieceSeconds));
  }
  return out;
}
