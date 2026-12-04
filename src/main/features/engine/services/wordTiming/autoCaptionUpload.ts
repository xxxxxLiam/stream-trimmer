/**
 * File: autoCaptionUpload.ts
 * Path: src/main/features/engine/services/wordTiming/autoCaptionUpload.ts
 * Description: "Auto-caption a video…" (Liam's top-priority ask, 4 Dec): given a finished local
 *   MP4/MOV he picks or drags in, times its words with whisper-cli and burns captions into a
 *   copy, in the campaign's Glow Caption style, saved to the campaign's own finished-videos
 *   folder (clipsDir). Only the captioned video comes out — no FCPXML (Liam dropped that idea).
 *   Reuses the same caption maths and burn renderer the download auto-edit path already uses
 *   (captionSplit/burnCaptionAss/burnCaptionStyle from src/common, renderAutoEdit for the actual
 *   ffmpeg burn), so this is new wiring, not a second implementation of any of that.
 *
 *   A second path, `autoCaptionToFinalCut` (Liam's follow-up, 4 Dec: "I already have a project
 *   open for it... I don't want to re-edit the video again"), skips ffmpeg's burn entirely and
 *   writes a `.srt` next to where the burned video would have gone — Final Cut imports .srt
 *   natively (File > Import > Captions) onto a timeline he's already editing. It reuses the exact
 *   same whisper timing and chars/words-limit splitting as the burned-video path; only the output
 *   format differs.
 *
 *   When the campaign's chosen caption style is a real uploaded Final Cut style (`captionStyle`,
 *   the common `CaptionStyle` from captionLook.ts — never fabricated), it ALSO writes an `.fcpxml`
 *   beside the `.srt`: one connected `<title>` per caption, in that exact style, so Liam can paste
 *   styled, editable titles onto his existing timeline instead of a plain unstyled .srt import.
 *   Built by `fcpxmlCaptions.ts` (src/common) — a narrow writer kept separate from the renderer's
 *   own `fcpxml.ts`: see that file's header for why. Built-in looks (Glow/Purple Caption) and
 *   `.moti`-parsed styles carry only burn parameters, with no Final Cut title XML of their own —
 *   for those, only the `.srt` is written, same as before.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { buildCaptionAss } from "../../../../../common/utils/burnCaptionAss";
import { buildSrt } from "../../../../../common/utils/captionSrt";
import { GLOW_CAPTION_STYLE, type BurnCaptionStyle } from "../../../../../common/utils/burnCaptionStyle";
import { splitCaptions } from "../../../../../common/utils/captionSplit";
import { clampChars, clampWords } from "../../../../../common/utils/captionLimits";
import { type CaptionStyle } from "../../../../../common/utils/captionLook";
import {
  buildBuiltInCaptionsFcpxml,
  buildFinalCutCaptionsFcpxml,
  parseFfmpegInfo,
  ProbeError,
  type BuiltInTitleSource,
  type MediaInfo,
} from "../../../../../common/utils/fcpxmlCaptions";
import { childEnv, resolveFfmpegPathNow } from "../binaries";
import { rememberChild } from "../childRegistry";
import { probeDurationSec, probeVideoDimensions, runProcess } from "../segments";
import { renderAutoEdit } from "../download/autoEditRender";
import { runWhisperOnVideo } from "./whisperRunner";

/** ffprobe is not one of Clipr's bundled binaries, so this reads the same `ffmpeg -i` text the
 * burned-video path already probes with `probeDurationSec`/`probeVideoDimensions`, parsed into
 * one MediaInfo (width, height, exact rational fps, duration, audio) by the shared parser the
 * renderer's own FCPXML handoff already relies on. Returns undefined rather than throwing: the
 * .fcpxml is a bonus on top of the .srt, never a reason to fail the whole run. */
function probeMediaInfo(ffmpegBin: string, file: string): MediaInfo | undefined {
  try {
    const out = spawnSync(ffmpegBin, ["-hide_banner", "-i", file], { encoding: "utf8", windowsHide: true });
    return parseFfmpegInfo(`${out.stderr ?? ""}${out.stdout ?? ""}`);
  } catch (err) {
    if (!(err instanceof ProbeError)) console.log(`[auto-caption] probe for FCPXML failed: ${err instanceof Error ? err.message : String(err)}`);
    return undefined;
  }
}

const VIDEO_EXTENSIONS = new Set([".mp4", ".mov"]);

export function isSupportedAutoCaptionVideo(filePath: string): boolean {
  return VIDEO_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

/** `name.ext` -> `name (captioned).ext`, bumped to "(captioned 2)" etc. if that's already taken in `dir`. */
export function uniqueCaptionedOutputPath(dir: string, sourceFileName: string): string {
  const ext = path.extname(sourceFileName);
  const base = path.basename(sourceFileName, ext);
  let candidate = path.join(dir, `${base} (captioned)${ext}`);
  let n = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${base} (captioned ${n})${ext}`);
    n += 1;
  }
  return candidate;
}

/** `name.ext` -> `name.srt` in `dir`, bumped to "name 2.srt" etc. if that's already taken. No
 * "(captioned)" suffix: unlike the burned-video path, nothing here is a re-rendered copy of the
 * source — it is a standalone caption file meant to sit beside Liam's own Final Cut project. */
export function uniqueFinalCutCaptionPath(dir: string, sourceFileName: string, ext: string): string {
  const base = path.basename(sourceFileName, path.extname(sourceFileName));
  let candidate = path.join(dir, `${base}${ext}`);
  let n = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${base} ${n}${ext}`);
    n += 1;
  }
  return candidate;
}

export interface AutoCaptionUploadInput {
  sourcePath: string;
  /** The campaign's clipsDir — where the captioned copy is saved. Never next to the original. */
  destDir: string;
  captionChars?: number;
  captionWords?: number;
  /** The campaign's chosen look; Glow Caption when not given. */
  burnCaptionStyle?: BurnCaptionStyle;
}

export interface AutoCaptionUploadResult {
  outputPath: string;
}

export interface AutoCaptionToFinalCutInput {
  sourcePath: string;
  /** The campaign's clipsDir — same destination the burned-video path uses. */
  destDir: string;
  captionChars?: number;
  captionWords?: number;
  /** The campaign's chosen caption style, when it's a real uploaded Final Cut style (not one of
   * Clipr's built-in burn-only looks). Only then is an .fcpxml also written. */
  captionStyle?: CaptionStyle;
  /** How to reference a Final Cut title for the campaign's chosen style when it is NOT a real
   * uploaded Final Cut style (Glow/Purple Caption, or a saved `.moti` look) — only used when
   * `captionStyle` above is absent. See `BuiltInTitleSource`'s own doc: a "moti" source is an
   * UNVERIFIED assumption that a specific Motion template is installed on this Mac. */
  builtInTitleSource?: BuiltInTitleSource;
}

export interface AutoCaptionToFinalCutResult {
  /** The .srt Final Cut imports via File > Import > Captions. */
  outputPath: string;
  /** The styled, editable connected titles, written when either `captionStyle` or
   * `builtInTitleSource` was given AND the video's own format could be read. Undefined is not a
   * failure — the .srt still came out. */
  fcpxmlPath?: string;
  /** True when `fcpxmlPath`'s titles reference an installed Motion template Clipr cannot verify
   * is actually on this Mac (see `BuiltInTitleSource`'s "moti" case) — Final Cut will show the
   * title as missing/offline if it isn't. Never true for a real uploaded style or the Basic Title
   * fallback, neither of which depends on anything being installed. */
  fcpxmlTemplateAssumed?: boolean;
}

/** Fired as each named stage starts, so the UI never sits silently frozen. */
export type AutoCaptionStepListener = (label: string) => void;

const log = (m: string) => console.log(`[auto-caption] ${m}`);

/** Logs the start and the outcome to the main-process log, so a packaged run can be traced after the fact. */
export async function autoCaptionUpload(input: AutoCaptionUploadInput, onStep?: AutoCaptionStepListener): Promise<AutoCaptionUploadResult> {
  log(`start ${path.basename(input.sourcePath)}`);
  try {
    return await runAutoCaptionUpload(input, onStep);
  } catch (err) {
    log(`failed: ${err instanceof Error ? err.message : String(err)}`);
    throw err;
  }
}

async function runAutoCaptionUpload(input: AutoCaptionUploadInput, onStep?: AutoCaptionStepListener): Promise<AutoCaptionUploadResult> {
  onStep?.("Reading video");
  if (!fs.existsSync(input.sourcePath)) throw new Error("That video could not be found. It may have moved.");
  if (!isSupportedAutoCaptionVideo(input.sourcePath)) throw new Error("Auto-caption takes an MP4 or MOV video.");
  const ffmpegBin = resolveFfmpegPathNow();
  if (!ffmpegBin) throw new Error("ffmpeg isn't available, so Clipr can't read or caption this video.");

  fs.mkdirSync(input.destDir, { recursive: true });
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "clipr-auto-caption-"));
  try {
    onStep?.("Timing words");
    const words = await runWhisperOnVideo(input.sourcePath, workDir);
    if (words.length === 0) throw new Error("Clipr couldn't make out any words in this video's audio, so there's nothing to caption.");

    const captions = splitCaptions(words, { maxChars: clampChars(input.captionChars), maxWords: clampWords(input.captionWords) });
    const dims = probeVideoDimensions(ffmpegBin, input.sourcePath);
    if (!dims) throw new Error("Could not read this video's frame size.");
    const assPath = path.join(workDir, "auto-caption.ass");
    fs.writeFileSync(assPath, buildCaptionAss(captions, input.burnCaptionStyle ?? GLOW_CAPTION_STYLE, dims), "utf8");

    const duration = probeDurationSec(ffmpegBin, input.sourcePath);
    if (!duration) throw new Error("Could not read this video's length.");

    const outputPath = uniqueCaptionedOutputPath(input.destDir, path.basename(input.sourcePath));
    const run = (args: string[]) => runProcess(ffmpegBin, args, childEnv(), rememberChild);
    await renderAutoEdit(
      { file: input.sourcePath, keptRanges: [{ start: 0, end: duration }], assPath },
      outputPath,
      workDir,
      { run, probeDuration: (file) => probeDurationSec(ffmpegBin, file), log: (m) => console.log(`[server] auto-caption ${m}`) },
      onStep,
    );
    onStep?.("Saving");
    log(`saved ${outputPath}`);
    return { outputPath };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

/** Logs the start and the outcome to the main-process log, same as `autoCaptionUpload`. */
export async function autoCaptionToFinalCut(input: AutoCaptionToFinalCutInput, onStep?: AutoCaptionStepListener): Promise<AutoCaptionToFinalCutResult> {
  log(`start (Final Cut captions) ${path.basename(input.sourcePath)}`);
  try {
    return await runAutoCaptionToFinalCut(input, onStep);
  } catch (err) {
    log(`failed (Final Cut captions): ${err instanceof Error ? err.message : String(err)}`);
    throw err;
  }
}

async function runAutoCaptionToFinalCut(input: AutoCaptionToFinalCutInput, onStep?: AutoCaptionStepListener): Promise<AutoCaptionToFinalCutResult> {
  onStep?.("Reading video");
  if (!fs.existsSync(input.sourcePath)) throw new Error("That video could not be found. It may have moved.");
  if (!isSupportedAutoCaptionVideo(input.sourcePath)) throw new Error("Auto-caption takes an MP4 or MOV video.");

  fs.mkdirSync(input.destDir, { recursive: true });
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "clipr-auto-caption-fcp-"));
  try {
    onStep?.("Timing words");
    const words = await runWhisperOnVideo(input.sourcePath, workDir);
    if (words.length === 0) throw new Error("Clipr couldn't make out any words in this video's audio, so there's nothing to caption.");

    onStep?.("Adding captions");
    const captions = splitCaptions(words, { maxChars: clampChars(input.captionChars), maxWords: clampWords(input.captionWords) });
    const outputPath = uniqueFinalCutCaptionPath(input.destDir, path.basename(input.sourcePath), ".srt");
    onStep?.("Saving");
    fs.writeFileSync(outputPath, buildSrt(captions), "utf8");
    log(`saved ${outputPath}`);

    let fcpxmlPath: string | undefined;
    let fcpxmlTemplateAssumed = false;
    if (input.captionStyle || input.builtInTitleSource) {
      const ffmpegBin = resolveFfmpegPathNow();
      const media = ffmpegBin ? probeMediaInfo(ffmpegBin, input.sourcePath) : undefined;
      if (media) {
        try {
          const xmlPath = uniqueFinalCutCaptionPath(input.destDir, path.basename(input.sourcePath), ".fcpxml");
          const xml = input.captionStyle
            ? buildFinalCutCaptionsFcpxml({ sourcePath: input.sourcePath, media, captions, style: input.captionStyle })
            : buildBuiltInCaptionsFcpxml({ sourcePath: input.sourcePath, media, captions, source: input.builtInTitleSource! });
          fs.writeFileSync(xmlPath, xml, "utf8");
          fcpxmlPath = xmlPath;
          if (!input.captionStyle && input.builtInTitleSource?.kind === "moti") {
            fcpxmlTemplateAssumed = true;
            log(
              `saved ${xmlPath} — titles ASSUME "${input.builtInTitleSource.templateFileName}" is installed in this Mac's ` +
                `Motion Templates folder (Clipr cannot verify this); if it isn't, Final Cut will show the title as missing/offline.`,
            );
          } else {
            log(`saved ${xmlPath}`);
          }
        } catch (err) {
          log(`FCPXML titles skipped: ${err instanceof Error ? err.message : String(err)}`);
        }
      } else {
        log("FCPXML titles skipped: could not read this video's format.");
      }
    }
    return { outputPath, fcpxmlPath, ...(fcpxmlTemplateAssumed ? { fcpxmlTemplateAssumed } : {}) };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
