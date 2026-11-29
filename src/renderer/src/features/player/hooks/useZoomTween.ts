/**
 * File: useZoomTween.ts
 * Path: src/renderer/src/features/player/hooks/useZoomTween.ts
 * Description: Eases a discrete zoom change (a button, a key, a wheel click, Fit) over 150 ms, ease-out. One tween at a
 *   time: a new one starts from where the view is now. A pinch or a drag of the slider follows the hand directly and
 *   cancels it. With reduced motion the view just jumps.
 */
import { useCallback, useEffect, useRef } from "react";

export const ZOOM_TWEEN_MS = 150;

/** Ease-out: quick at first, settling at the end. 0 to 1 in, 0 to 1 out. */
export const easeOut = (p: number) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;

export const prefersReducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function useZoomTween() {
  const raf = useRef<number | null>(null);
  const cancel = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
  }, []);
  /** Calls `frame(p)` with the eased progress, ending on exactly 1. */
  const run = useCallback(
    (frame: (p: number) => void) => {
      cancel();
      if (prefersReducedMotion() || typeof requestAnimationFrame === "undefined") {
        frame(1);
        return;
      }
      const t0 = performance.now();
      const tick = () => {
        const p = Math.min(1, (performance.now() - t0) / ZOOM_TWEEN_MS);
        frame(p >= 1 ? 1 : easeOut(p));
        raf.current = p >= 1 ? null : requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [cancel],
  );
  useEffect(() => cancel, [cancel]);
  return { run, cancel };
}
