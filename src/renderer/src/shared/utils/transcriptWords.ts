/**
 * File: transcriptWords.ts
 * Path: src/renderer/src/shared/utils/transcriptWords.ts
 * Description: The words said inside time ranges (Transcript copy menu, and the bank's copy with
 *   transcript). Shared because two features read it. Pure.
 */
import type { TranscriptLine, TranscriptWord } from "./clip";

type Line = TranscriptLine;

export type TimeRange = { start: number; end: number };

/**
 * The timed words said inside a clip's own source ranges, re-based to the clip's own timeline
 * (0s at the first range's start, ranges joined back to back in the given order, exactly as the
 * finished file joins them) — not `wordsInRanges`' merged, flattened text. For `fcpxml.ts`'s
 * caption titles. Ranges are NOT merged or reordered: a clip's segments already carry the exact
 * order they were cut and joined in, which a word's own time cannot recover.
 */
export function captionWordsInRanges(lines: readonly Line[], ranges: readonly TimeRange[]): TranscriptWord[] {
  const out: TranscriptWord[] = [];
  let offset = 0;
  for (const r of ranges) {
    const inRange: TranscriptWord[] = [];
    for (const l of lines) {
      for (const w of l.words ?? []) {
        const mid = (w.start + w.end) / 2;
        if (mid >= r.start && mid < r.end) inRange.push(w);
      }
    }
    inRange.sort((a, b) => a.start - b.start);
    for (const w of inRange) out.push({ start: offset + (w.start - r.start), end: offset + (w.end - r.start), text: w.text });
    offset += Math.max(0, r.end - r.start);
  }
  return out;
}

/** Does a caption line overlap a used range? Zero-length lines count when their instant is inside. */
export function lineOverlaps(line: Line, r: TimeRange): boolean {
  if (line.end <= line.start) return line.start >= r.start && line.start < r.end;
  return line.start < r.end && line.end > r.start;
}

/** Sort ranges by start and join any that touch or overlap, so no words are listed twice. */
export function mergeRanges(ranges: readonly TimeRange[]): TimeRange[] {
  const sorted = ranges.filter((r) => r.end > r.start).map((r) => ({ start: r.start, end: r.end })).sort((a, b) => a.start - b.start);
  const out: TimeRange[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else out.push(r);
  }
  return out;
}

/** "[1:12:04]": a caption line's start from YouTube, hours without a leading zero. */
export function stamp(seconds: number): string {
  const s = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `[${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}]`;
}

/** The whole transcript, one caption line per row, each led by its YouTube time: "[0:01:12] the honest version". */
export function timedTranscriptText(lines: readonly Line[]): string {
  return lines
    .map((l) => ({ at: l.start, text: l.text.trim() }))
    .filter((l) => l.text)
    .map((l) => `${stamp(l.at)} ${l.text}`)
    .join("\n");
}

/**
 * The words said inside one time range, one caption line per row. A line that straddles an edge gives
 * only the words inside (by their times) when the captions carry word times; otherwise the whole line.
 */
function wordsInRange(lines: readonly Line[], r: TimeRange, timestamps = false): string {
  const rows: string[] = [];
  const push = (text: string, at: number) => rows.push(timestamps ? `${stamp(at)} ${text}` : text);
  for (const l of lines) {
    if (!lineOverlaps(l, r)) continue;
    const inside = l.start >= r.start && l.end <= r.end;
    if (!inside && l.words && l.words.length > 0) {
      const picked = l.words.filter((w) => {
        const mid = (w.start + w.end) / 2;
        return mid >= r.start && mid < r.end;
      });
      const text = picked.map((w) => w.text).join(" ").trim();
      if (text) push(text, picked[0].start);
    } else {
      const text = l.text.trim();
      if (text) push(text, l.start);
    }
  }
  return rows.join("\n");
}

/**
 * The words said inside the given time ranges. Ranges are taken in time order (overlaps joined), each section's
 * lines one per row, and a blank line between sections: the gaps between them are skipped.
 */
export function wordsInRanges(lines: readonly Line[], ranges: readonly TimeRange[], opts: { timestamps?: boolean } = {}): string {
  return mergeRanges(ranges)
    .map((r) => wordsInRange(lines, r, opts.timestamps))
    .filter(Boolean)
    .join("\n\n");
}
