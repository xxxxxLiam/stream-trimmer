/**
 * File: speakerSwitch.ts
 * Path: src/main/features/engine/services/faceDetect/speakerSwitch.ts
 * Description: Speaker-crop brief items 3-4 — decides WHICH tracked face is the active speaker
 *   over time, from per-sentence mouth-movement scores. Pure decision logic (no video/audio
 *   reading here — that's mouthMovement.ts/faceTracks.ts), so the exact rules Liam decided on
 *   cards (hard cut at a word gap, every shot >= 2s, a reply under ~1.5s never switches) are
 *   each one small, directly testable function.
 *
 *   A "sentence" here is a run of words between pauses (the word-timing brief's own word-gap
 *   data, passed in — never re-derived from audio here, per this brief's own "depends on"
 *   note). Deciding per sentence, not per frame, is what makes "switch only at a word gap"
 *   automatic: every decision boundary IS a gap between two sentences' words.
 */

export interface Sentence {
  start: number;
  end: number;
}

export interface SpeakerSwitchOptions {
  /** Liam's card: every resulting shot must be at least this long. */
  minShotSec?: number;
  /** Liam's card: a sentence shorter than this (a quick reply/interjection) never takes over as the active speaker. */
  replyMaxSec?: number;
  /** The leading track's score must beat the runner-up by at least this much to take over — otherwise the previous active track keeps it (stays sticky on a weak/ambiguous signal). */
  margin?: number;
}

export interface SpeakerSegment {
  start: number;
  end: number;
  trackId: number;
}

const DEFAULT_MIN_SHOT_SEC = 2;
const DEFAULT_REPLY_MAX_SEC = 1.5;
const DEFAULT_MARGIN = 0.15;

/** The leading track for one sentence's scores, and whether it clears `margin` over the runner-up. */
function leadingTrack(scores: ReadonlyMap<number, number>, margin: number): { trackId: number; clearsMargin: boolean } | null {
  const entries = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return null;
  const [topId, topScore] = entries[0];
  const runnerUp = entries[1]?.[1] ?? -Infinity;
  return { trackId: topId, clearsMargin: topScore - runnerUp > margin };
}

/**
 * One `SpeakerSegment` per sentence (not yet merged/filtered), each possibly repeating the
 * previous segment's trackId. `initialTrackId` is whoever starts as the active speaker (the
 * track `pickFace`/the single-track path would already have picked, when there's no reason yet
 * to prefer one over the other).
 */
export function decideSpeakerSegments(sentences: readonly Sentence[], scoresBySentence: readonly ReadonlyMap<number, number>[], initialTrackId: number, opts: SpeakerSwitchOptions = {}): SpeakerSegment[] {
  if (sentences.length === 0) return [];
  const minShotSec = opts.minShotSec ?? DEFAULT_MIN_SHOT_SEC;
  const replyMaxSec = opts.replyMaxSec ?? DEFAULT_REPLY_MAX_SEC;
  const margin = opts.margin ?? DEFAULT_MARGIN;

  // Pass 1: a raw, un-throttled preference per sentence — a reply, or a leader that doesn't
  // clear the margin, means "no opinion, keep whatever the sentence before it preferred" (never
  // directly "the current active speaker", which is what we're still solving for).
  const rawPreference: number[] = [];
  let lastPreference = initialTrackId;
  for (let i = 0; i < sentences.length; i++) {
    const duration = sentences[i].end - sentences[i].start;
    const isReply = duration < replyMaxSec;
    const lead = leadingTrack(scoresBySentence[i] ?? new Map(), margin);
    if (!isReply && lead && lead.clearsMargin) lastPreference = lead.trackId;
    rawPreference.push(lastPreference);
  }

  // Pass 2: merge sentences sharing a raw preference into naive segments (no minimum-length
  // enforcement yet), then fold any segment shorter than minShotSec into its PREVIOUS segment
  // (so it never becomes its own too-short shot) and recheck, since folding one short segment
  // away can itself leave a now-merged neighbour still too short.
  type RawSegment = { start: number; end: number; trackId: number };
  let segments: RawSegment[] = [];
  sentences.forEach((s, i) => {
    const prev = segments[segments.length - 1];
    if (prev && prev.trackId === rawPreference[i]) prev.end = s.end;
    else segments.push({ start: s.start, end: s.end, trackId: rawPreference[i] });
  });

  let changed = true;
  while (changed && segments.length > 1) {
    changed = false;
    const next: RawSegment[] = [segments[0]];
    for (let i = 1; i < segments.length; i++) {
      const seg = segments[i];
      const tooShort = seg.end - seg.start < minShotSec;
      const last = next[next.length - 1];
      if (tooShort) {
        // Absorbed into the previous (still-kept) segment's speaker — the switch to this one
        // never happens at all, which is exactly "drop a switch that would leave a shot under
        // the minimum", rather than keeping a visible too-short shot and trimming it after.
        last.end = seg.end;
        changed = true;
      } else if (last.trackId === seg.trackId) {
        last.end = seg.end; // adjacent segments can end up sharing a trackId after an absorption above
      } else {
        next.push({ ...seg });
      }
    }
    segments = next;
  }

  return segments.map((s) => ({ start: s.start, end: s.end, trackId: s.trackId }));
}
