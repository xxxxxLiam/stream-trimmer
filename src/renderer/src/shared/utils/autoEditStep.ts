/**
 * File: autoEditStep.ts
 * Path: src/renderer/src/shared/utils/autoEditStep.ts
 * Description: The named pipeline step the engine reports for an auto-edited clip (canvas 03.8.5):
 *   { name, index, total } on the progress event. Read defensively; anything else is "no step", so a
 *   plain clip keeps today's row and nothing is invented.
 */
export type AutoEditStepInfo = { name: string; index: number; total: number };

export function readStep(raw: unknown): AutoEditStepInfo | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { name, index, total } = raw as Record<string, unknown>;
  if (typeof name !== "string" || !name.trim()) return undefined;
  if (typeof index !== "number" || typeof total !== "number" || !Number.isFinite(index) || !Number.isFinite(total)) return undefined;
  if (total < 1 || index < 1 || index > total) return undefined;
  return { name: name.trim(), index: Math.floor(index), total: Math.floor(total) };
}

/** "Cutting pauses · 2 of 4 steps"; a clip with one step says just its name. */
export function stepText(step: AutoEditStepInfo): string {
  return step.total > 1 ? `${step.name} · ${step.index} of ${step.total} steps` : step.name;
}
