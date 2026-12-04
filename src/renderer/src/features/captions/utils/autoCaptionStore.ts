/**
 * File: autoCaptionStore.ts
 * Path: src/renderer/src/features/captions/utils/autoCaptionStore.ts
 * Description: Holds the one auto-caption run for the whole window (module state + useSyncExternalStore),
 *   so the progress, the finished file or the error is still there when the Captions panel is closed
 *   and opened again mid-run. Progress events from the main process feed it for as long as the run lasts.
 */
import { useSyncExternalStore } from "react";
import type { BurnCaptionStyle } from "../../../../../common/utils/burnCaptionStyle";
import { finishRun, needFolder, startRun, withStep, type AutoCaptionRun } from "./autoCaptionRun";

let state: AutoCaptionRun = { phase: "idle" };
const listeners = new Set<() => void>();
const set = (next: AutoCaptionRun) => {
  state = next;
  listeners.forEach((l) => l());
};

export const getAutoCaptionRun = () => state;
export const dismissAutoCaption = () => {
  if (state.phase !== "running") set({ phase: "idle" });
};
export const resetAutoCaptionForTest = () => set({ phase: "idle" });

/** A picked video waits here until the campaign has a folder to save into. */
export const holdForFolder = (filePath: string, mode?: "finalcut") => {
  if (state.phase !== "running") set(needFolder(filePath, mode));
};

/** Starts a run. Returns false (and does nothing) if one is already going. */
export function beginAutoCaption(filePath: string, payload: { destDir: string; captionChars?: number; captionWords?: number; burnCaptionStyle?: BurnCaptionStyle; mode?: "finalcut" }, api = window.electronAPI): boolean {
  if (state.phase === "running") return false;
  set(startRun(filePath, payload.mode));
  const off = api?.onAutoCaptionProgress?.((p) => set(withStep(state, p.label)));
  const run = api?.runAutoCaption?.({ filePath, ...payload });
  void Promise.resolve(run)
    .then((res) => set(finishRun(state, res)))
    .catch(() => set(finishRun(state, { ok: false })))
    .finally(() => off?.());
  return true;
}

export function useAutoCaptionRun(): AutoCaptionRun {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getAutoCaptionRun,
    getAutoCaptionRun,
  );
}
