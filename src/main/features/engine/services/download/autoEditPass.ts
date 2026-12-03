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
import { probeDurationSec, runProcess, segmentFileName, type Segment } from "../segments";
import { publishProgress } from "../progressChannel";
import { renderAutoEdit } from "./autoEditRender";
import { DownloadCtx } from "./jobContext";
import { Workspace } from "./workspace";

/** Whether this request's autoEdit data actually asks for anything (an empty/absent object does not). */
export function hasAutoEditWork(autoEdit: DownloadCtx["autoEdit"]): boolean {
  if (!autoEdit) return false;
  return (autoEdit.keptRanges?.length ?? 0) > 1 || Boolean(autoEdit.captionsAss);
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

  const stepNames = [...(keptRanges.length > 1 ? ["Cutting pauses"] : []), ...(assPath ? ["Adding captions"] : [])];
  let stepIndex = 0;

  // Every intermediate renderAutoEdit may leave in `clipDir` (its own workDir): trimmed pieces,
  // its concat list, and the cut-but-not-yet-captioned file. Removed whether it succeeds or fails.
  const intermediates = [
    ...keptRanges.map((_, i) => path.join(clipDir, segmentFileName(i, "mp4"))),
    path.join(clipDir, "auto-edit-cut.mp4"),
    path.join(clipDir, "auto-edit-list.txt"),
    ...(assPath ? [assPath] : []),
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

  try {
    await renderAutoEdit(
      { file: outputPath, keptRanges, assPath },
      bakedPath,
      clipDir,
      {
        run: (args) =>
          job.cancelled
            ? Promise.resolve({ code: -1, stderr: "cancelled" })
            : runProcess(resolvedFfmpeg as string, args, childEnv(), trackChild),
        probeDuration: (file) => probeDurationSec(resolvedFfmpeg as string, file),
        log: (m) => console.log(`[server] /api/download job=${jobId} auto-edit ${m}`),
      },
      (label) => {
        stepIndex += 1;
        publishProgress(jobId, {
          phase: "processing",
          percent: 99,
          message: label,
          step: { name: label, index: stepIndex, total: stepNames.length },
        });
      },
    );
  } finally {
    cleanup();
  }

  fs.rmSync(outputPath, { force: true });
  fs.renameSync(bakedPath, outputPath);
}
