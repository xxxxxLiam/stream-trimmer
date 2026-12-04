/**
 * File: whisperRunner.ts
 * Path: src/main/features/engine/services/wordTiming/whisperRunner.ts
 * Description: Runs the bundled whisper-cli over a video's own audio and returns timed words.
 *   Step 2 of the word-timing brief (briefs/engine-word-timing.md): extracts 16kHz mono 16-bit
 *   WAV from the given video (only the video's own audio, via ffmpeg), runs whisper-cli with VAD
 *   and full JSON output, and parses the result with whisperJson.ts. Never silent: throws a
 *   plain-words error when whisper-cli or its model is missing, or when the run fails.
 */
import fs from "node:fs";
import path from "node:path";
import { childEnv, resolveFfmpegPathNow, resolveWhisperCliPathNow, resolveWhisperModelPathsNow } from "../binaries";
import { rememberChild } from "../childRegistry";
import { runProcess } from "../segments";
import { parseWhisperWords, type TimedWord, type WhisperJsonOutput } from "./whisperJson";

function extractAudioArgs(source: string, outWav: string): string[] {
  return ["-y", "-i", source, "-vn", "-ac", "1", "-ar", "16000", "-sample_fmt", "s16", outWav];
}

/** Extracts `source`'s audio to a 16kHz mono 16-bit WAV at `outWav`. Throws a plain-words error on failure. */
export async function extractAudioWav(source: string, outWav: string): Promise<void> {
  const ffmpegBin = resolveFfmpegPathNow();
  if (!ffmpegBin) throw new Error("ffmpeg isn't available, so Clipr can't read this video's audio.");
  const { code, stderr } = await runProcess(ffmpegBin, extractAudioArgs(source, outWav), childEnv(), rememberChild);
  if (code !== 0 || !fs.existsSync(outWav)) {
    const tail = stderr.trim().split(/\r?\n/).slice(-6).join("\n");
    throw new Error(tail || `ffmpeg could not read this video's audio (exit ${code}).`);
  }
}

function whisperArgs(wavPath: string, outBase: string, modelPath: string, vadModelPath: string | null): string[] {
  const args = ["-m", modelPath, "-f", wavPath, "--no-prints", "-oj", "-ojf", "-of", outBase, "-ml", "1", "-sow", "--dtw", "base.en"];
  if (vadModelPath) args.push("--vad", "-vm", vadModelPath);
  return args;
}

export interface WhisperDeps {
  whisperBin: string;
  modelPath: string;
  vadModelPath: string | null;
}

/** The real bundled whisper-cli + its production model, as binaries.ts resolved them. */
function defaultDeps(): WhisperDeps | null {
  const whisperBin = resolveWhisperCliPathNow();
  const { model, vad } = resolveWhisperModelPathsNow();
  if (!whisperBin || !model) return null;
  return { whisperBin, modelPath: model, vadModelPath: vad };
}

/**
 * Times `videoPath`'s own speech and returns its words in order. Throws a plain-words error
 * (never silent, per the brief's item 8) when whisper-cli or its model isn't bundled, or the
 * run itself fails — callers fall back to ffmpeg silencedetect / skip captions and say why.
 * `deps` is injectable for tests (the real bundled binary + a tiny test-fixture model, rather
 * than the full production model); callers always get `defaultDeps()`.
 */
export async function runWhisperOnVideo(videoPath: string, workDir: string, deps: WhisperDeps | null = defaultDeps()): Promise<TimedWord[]> {
  if (!deps) {
    throw new Error("Clipr's own word-timing engine isn't bundled in this build, so it can't time this video's words.");
  }
  fs.mkdirSync(workDir, { recursive: true });
  const wavPath = path.join(workDir, "whisper-audio.wav");
  const outBase = path.join(workDir, "whisper-out");
  try {
    await extractAudioWav(videoPath, wavPath);
    const { code, stderr } = await runProcess(deps.whisperBin, whisperArgs(wavPath, outBase, deps.modelPath, deps.vadModelPath), childEnv(), rememberChild);
    const jsonPath = `${outBase}.json`;
    if (code !== 0 || !fs.existsSync(jsonPath)) {
      const tail = stderr.trim().split(/\r?\n/).slice(-6).join("\n");
      throw new Error(tail || `Clipr's word-timing engine failed to read this video's speech (exit ${code}).`);
    }
    const json = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as WhisperJsonOutput;
    return parseWhisperWords(json);
  } finally {
    for (const f of [wavPath, `${outBase}.json`]) {
      try {
        fs.rmSync(f, { force: true });
      } catch {
        /* ignore */
      }
    }
  }
}
