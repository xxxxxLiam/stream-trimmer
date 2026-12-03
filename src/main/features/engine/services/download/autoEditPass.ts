/**
 * File: autoEditPass.ts
 * Path: src/main/features/engine/services/download/autoEditPass.ts
 * Description: Auto-edit phase 1 item 5: runs renderAutoEdit on a job's own finished clip and
 *   swaps it in as the delivered file. Liam's own decision (3 Dec): only the baked file is kept —
 *   no second "original" file. "Send to an editor" rebuilds the uncut version fresh at that point
 *   instead (a separate feature, outside the download route).
 */
import fs from "node:fs";
import path from "node:path";
import { childEnv, resolvedFfmpeg } from "../binaries";
import { probeDurationSec, probeVideoDimensions, runProcess, segmentFileName, type Segment } from "../segments";
import { publishProgress } from "../progressChannel";
import { renderAutoEdit } from "./autoEditRender";
import { renderVerticalCrop } from "./verticalCropRender";
import { sampleFaceTrack } from "../faceDetect/frameSampler";
import { smoothFaceTrack, type CropKeyframe } from "../faceDetect/faceCropSmoothing";
import { DownloadCtx } from "./jobContext";
import { Workspace } from "./workspace";

/** The brief's fixed vertical output size (item 4, briefs/engine-auto-edit-phase1.md). */
const VERTICAL_WIDTH = 1080;
const VERTICAL_HEIGHT = 1920;

/** Whether this request's autoEdit data actually asks for anything (an empty/absent object does not). */
export function hasAutoEditWork(autoEdit: DownloadCtx["autoEdit"]): boolean {
  if (!autoEdit) return false;
  return (autoEdit.keptRanges?.length ?? 0) > 1 || Boolean(autoEdit.captionsAss) || Boolean(autoEdit.vertical);
}

/**
 * Renders the bake into a sibling file in `clipDir`, then replaces `outputPath` with it. Runs
 * after the build (and any quality-check rebuild) is fully settled, so there is exactly one
 * finished file in `clipDir` by the time `sendClip` reads it, same as when auto-edit is off.
 */
export async function applyAutoEdit(ctx: DownloadCtx, ws: Workspace): Promise<void> {
  const { autoEdit, jobId, job, trackChild, totalSec, ext } = ctx;
  if (!hasAutoEditWork(autoEdit)) return;
  const { clipDir, outputPath } = ws;

  const keptRanges: Segment[] = autoEdit!.keptRanges?.length ? autoEdit!.keptRanges : [{ start: 0, end: totalSec }];
  const assPath = autoEdit!.captionsAss ? path.join(clipDir, "auto-edit-captions.ass") : undefined;
  if (assPath) fs.writeFileSync(assPath, autoEdit!.captionsAss!, "utf8");
  const bakedPath = path.join(clipDir, `auto-edit-output.${ext}`);
  const verticalPath = path.join(clipDir, `auto-edit-vertical.${ext}`);
  const sendCmdPath = path.join(clipDir, "vertical-crop.cmds");

  const stepNames = [
    ...(keptRanges.length > 1 ? ["Cutting pauses"] : []),
    ...(autoEdit!.vertical ? ["Cropping to vertical"] : []),
    ...(assPath ? ["Adding captions"] : []),
  ];
  let stepIndex = 0;

  // Every intermediate renderAutoEdit may leave in `clipDir` (its own workDir): trimmed pieces,
  // its concat list, the cut-but-not-yet-cropped-or-captioned file, and (vertical) the cropped
  // file before captions and its sendcmd script. Removed whether it succeeds or fails.
  const intermediates = [
    ...keptRanges.map((_, i) => path.join(clipDir, segmentFileName(i, "mp4"))),
    path.join(clipDir, "auto-edit-cut.mp4"),
    path.join(clipDir, "auto-edit-list.txt"),
    ...(assPath ? [assPath] : []),
    ...(autoEdit!.vertical ? [verticalPath, sendCmdPath] : []),
  ];
  const cleanup = () => {
    for (const f of intermediates) {
      try {
        fs.rmSync(f, { force: true });
      } catch {
        /* ignore */
      }
    }
  };

  const onStep = (label: string) => {
    stepIndex += 1;
    publishProgress(jobId, {
      phase: "processing",
      percent: 99,
      message: label,
      step: { name: label, index: stepIndex, total: stepNames.length },
    });
  };
  const run = (args: string[]) =>
    job.cancelled ? Promise.resolve({ code: -1, stderr: "cancelled" }) : runProcess(resolvedFfmpeg as string, args, childEnv(), trackChild);

  // Crop to vertical BEFORE any caption burns in: a caption positioned for the original 16:9
  // frame could sit outside a crop centered on an off-center face. The caption ASS the renderer
  // sent is already built for whichever frame size this will leave (autoEditPayload.ts picks the
  // canvas by the same verticalOn flag), so by the time renderAutoEdit gets to burning it in, the
  // file it's burning onto is already the right shape.
  const beforeCaptions = autoEdit!.vertical
    ? async (current: string) => {
        onStep("Cropping to vertical");
        const dims = probeVideoDimensions(resolvedFfmpeg as string, current);
        if (!dims) throw new Error("Could not read the finished clip's frame size to crop it to vertical.");
        const samples = await sampleFaceTrack(resolvedFfmpeg as string, current, dims.width, dims.height);
        // No face found anywhere (a screen-share, an empty room, a detector miss on every
        // sample): fall back to a single centered keyframe rather than the crop filter's own
        // top-left-pinned default.
        const keyframes: CropKeyframe[] =
          samples.length > 0
            ? smoothFaceTrack(samples, { sourceWidth: dims.width, sourceHeight: dims.height, cropAspect: VERTICAL_WIDTH / VERTICAL_HEIGHT })
            : [{ t: 0, x: 0.5, y: 0.5 }];
        await renderVerticalCrop(current, verticalPath, clipDir, keyframes, dims.width, dims.height, VERTICAL_WIDTH, VERTICAL_HEIGHT, { run });
        return verticalPath;
      }
    : undefined;

  try {
    await renderAutoEdit(
      { file: outputPath, keptRanges, assPath },
      bakedPath,
      clipDir,
      { run, probeDuration: (file) => probeDurationSec(resolvedFfmpeg as string, file), log: (m) => console.log(`[server] /api/download job=${jobId} auto-edit ${m}`) },
      onStep,
      beforeCaptions,
    );
  } finally {
    cleanup();
  }

  fs.rmSync(outputPath, { force: true });
  fs.renameSync(bakedPath, outputPath);
}
