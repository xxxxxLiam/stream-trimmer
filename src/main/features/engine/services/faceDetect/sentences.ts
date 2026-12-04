/**
 * File: sentences.ts
 * Path: src/main/features/engine/services/faceDetect/sentences.ts
 * Description: Speaker-crop brief's own "sentence" definition — a run of words between pauses —
 *   built purely from the word-timing brief's already-computed TimedWord[] gaps (never a new
 *   transcription/VAD call, per this brief's "depends on" note). Feeds speakerSwitch.ts, whose
 *   switch boundaries land only at these gaps.
 */
import type { TimedWord } from "../wordTiming/whisperJson";
import type { Sentence } from "./speakerSwitch";

const DEFAULT_PAUSE_GAP_SEC = 0.5;

/**
 * Splits `words` into runs with no pause of at least `pauseGapSec` between consecutive words.
 * Each sentence spans its first word's start to its last word's end. Empty input gives no
 * sentences.
 */
export function sentencesFromWords(words: readonly TimedWord[], pauseGapSec: number = DEFAULT_PAUSE_GAP_SEC): Sentence[] {
  if (words.length === 0) return [];
  const sentences: Sentence[] = [];
  let start = words[0].start;
  let end = words[0].end;
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].start - end;
    if (gap >= pauseGapSec) {
      sentences.push({ start, end });
      start = words[i].start;
    }
    end = words[i].end;
  }
  sentences.push({ start, end });
  return sentences;
}
