/**
 * File: autoCaptionRun.ts
 * Path: src/renderer/src/features/captions/utils/autoCaptionRun.ts
 * Description: The state of one "Auto-caption a video" run, kept outside the panel so it survives
 *   switching tabs: idle, running (which of the four steps), done (the saved file) or failed (one
 *   plain sentence). Pure: the steps, the progress fraction and the reducer-style transitions.
 */
export const AUTO_CAPTION_STEPS = ["Reading video", "Timing words", "Adding captions", "Saving"] as const;

export type AutoCaptionRun =
  | { phase: "idle" }
  /** A video was picked but the campaign has no finished-videos folder yet: nothing runs until it has one.
   * `mode` carries the choice made when it was picked, so Continue starts the right kind of run. */
  | { phase: "needsFolder"; filePath: string; fileName: string; mode?: "finalcut" }
  | { phase: "running"; fileName: string; step: number; mode?: "finalcut" }
  | { phase: "done"; fileName: string; outputPath: string; mode?: "finalcut" }
  | { phase: "failed"; fileName: string; message: string };

/** The step a progress label belongs to, or -1 for a label this list does not know (it is ignored). */
export const stepIndexFor = (label: string): number => AUTO_CAPTION_STEPS.findIndex((s) => s === label);

export const baseName = (p: string): string => p.split(/[\\/]/).pop() || p;

export const needFolder = (filePath: string, mode?: "finalcut"): AutoCaptionRun => ({ phase: "needsFolder", filePath, fileName: baseName(filePath), ...(mode ? { mode } : {}) });

export const startRun = (filePath: string, mode?: "finalcut"): AutoCaptionRun => ({ phase: "running", fileName: baseName(filePath), step: 0, ...(mode ? { mode } : {}) });

/** A step label moves a running job forward, never back; anything unknown leaves it where it is. */
export function withStep(run: AutoCaptionRun, label: string): AutoCaptionRun {
  if (run.phase !== "running") return run;
  const i = stepIndexFor(label);
  return i > run.step ? { ...run, step: i } : run;
}

export function finishRun(run: AutoCaptionRun, res: { ok?: boolean; outputPath?: string; error?: string } | undefined): AutoCaptionRun {
  if (run.phase !== "running") return run;
  if (res?.ok && res.outputPath) return { phase: "done", fileName: baseName(res.outputPath), outputPath: res.outputPath, ...(run.mode ? { mode: run.mode } : {}) };
  return { phase: "failed", fileName: run.fileName, message: res?.error || "Auto-caption did not finish." };
}

/** 0 to 100 for the bar: the step being worked on counts as half done. */
export const runPercent = (step: number): number => Math.round(((step + 0.5) / AUTO_CAPTION_STEPS.length) * 100);

export const stepLine = (step: number): string => `${AUTO_CAPTION_STEPS[step] ?? AUTO_CAPTION_STEPS[0]} · step ${step + 1} of ${AUTO_CAPTION_STEPS.length}`;
