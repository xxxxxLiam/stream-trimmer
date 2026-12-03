/**
 * File: autoEditStep.ts
 * Path: src/common/types/autoEditStep.ts
 * Description: Auto-edit phase 1 item 5: which of a clip's own named pipeline steps is running,
 *   carried on progress events so the Export row can show it. Distinct from `segment`/`segments`
 *   (which count source ranges being downloaded, not pipeline steps). `total` only counts steps
 *   actually on for that clip (e.g. 1 when only pause cuts are on, 2 when captions are too).
 */

export interface AutoEditStep {
  /** The finished label for this step, e.g. "Cutting pauses", "Adding captions", "Making the video". */
  name: string;
  /** 1-based. */
  index: number;
  total: number;
}
