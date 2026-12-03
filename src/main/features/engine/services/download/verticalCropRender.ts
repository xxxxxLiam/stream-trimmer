/**
 * File: verticalCropRender.ts
 * Path: src/main/features/engine/services/download/verticalCropRender.ts
 * Description: Auto-edit phase 1 item 6 (vertical crop), baked-MP4 half: turns the smoothed
 *   CropKeyframe[] track (faceCropSmoothing.ts) into an animated ffmpeg crop over the finished
 *   clip. ffmpeg's crop filter takes a single fixed box per run, so an animated pan drives it at
 *   runtime instead, through the sendcmd filter — proven against the real ffmpeg binary here
 *   (sendcmd+crop with two keyframes a second apart genuinely moved the sampled crop region,
 *   confirmed by a low SSIM between frames taken before/after the move). A single eval
 *   expression with one `between()`/lerp term per keyframe was the other option, but a 10-minute
 *   clip sampled every 0.5s is ~1200 keyframes — long enough on the command line to risk hitting
 *   an OS argument-length limit or a slow expression parse; a sendcmd file has neither problem.
 */
import fs from "node:fs";
import path from "node:path";
import { cropBoxFraction, type CropKeyframe } from "../faceDetect/faceCropSmoothing";

export interface CropBoxPixels {
  width: number;
  height: number;
}

/** Even dimensions (x264/yuv420p needs them), sized to the crop's own aspect within the source frame. */
export function cropBoxPixelsFor(sourceWidth: number, sourceHeight: number, cropAspect: number): CropBoxPixels {
  const { widthFrac, heightFrac } = cropBoxFraction(sourceWidth, sourceHeight, cropAspect);
  const evenDown = (n: number) => Math.max(2, Math.floor(n / 2) * 2);
  return { width: evenDown(sourceWidth * widthFrac), height: evenDown(sourceHeight * heightFrac) };
}

/** A keyframe's center, clamped so the crop box of `box` never runs off a sourceWidth x sourceHeight frame. */
function clampedTopLeft(k: CropKeyframe, box: CropBoxPixels, sourceWidth: number, sourceHeight: number): { x: number; y: number } {
  const x = Math.round(k.x * sourceWidth - box.width / 2);
  const y = Math.round(k.y * sourceHeight - box.height / 2);
  return { x: Math.min(Math.max(0, x), sourceWidth - box.width), y: Math.min(Math.max(0, y), sourceHeight - box.height) };
}

/**
 * The sendcmd script driving the crop filter's `x`/`y` over time. One pair of commands per
 * keyframe; ffmpeg interpolates nothing on its own between sendcmd lines, so the crop position
 * actually jumps at each line rather than panning smoothly between them — fine here, since
 * faceCropSmoothing.ts already emits one sample roughly every frame-sampling interval (2/sec by
 * default) with its own speed cap already applied, so consecutive keyframes are already close.
 */
export function cropSendCmdScript(keyframes: readonly CropKeyframe[], box: CropBoxPixels, sourceWidth: number, sourceHeight: number): string {
  return keyframes
    .map((k) => {
      const { x, y } = clampedTopLeft(k, box, sourceWidth, sourceHeight);
      const t = k.t.toFixed(3);
      // sendcmd's target is the FILTER NAME (as it appears in the graph, "crop@mycrop"), not the
      // bare instance label after the "@" — "mycrop" alone never matches, so the crop silently
      // never receives a command and stays at its initial position the whole render.
      return `${t} crop@mycrop x '${x}';\n${t} crop@mycrop y '${y}';`;
    })
    .join("\n");
}

/** ffmpeg args for the crop + scale-to-output render. `sendCmdPath` must already hold `cropSendCmdScript`'s output. */
export function verticalCropArgs(source: string, sendCmdPath: string, box: CropBoxPixels, outputWidth: number, outputHeight: number, output: string): string[] {
  const filter = `sendcmd=f=${escapeFilterPath(sendCmdPath)},crop@mycrop=${box.width}:${box.height}:0:0,scale=${outputWidth}:${outputHeight}`;
  return ["-y", "-i", source, "-filter_complex", filter, "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-c:a", "copy", "-movflags", "+faststart", output];
}

/** ffmpeg filter arguments read a `:`-separated option list, so a path's own `:`/`\` need escaping first (same rule as the ASS burn-in filter). */
function escapeFilterPath(p: string): string {
  return p.replace(/\\/g, "/").replace(/:/g, "\\:");
}

export interface RunDeps {
  run(args: string[]): Promise<{ code: number | null; stderr: string }>;
}

/**
 * Writes the sendcmd script to `workDir` and runs the crop+scale render. `source` is the
 * already pause-cut (and, separately, captioned) finished clip; `output` must differ from
 * `source`, same convention as the rest of the auto-edit render pass.
 */
export async function renderVerticalCrop(
  source: string,
  output: string,
  workDir: string,
  keyframes: readonly CropKeyframe[],
  sourceWidth: number,
  sourceHeight: number,
  outputWidth: number,
  outputHeight: number,
  deps: RunDeps,
): Promise<void> {
  const box = cropBoxPixelsFor(sourceWidth, sourceHeight, outputWidth / outputHeight);
  const sendCmdPath = path.join(workDir, "vertical-crop.cmds");
  fs.writeFileSync(sendCmdPath, cropSendCmdScript(keyframes, box, sourceWidth, sourceHeight), "utf8");
  const { code, stderr } = await deps.run(verticalCropArgs(source, sendCmdPath, box, outputWidth, outputHeight, output));
  if (code !== 0 || !fs.existsSync(output)) {
    const tail = stderr.trim().split(/\r?\n/).slice(-6).join("\n");
    const err = new Error(tail || `ffmpeg (vertical crop) exited with code ${code}`) as Error & { autoEditFailed?: boolean };
    err.autoEditFailed = true;
    throw err;
  }
}
