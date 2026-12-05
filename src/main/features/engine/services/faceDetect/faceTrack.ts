/**
 * File: faceTrack.ts
 * Path: src/main/features/engine/services/faceDetect/faceTrack.ts
 * Description: Auto-edit phase 1 items 4-5a (+ speaker-crop brief): the sample-then-smooth
 *   pipeline shared by both vertical-crop consumers — the baked-MP4 render (autoEditPass.ts,
 *   against the finished clip) and the FCPXML handoff (editorHandlers.ts, against the rebuilt
 *   uncut clip handoffRebuild.ts hands Final Cut). Probes the file's own frame size, samples
 *   faces with one ffmpeg process, then smooths the track into crop keyframes — falling back to
 *   a single centered keyframe when no face is found anywhere (a screen-share, an empty room, a
 *   detector miss on every sample), same as the baked path always has.
 *
 *   When `words` (the word-timing brief's own TimedWord[]) is passed, switches to the
 *   speaker-crop path (items 1-5): multiple face tracks, per-sentence mouth-movement scoring,
 *   and hard-cut speaker segments, each independently smoothed so the cut between them is a
 *   jump, not a pan (ffmpeg's `sendcmd` already never interpolates between lines — see
 *   verticalCropRender.ts — so simply resetting the smoother at each segment boundary is enough).
 *   With no `words`, or when speaker tracking only ever finds one track, falls back to the
 *   original single-face path unchanged (brief item 7).
 *
 *   `forFinalCut` (brief item 6): the baked-MP4 path's own `sendcmd` script already jumps
 *   between keyframes with no interpolation (verticalCropRender.ts), so a segment switch there
 *   is already a hard cut for free. FCPXML's `<keyframe>` has no such guarantee — Final Cut
 *   would glide between the old and new positions — so for that path only, an extra keyframe is
 *   inserted one frame before each switch holding the old position (holdKeyframes.ts), leaving
 *   the interpolator nowhere to go but flat until the cut actually lands.
 */
import { probeVideoDimensions } from "../segments";
import { sampleFaceTrack, sampleSpeakerFaceTracks } from "./frameSampler";
import { smoothFaceTrack, type CropKeyframe, type FaceSample } from "./faceCropSmoothing";
import { sentencesFromWords } from "./sentences";
import { aggregateScoresBySentence } from "./sentenceScores";
import { decideSpeakerSegments, type SpeakerSegment, type SpeakerSwitchOptions } from "./speakerSwitch";
import { insertHoldKeyframes } from "./holdKeyframes";
import type { TimedWord } from "../wordTiming/whisperJson";

export interface FaceTrackDeps {
  ffmpegBin: string;
}

export interface FaceTrackOptions {
  /** The word-timing brief's own TimedWord[] — when given, enables speaker-aware switching between multiple tracked faces (speaker-crop brief). */
  words?: readonly TimedWord[];
  switchOpts?: SpeakerSwitchOptions;
  /** Brief item 6: insert hold keyframes before each speaker switch, for the Final Cut handoff path only. */
  forFinalCut?: boolean;
  /** Called with who speaks when, once two or more faces were tracked and speakers were decided (nothing is called for a single face). */
  onSpeakers?: (segments: SpeakerSegment[]) => void;
  /** One video frame, in seconds — for sizing the hold keyframe's offset before each switch. Defaults to a 30fps frame. */
  frameDurationSec?: number;
}

const CENTERED: CropKeyframe[] = [{ t: 0, x: 0.5, y: 0.5 }];
const DEFAULT_FRAME_DURATION_SEC = 1 / 30;

/** Crop keyframes for `file`'s own vertical crop, at the given width/height aspect. See `FaceTrackOptions` for the speaker-crop and Final Cut hold-keyframe options. */
export async function faceTrackKeyframes(file: string, cropAspect: number, deps: FaceTrackDeps, opts: FaceTrackOptions = {}): Promise<CropKeyframe[]> {
  const { words, switchOpts, forFinalCut, onSpeakers, frameDurationSec = DEFAULT_FRAME_DURATION_SEC } = opts;
  const dims = probeVideoDimensions(deps.ffmpegBin, file);
  if (!dims) throw new Error("Could not read the clip's frame size to track a face for the vertical crop.");

  if (words && words.length > 0) {
    const { samplesByTrack, mouthSamples } = await sampleSpeakerFaceTracks(deps.ffmpegBin, file, dims.width, dims.height);
    if (samplesByTrack.size > 1) {
      const sentences = sentencesFromWords(words);
      if (sentences.length > 0) {
        const scoresBySentence = aggregateScoresBySentence(mouthSamples, sentences);
        const initialTrackId = [...samplesByTrack.keys()][0];
        const segments = decideSpeakerSegments(sentences, scoresBySentence, initialTrackId, switchOpts);
        onSpeakers?.(segments);
        const keyframes = segments.flatMap((segment) => {
          const trackSamples = (samplesByTrack.get(segment.trackId) ?? []).filter((s) => s.t >= segment.start && s.t < segment.end);
          return smoothFaceTrack(trackSamples, { sourceWidth: dims.width, sourceHeight: dims.height, cropAspect });
        });
        if (keyframes.length > 0) {
          if (!forFinalCut || segments.length < 2) return keyframes;
          const switchTimes = segments.slice(1).map((s) => s.start);
          return insertHoldKeyframes(keyframes, switchTimes, frameDurationSec);
        }
      }
    }
    // Only one track ever found (or no sentences/keyframes resulted) — brief item 7's unchanged
    // single-face behavior, reusing whichever track got the most samples.
    const bestTrack: FaceSample[] = [...samplesByTrack.values()].sort((a, b) => b.length - a.length)[0];
    if (bestTrack && bestTrack.length > 0) return smoothFaceTrack(bestTrack, { sourceWidth: dims.width, sourceHeight: dims.height, cropAspect });
    return CENTERED;
  }

  const samples = await sampleFaceTrack(deps.ffmpegBin, file, dims.width, dims.height);
  return samples.length > 0
    ? smoothFaceTrack(samples, { sourceWidth: dims.width, sourceHeight: dims.height, cropAspect })
    : CENTERED;
}
