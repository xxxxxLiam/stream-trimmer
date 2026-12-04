/**
 * File: captionSample.ts
 * Path: src/renderer/src/features/captions/utils/captionSample.ts
 * Description: The words a style card is drawn on: the first caption of the line the playhead is in (or the
 *   first line of the transcript), split by the real splitter with the campaign's limits, so the card shows
 *   how the open video's own words will break. A made-up sample stands in until a transcript is there. Pure.
 */
import type { TranscriptLine } from "../../../shared/utils/clip";
import { splitCaptionText } from "../../../../../common/utils/captionSplit";
import { clampChars, clampWords } from "../../../shared/utils/captionStyles";

export const FALLBACK_SAMPLE = "the honest version";

export function sampleCaption(lines: readonly TranscriptLine[] | null | undefined, playhead: number, chars?: number, words?: number): string {
  const usable = (lines ?? []).filter((l) => l.text.trim() !== "");
  const line = usable.find((l) => playhead >= l.start && playhead < l.end) ?? usable[0];
  const text = line?.text ?? FALLBACK_SAMPLE;
  return splitCaptionText(text, { maxChars: clampChars(chars), maxWords: clampWords(words) })[0] ?? FALLBACK_SAMPLE;
}
