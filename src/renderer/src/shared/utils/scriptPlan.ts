/**
 * File: scriptPlan.ts
 * Path: src/renderer/src/shared/utils/scriptPlan.ts
 * Description: The renderer's side of script cuts (plans/script-cut-plan.md steps 2 and 4): widen a
 *   scripted clip's download so a first or last word on a boundary is never clipped, work out where
 *   each section sits in the joined file, and turn the aligner's answer into Final Cut markers and
 *   plain lines for Clipr. Pure; no I/O.
 */
import type { ScriptCutResult, ScriptSection } from "../../../../common/utils/scriptCuts";
import type { Segment } from "./segments";

/** Added each side of a scripted section when it is downloaded. */
export const SCRIPT_WIDEN_SEC = 1.5;

/**
 * For a clip with at least one scripted section: the ranges to download (scripted sections widened,
 * clamped to the video) and, for every section, where it sits in the joined file. Null when no
 * section has a script, so every other clip is cut exactly as before.
 */
export function widenForScript(segments: readonly Segment[], videoDuration?: number): { segments: Segment[]; sections: ScriptSection[] } | null {
  if (!segments.some((s) => s.script?.trim())) return null;
  const out: Segment[] = [];
  const sections: ScriptSection[] = [];
  let at = 0;
  for (const s of segments) {
    const scripted = Boolean(s.script?.trim());
    const start = scripted ? Math.max(0, s.start - SCRIPT_WIDEN_SEC) : s.start;
    const end = scripted ? (videoDuration && videoDuration > 0 ? Math.min(videoDuration, s.end + SCRIPT_WIDEN_SEC) : s.end + SCRIPT_WIDEN_SEC) : s.end;
    out.push({ start, end });
    sections.push({ spanStart: at, spanEnd: at + (end - start), script: s.script?.trim() ?? "" });
    at += end - start;
  }
  return { segments: out, sections };
}

/** "Check" markers for script words Whisper never heard: one per spot, the words that share it joined. */
export function scriptMarkers(result: ScriptCutResult, sections: readonly ScriptSection[]): { at: number; text: string }[] {
  const out: { at: number; text: string }[] = [];
  const bySpot = new Map<number, string[]>();
  for (const u of result.unmatched) bySpot.set(u.at, [...(bySpot.get(u.at) ?? []), u.text]);
  for (const [at, words] of bySpot) out.push({ at, text: `Check: '${words.join(" ")}' not heard` });
  for (const k of result.sectionsSkipped) out.push({ at: sections[k.index]?.spanStart ?? 0, text: "Script didn't match here" });
  return out.sort((a, b) => a.at - b.at);
}

/** One plain line per section that was not cut to its script, naming the clip and the section. */
export function scriptSkippedLines(clipName: string, result: ScriptCutResult, sectionCount: number): string[] {
  return result.sectionsSkipped.map((k) =>
    sectionCount > 1
      ? `${clipName}, section ${k.index + 1}: the script did not match what was said, so it was kept whole.`
      : `${clipName}: the script did not match what was said, so it was kept whole.`,
  );
}
