/**
 * File: autoEditRender.ts
 * Path: src/main/features/engine/services/download/autoEditRender.ts
 * Description: Auto-edit phase 1 item 5: the second, separate render pass that turns the
 *   already-joined finished clip into the auto-edited MP4. Liam's own decision (2 Dec): the
 *   default export is this baked file; "Send to an editor" stays a separate option and
 *   today's own clip file (`input.file`) is never modified by this. Cuts the pauses actually
 *   out of the bytes, reusing the same local-trim-and-concat-join primitives a normal
 *   multi-segment download already uses (trimArgs.ts, segments.ts), then burns in an ASS
 *   subtitle file (burnCaptionAss.ts, built by the renderer) if one is given.
 */
import fs from "node:fs";
import path from "node:path";
import { localTrimArgs } from "../../utils/trimArgs";
import { joinSegments, segmentFileName, type JoinDeps, type Segment } from "../segments";

export interface AutoEditRenderInput {
  /** The already-joined, full finished clip (today's own file; never modified). */
  file: string;
  /** Ranges of `file`'s own 0-based timeline to keep. One range covering the whole file means no cut. */
  keptRanges: readonly Segment[];
  /** An ASS subtitle file's path to burn in, or none. */
  assPath?: string;
}

export interface AutoEditRenderResult {
  cut: boolean;
  captioned: boolean;
}

/** libass reads the filter's own argument through its own escaper, so `:` (the drive-letter/option separator) and `\` need doubling up first. */
function escapeAssFilterPath(assPath: string): string {
  return assPath.replace(/\\/g, "/").replace(/:/g, "\\:");
}

function burnArgs(source: string, assPath: string, out: string): string[] {
  return ["-y", "-i", source, "-vf", `ass=${escapeAssFilterPath(assPath)}`, "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-c:a", "copy", "-movflags", "+faststart", out];
}

function runFailure(label: string, code: number | null, stderr: string): Error {
  const tail = stderr.trim().split(/\r?\n/).slice(-6).join("\n");
  const err = new Error(tail || `ffmpeg (${label}) exited with code ${code}`) as Error & { autoEditFailed?: boolean };
  err.autoEditFailed = true;
  return err;
}

/**
 * Writes the auto-edited file to `output`. All intermediates go in `workDir`, never in
 * `input.file`'s own directory, so the clip the person already has is never at risk.
 */
export async function renderAutoEdit(
  input: AutoEditRenderInput,
  output: string,
  workDir: string,
  deps: JoinDeps,
  /** Fired right as each named stage starts, for the Export row's `step` field. */
  onStep?: (label: string) => void,
  /**
   * Runs after cutting, before captions are burned in — item 6's vertical crop needs this slot:
   * a caption baked onto the ORIGINAL 16:9 frame could sit outside a crop centered on an
   * off-center face, so the crop has to happen first and the caption (already built for
   * whichever frame size the renderer knows the final one will be) burns onto the cropped file.
   * Returns the path captions should burn onto; defaults to the just-cut (or original) file.
   */
  beforeCaptions?: (current: string) => Promise<string>,
): Promise<AutoEditRenderResult> {
  const cutting = input.keptRanges.length > 1;
  let current = input.file;

  if (cutting) {
    onStep?.("Cutting pauses");
    const pieces = input.keptRanges.map((_, i) => path.join(workDir, segmentFileName(i, "mp4")));
    for (let i = 0; i < input.keptRanges.length; i++) {
      const { code, stderr } = await deps.run(localTrimArgs(current, input.keptRanges[i], pieces[i]));
      if (code !== 0 || !fs.existsSync(pieces[i])) throw runFailure("trim", code, stderr);
    }
    const expectedSec = input.keptRanges.reduce((sum, r) => sum + (r.end - r.start), 0);
    const cutOutput = path.join(workDir, "auto-edit-cut.mp4");
    await joinSegments(pieces, cutOutput, path.join(workDir, "auto-edit-list.txt"), expectedSec, { isAudio: false }, deps);
    current = cutOutput;
  }

  if (beforeCaptions) current = await beforeCaptions(current);

  if (input.assPath) {
    onStep?.("Adding captions");
    const { code, stderr } = await deps.run(burnArgs(current, input.assPath, output));
    if (code !== 0 || !fs.existsSync(output)) throw runFailure("captions", code, stderr);
  } else if (current !== output) {
    fs.copyFileSync(current, output);
  }

  return { cut: cutting, captioned: Boolean(input.assPath) };
}
