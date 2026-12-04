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
import { faceTrackKeyframes } from "../faceDetect/faceTrack";
import { computeAutoEditFromAudio } from "../wordTiming/computeAutoEditFromAudio";
import { silenceCutRanges } from "../wordTiming/silenceCutFallback";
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
 * Word-timing brief step 5: true whenever this clip should get Clipr's own Whisper timing.
 * Pause cuts (Natural/Tight) always trigger it — Liam's card decided EVERY auto-edited clip with
 * pause cuts on gets Clipr's own timing, specifically so repeat/false-start/filler cuts can run
 * on a clip whose caption timing was already perfectly fine, not only ones lacking reliable
 * timing (PR #365's original gap). Captions-only (no pause cuts) still only falls back to a
 * Whisper run when the renderer genuinely couldn't compute them itself — there's no repeat-cut
 * upside to re-timing a clip that only wants already-well-timed captions burned in.
 */
function needsAudioTiming(autoEdit: DownloadCtx["autoEdit"]): boolean {
  if (!autoEdit) return false;
  const pauseCutsOn = Boolean(autoEdit.pauseSetting) && autoEdit.pauseSetting !== "off";
  const wantsCaptionsFallback = Boolean(autoEdit.captionsOn) && !autoEdit.captionsAss;
  return pauseCutsOn || wantsCaptionsFallback;
}

/**
 * Renders the bake into a sibling file in `clipDir`, then replaces `outputPath` with it. Runs
 * after the build (and any quality-check rebuild) is fully settled, so there is exactly one
 * finished file in `clipDir` by the time `sendClip` reads it, same as when auto-edit is off.
 */
export async function applyAutoEdit(ctx: DownloadCtx, ws: Workspace): Promise<void> {
  const { autoEdit, jobId, job, trackChild, totalSec, ext } = ctx;
  const { clipDir, outputPath } = ws;

  // Step 5: times the downloaded clip's own audio with whisper-cli whenever pause cuts are on
  // (every auto-edited clip, per Liam's card — not only ones lacking reliable caption timing),
  // or captions were asked for but the renderer couldn't compute them itself. When the renderer
  // already sent transcriptWords (reliable timing), the run is aligned against them so the
  // caption's own spelling wins while Whisper's timing and repeat-cut detection still apply.
  // Never throws — a missing/failing whisper-cli keeps whatever the renderer already computed
  // (if any), or falls back further to step 8's cruder ffmpeg silencedetect-based pause cut when
  // there was nothing to fall back to (captions still skip, with PR #365's existing plain-words
  // warning explaining why) — never a failed download, and never worse than today's result.
  let effectiveAutoEdit = autoEdit;
  if (needsAudioTiming(autoEdit)) {
    publishProgress(jobId, { phase: "processing", percent: 99, message: "Timing words", step: { name: "Timing words", index: 1, total: 1 } });
    const fromAudio = await computeAutoEditFromAudio(outputPath, clipDir, totalSec, {
      pauseSetting: autoEdit!.pauseSetting,
      captionsOn: autoEdit!.captionsOn,
      captionChars: autoEdit!.captionChars,
      captionWords: autoEdit!.captionWords,
      vertical: autoEdit!.vertical,
      transcriptWords: autoEdit!.transcriptWords,
      burnCaptionStyle: autoEdit!.burnCaptionStyle,
    });
    if (fromAudio) {
      effectiveAutoEdit = { ...autoEdit, keptRanges: fromAudio.keptRanges ?? autoEdit!.keptRanges, captionsAss: fromAudio.captionsAss ?? autoEdit!.captionsAss };
      ctx.autoEditWords = fromAudio.words; // step 7: saved with the clip for "Send to an editor" to reuse later.
    } else if (!autoEdit!.keptRanges?.length && !autoEdit!.captionsAss) {
      // Nothing usable existed before this attempt (the original gap) — fall back to a cruder
      // pause cut rather than nothing. When the renderer HAD already computed good keptRanges/
      // captionsAss (the "every clip" case, re-timing on top of an already-working result),
      // keep those as-is instead — a failed re-time must never leave a clip worse off than before.
      const setting = autoEdit!.pauseSetting;
      if (setting && setting !== "off") {
        const viaSilence = await silenceCutRanges(resolvedFfmpeg as string, outputPath, totalSec, setting);
        if (viaSilence) effectiveAutoEdit = { ...autoEdit, keptRanges: viaSilence };
      }
    }
  }

  if (!hasAutoEditWork(effectiveAutoEdit)) return;

  const keptRanges: Segment[] = effectiveAutoEdit!.keptRanges?.length ? effectiveAutoEdit!.keptRanges : [{ start: 0, end: totalSec }];
  const assPath = effectiveAutoEdit!.captionsAss ? path.join(clipDir, "auto-edit-captions.ass") : undefined;
  if (assPath) fs.writeFileSync(assPath, effectiveAutoEdit!.captionsAss!, "utf8");
  const bakedPath = path.join(clipDir, `auto-edit-output.${ext}`);
  const verticalPath = path.join(clipDir, `auto-edit-vertical.${ext}`);
  const sendCmdPath = path.join(clipDir, "vertical-crop.cmds");

  const stepNames = [
    ...(keptRanges.length > 1 ? ["Cutting pauses"] : []),
    ...(effectiveAutoEdit!.vertical ? ["Cropping to vertical"] : []),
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
    ...(effectiveAutoEdit!.vertical ? [verticalPath, sendCmdPath] : []),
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
  const beforeCaptions = effectiveAutoEdit!.vertical
    ? async (current: string) => {
        onStep("Cropping to vertical");
        const dims = probeVideoDimensions(resolvedFfmpeg as string, current);
        if (!dims) throw new Error("Could not read the finished clip's frame size to crop it to vertical.");
        const keyframes = await faceTrackKeyframes(current, VERTICAL_WIDTH / VERTICAL_HEIGHT, { ffmpegBin: resolvedFfmpeg as string });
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
