/**
 * File: sentenceScores.ts
 * Path: src/main/features/engine/services/faceDetect/sentenceScores.ts
 * Description: Speaker-crop brief item 3 (aggregation half) — folds raw, per-sample
 *   per-track mouth-movement scores (mouthMovement.ts, one per sampled frame) into the one
 *   score-per-track-per-sentence map speakerSwitch.ts's decideSpeakerSegments expects. Pure
 *   data reduction, no pixels/ffmpeg/onnx here.
 */
import type { Sentence } from "./speakerSwitch";

export interface TrackMouthSample {
  /** Seconds from the clip's own start. */
  t: number;
  trackId: number;
  score: number;
}

/**
 * For each `sentence`, averages every sample whose `t` falls inside it, per track — an average
 * rather than a sum so a sentence sampled at a different rate (or missing a frame here or there)
 * doesn't bias a track's score just by having more samples. A track absent from a sentence (never
 * detected there) gets no entry, rather than a misleading zero.
 */
export function aggregateScoresBySentence(samples: readonly TrackMouthSample[], sentences: readonly Sentence[]): ReadonlyMap<number, number>[] {
  return sentences.map((sentence) => {
    const sums = new Map<number, { total: number; count: number }>();
    for (const s of samples) {
      if (s.t < sentence.start || s.t >= sentence.end) continue;
      const entry = sums.get(s.trackId) ?? { total: 0, count: 0 };
      entry.total += s.score;
      entry.count += 1;
      sums.set(s.trackId, entry);
    }
    const scores = new Map<number, number>();
    for (const [trackId, { total, count }] of sums) scores.set(trackId, total / count);
    return scores;
  });
}
