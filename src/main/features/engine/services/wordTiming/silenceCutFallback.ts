/**
 * File: silenceCutFallback.ts
 * Path: src/main/features/engine/services/wordTiming/silenceCutFallback.ts
 * Description: Word-timing brief (briefs/engine-word-timing.md) step 8: when whisper-cli itself is
 *   missing or its run fails, `computeAutoEditFromAudio` has no words to cut pauses from at all.
 *   Rather than silently doing nothing, this runs ffmpeg's own `silencedetect` filter over the
 *   clip's audio and cuts pauses from THAT instead — cruder than word timing (it can't tell a
 *   quiet word from a pause, and it finds no words to run repeat/false-start/filler cuts or
 *   captions on), but it is the brief's named fallback, and it still means Natural/Tight do
 *   something rather than nothing when whisper-cli can't run.
 */
import { childEnv } from "../binaries";
import { runProcess } from "../segments";
import { padFor, PAUSE_THRESHOLDS, type PauseSetting, type TimeRange } from "../../../../../common/utils/pauseCuts";

const SILENCE_NOISE_DB = "-30dB";

function silenceArgs(videoPath: string, minDurationSec: number): string[] {
  return ["-i", videoPath, "-af", `silencedetect=noise=${SILENCE_NOISE_DB}:d=${minDurationSec}`, "-f", "null", "-"];
}

/** Parses ffmpeg's `silencedetect` stderr lines into ordered `{start, end}` silence spans. A trailing, unterminated `silence_start` (silence runs to EOF) is dropped — `totalSec` already covers that tail. */
function parseSilenceSpans(stderr: string): TimeRange[] {
  const starts = [...stderr.matchAll(/silence_start:\s*([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...stderr.matchAll(/silence_end:\s*([\d.]+)/g)].map((m) => Number(m[1]));
  const spans: TimeRange[] = [];
  for (let i = 0; i < Math.min(starts.length, ends.length); i++) {
    if (ends[i] > starts[i]) spans.push({ start: starts[i], end: ends[i] });
  }
  return spans;
}

/** Inverts silence spans into the ranges to keep, same padding/skip-tiny-cut rules as `pauseCutRanges`. */
function keptRangesFromSilence(spans: readonly TimeRange[], totalSec: number, pad: number): TimeRange[] {
  const out: TimeRange[] = [];
  let segmentStart = 0;
  for (const s of spans) {
    const cutStart = s.start + pad;
    const cutEnd = s.end - pad;
    if (cutEnd <= cutStart || cutStart <= segmentStart) continue;
    out.push({ start: segmentStart, end: cutStart });
    segmentStart = cutEnd;
  }
  if (totalSec > segmentStart) out.push({ start: segmentStart, end: totalSec });
  return out;
}

/**
 * Runs ffmpeg `silencedetect` over `videoPath`'s audio and returns the ranges to keep for
 * `setting` (same Natural=0.35s/Tight=0.2s gap length as the word-timing path). Returns
 * `undefined` (never throws) on "off", an ffmpeg failure, or no silence found — callers treat
 * that exactly like "nothing to cut".
 */
export async function silenceCutRanges(
  ffmpegBin: string,
  videoPath: string,
  totalSec: number,
  setting: Exclude<PauseSetting, "off">,
  run: (bin: string, args: string[]) => Promise<{ code: number | null; stderr: string }> = (bin, args) => runProcess(bin, args, childEnv()),
): Promise<TimeRange[] | undefined> {
  const { stderr } = await run(ffmpegBin, silenceArgs(videoPath, PAUSE_THRESHOLDS[setting]));
  const spans = parseSilenceSpans(stderr);
  if (spans.length === 0) return undefined;
  const kept = keptRangesFromSilence(spans, totalSec, padFor(setting));
  return kept.length > 1 ? kept : undefined;
}
