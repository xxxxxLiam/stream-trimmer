/**
 * File: faceTrack.ts
 * Path: src/main/features/engine/services/faceDetect/faceTrack.ts
 * Description: Auto-edit phase 1 items 4-5a: the sample-then-smooth pipeline shared by both
 *   vertical-crop consumers — the baked-MP4 render (autoEditPass.ts, against the finished clip)
 *   and the FCPXML handoff (editorHandlers.ts, against the rebuilt uncut clip handoffRebuild.ts
 *   hands Final Cut). Probes the file's own frame size, samples faces with one ffmpeg process,
 *   then smooths the track into crop keyframes — falling back to a single centered keyframe
 *   when no face is found anywhere (a screen-share, an empty room, a detector miss on every
 *   sample), same as the baked path always has.
 */
import { probeVideoDimensions } from "../segments";
import { sampleFaceTrack } from "./frameSampler";
import { smoothFaceTrack, type CropKeyframe } from "./faceCropSmoothing";

export interface FaceTrackDeps {
  ffmpegBin: string;
}

const CENTERED: CropKeyframe[] = [{ t: 0, x: 0.5, y: 0.5 }];

/** Crop keyframes for `file`'s own vertical crop, at the given width/height aspect. */
export async function faceTrackKeyframes(file: string, cropAspect: number, deps: FaceTrackDeps): Promise<CropKeyframe[]> {
  const dims = probeVideoDimensions(deps.ffmpegBin, file);
  if (!dims) throw new Error("Could not read the clip's frame size to track a face for the vertical crop.");
  const samples = await sampleFaceTrack(deps.ffmpegBin, file, dims.width, dims.height);
  return samples.length > 0
    ? smoothFaceTrack(samples, { sourceWidth: dims.width, sourceHeight: dims.height, cropAspect })
    : CENTERED;
}
