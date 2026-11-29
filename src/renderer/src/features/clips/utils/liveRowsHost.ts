/**
 * File: liveRowsHost.ts
 * Path: src/renderer/src/features/clips/utils/liveRowsHost.ts
 * Description: Where a clip that is being made shows when its video is not the open one. Every video keeps its own Export
 *   panel and only the open one is on screen, so a clip making in a video you left vanished from view though it kept
 *   going (Liam, 29 Nov). The open video's panel registers a spot at the top of its list here; the panels of the other
 *   videos draw their in-progress rows into that spot, so those rows stay on top whichever video is open.
 */
import { useSyncExternalStore } from "react";

let host: HTMLElement | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** The open video's panel claims the spot. */
export function claimLiveHost(el: HTMLElement): void {
  if (host === el) return;
  host = el;
  emit();
}

/** It gives the spot up. Does nothing if another panel has claimed it since, so a late release cannot clear the new one. */
export function releaseLiveHost(el: HTMLElement): void {
  if (host !== el) return;
  host = null;
  emit();
}

export function getLiveHost(): HTMLElement | null {
  return host;
}

export function useLiveHost(): HTMLElement | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    getLiveHost,
    getLiveHost,
  );
}
