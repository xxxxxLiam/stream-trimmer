/**
 * File: whisperRunner.ts
 * Path: src/main/features/engine/services/wordTiming/whisperRunner.ts
 * Description: Runs the bundled whisper-cli over a video's own audio and returns timed words.
 *   Step 2 of the word-timing brief (briefs/engine-word-timing.md): extracts 16kHz mono 16-bit
 *   WAV from the given video (only the video's own audio, via ffmpeg), runs whisper-cli with VAD
 *   and full JSON output, and parses the result with whisperJson.ts. Never silent: throws a
 *   plain-words error when whisper-cli or its model is missing, or when the run fails.
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { childEnv, resolveFfmpegPathNow, resolveWhisperCliPathNow, resolveWhisperModelPathsNow, resolveWhisperVadBinPathNow } from "../binaries";
import { rememberChild } from "../childRegistry";
import { probeDurationSec, runProcess } from "../segments";
import { parseSilenceSpans, parseVadSpeechSpans, silencesFromSpeech, snapWordsToSilence, type SilenceSpan } from "../../../../../common/utils/silenceSnap";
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

export function whisperArgs(wavPath: string, outBase: string, modelPath: string, vadModelPath: string | null, multilingual = false): string[] {
  // The bundled base model is English only and has a matching --dtw preset. A multilingual model
  // (large-v3-turbo) hears the language itself, so Arabic stays Arabic instead of becoming English-looking
  // garbage; it has no --dtw here, the silence snap below puts the word times on the speech.
  const args = ["-m", modelPath, "-f", wavPath, "--no-prints", "-oj", "-ojf", "-of", outBase, "-ml", "1", "-sow", ...(multilingual ? ["-l", "auto"] : ["--dtw", "base.en"])];
  if (vadModelPath) args.push("--vad", "-vm", vadModelPath);
  return args;
}

/** Where the audio is truly quiet (ffmpeg silencedetect on the 16 kHz wav); empty on any failure, never throws. */
export async function detectSilences(wavPath: string, vad?: { bin: string; model: string } | null): Promise<SilenceSpan[]> {
  // Preferred: where a VOICE is speaking (Silero), so room noise and breaths count as quiet. Any failure falls
  // through to plain loudness below.
  if (vad) {
    try {
      const stdout = await new Promise<string>((resolve, reject) => {
        execFile(vad.bin, ["-f", wavPath, "-vm", vad.model], { env: childEnv(), windowsHide: true, maxBuffer: 16 * 1024 * 1024 }, (err, out) => (err ? reject(err) : resolve(String(out))));
      });
      const ffmpegBin = resolveFfmpegPathNow();
      const total = ffmpegBin ? probeDurationSec(ffmpegBin, wavPath) : undefined;
      const speech = parseVadSpeechSpans(stdout, total);
      if (speech.length > 0 && total !== undefined) return silencesFromSpeech(speech, total);
    } catch {
      /* fall through to loudness */
    }
  }
  try {
    const ffmpegBin = resolveFfmpegPathNow();
    if (!ffmpegBin) return [];
    const { stderr } = await runProcess(ffmpegBin, ["-hide_banner", "-i", wavPath, "-af", "silencedetect=noise=-35dB:d=0.12", "-f", "null", "-"], childEnv(), rememberChild);
    const dur = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(stderr);
    const total = dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : undefined;
    return parseSilenceSpans(stderr, total);
  } catch {
    return [];
  }
}

export interface WhisperDeps {
  whisperBin: string;
  modelPath: string;
  vadModelPath: string | null;
  /** whisper.cpp's voice-detect tool; when present the cuts follow real voice, else plain loudness. */
  vadBin?: string | null;
  /** A multilingual model (large-v3-turbo): language is detected, not forced to English. */
  multilingual?: boolean;
}

/** The real bundled whisper-cli + its production model, as binaries.ts resolved them. */
export function defaultDeps(): WhisperDeps | null {
  const whisperBin = resolveWhisperCliPathNow();
  const { model, vad } = resolveWhisperModelPathsNow();
  if (!whisperBin || !model) return null;
  return { whisperBin, modelPath: model, vadModelPath: vad, vadBin: resolveWhisperVadBinPathNow() };
}

/**
 * Times `videoPath`'s own speech and returns its words in order. Throws a plain-words error
 * (never silent, per the brief's item 8) when whisper-cli or its model isn't bundled, or the
 * run itself fails — callers fall back to ffmpeg silencedetect / skip captions and say why.
 * `deps` is injectable for tests (the real bundled binary + a tiny test-fixture model, rather
 * than the full production model); callers always get `defaultDeps()`.
 */
export async function runWhisperOnVideo(videoPath: string, workDir: string, deps: WhisperDeps | null = defaultDeps(), signal?: AbortSignal): Promise<TimedWord[]> {
  if (!deps) {
    throw new Error("Clipr's own word-timing engine isn't bundled in this build, so it can't time this video's words.");
  }
  fs.mkdirSync(workDir, { recursive: true });
  const wavPath = path.join(workDir, "whisper-audio.wav");
  const outBase = path.join(workDir, "whisper-out");
  try {
    await extractAudioWav(videoPath, wavPath);
    const { code, stderr } = await runProcess(deps.whisperBin, whisperArgs(wavPath, outBase, deps.modelPath, deps.vadModelPath, deps.multilingual), childEnv(), (child) => {
      rememberChild(child);
      // A cancelled transcript stops the run now instead of holding the CPU for the rest of a long video.
      signal?.addEventListener("abort", () => child.kill("SIGTERM"), { once: true });
    });
    if (signal?.aborted) throw new Error("The transcript was cancelled.");
    const jsonPath = `${outBase}.json`;
    if (code === -1) throw new Error("Clipr's word-timing engine could not start on this computer.");
    if (code !== 0 || !fs.existsSync(jsonPath)) {
      const tail = stderr.trim().split(/\r?\n/).slice(-6).join("\n");
      throw new Error(tail || `Clipr's word-timing engine failed to read this video's speech (exit ${code}).`);
    }
    const json = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as WhisperJsonOutput;
    // Whisper stretches words across the quiet around them: put each word's time on the real speech.
    return snapWordsToSilence(parseWhisperWords(json), await detectSilences(wavPath, deps.vadBin && deps.vadModelPath ? { bin: deps.vadBin, model: deps.vadModelPath } : null));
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
