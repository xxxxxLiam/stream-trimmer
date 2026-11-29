/**
 * File: timelineAxis.ts
 * Path: src/renderer/src/features/player/utils/timelineAxis.ts
 * Description: Time to pixel mapping for the timeline. A linear axis for a zoom window, Fit, ruler
 *   ticks, and the folded axis: joined sections far apart are shown at one normal scale with the
 *   skipped part folded into a short marked strip (the ruler jumps across it).
 */
import type { Range } from "../../../shared/utils/segments";
import { clockTime } from "./transport";

export type Win = { start: number; end: number };

/** One stretch of the axis: time t0..t1 drawn at x0..x1. A folded piece has no time scale. */
export type AxisPiece = { t0: number; t1: number; x0: number; x1: number; folded: boolean };
export type Axis = { pieces: AxisPiece[]; width: number };

/** The smallest stretch Fit frames around a range. */
export const MIN_WINDOW_SECONDS = 30;
/** The closest zoom shows this many seconds across the lane (about 8 px a frame at 1100 px), so frames can be reached. */
export const CLOSEST_SECONDS = 3;
/** One − or + press, one Cmd/Ctrl + or − press: the view gets this many times closer or wider. */
export const ZOOM_STEP_FACTOR = 1.5;
/** The room left after the video's end at Fit and at the far right: the 24 px step of the spacing scale. */
export const END_PAD_PX = 24;
/** Each section sits in a stretch this long (the board: "52 s each side of the fold"), centred. */
export const FOLD_MARGIN_SECONDS = 52;
/** A section longer than the stretch still gets at least this much either side. */
export const FOLD_MIN_MARGIN_SECONDS = 8;
export const FOLD_WIDTH = 100;
export const FOLD_MIN_GAP_SECONDS = 120;

export function linearAxis(win: Win, width: number): Axis {
  return { pieces: [{ t0: win.start, t1: win.end, x0: 0, x1: width, folded: false }], width };
}

/**
 * How many seconds the zoom shows: the whole video at 0, the closest stretch at 100, and every unit in between
 * the same ratio (a log scale), so a press of − or + always changes the view by the same factor and the slider's
 * thumb sits where the view really is. Zoom never goes past Fit.
 */
export function spanFor(duration: number, zoom: number, padFrac = 0): number {
  if (!(duration > 0)) return 0;
  const fit = duration / (1 - clampPad(padFrac));
  if (fit <= CLOSEST_SECONDS) return fit;
  const z = Math.min(100, Math.max(0, zoom)) / 100;
  return fit * (CLOSEST_SECONDS / fit) ** z;
}

const clampPad = (f: number) => (f > 0 && f < 0.5 ? f : 0);

/**
 * Zoom 0 is Fit: the whole video, with `padFrac` of the lane left empty after its end so the end is not
 * flush with the edge; zoomed in, the far right keeps that same room after the end.
 * `focus` is the centre of a zoomed-in view.
 */
export function windowFor(duration: number, zoom: number, focus: number, padFrac = 0): Win {
  if (!(duration > 0)) return { start: 0, end: 0 };
  const span = spanFor(duration, zoom, padFrac);
  // Fit starts at the lane's left edge, as in any video editor: the video never floats in the middle.
  if (zoom <= 0) return { start: 0, end: span };
  const room = clampPad(padFrac) * span;
  let start = focus - span / 2;
  start = Math.min(Math.max(0, start), duration + room - span);
  return { start, end: start + span };
}

/**
 * Fit: the range with room around it, as the board draws it: a third of its length before it and a bit
 * over half after (1:12:04 to 1:12:46 frames 1:11:50 to 1:13:10). With no range, the whole video.
 */
export function fitWindow(range: Range | null, duration: number): Win {
  if (!range || !(range.end > range.start)) return { start: 0, end: Math.max(0, duration) };
  const len = range.end - range.start;
  const before = Math.max(len / 3, 5);
  const span = Math.max(len * 1.9, len + before + 5, MIN_WINDOW_SECONDS);
  const start = Math.max(0, range.start - before - Math.max(0, MIN_WINDOW_SECONDS - len - before - 5) / 2);
  const end = Math.min(duration || start + span, start + span);
  return { start, end };
}

const LABEL_PX = 40;
const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200];

/** Round-number ticks no closer than `minGapPx`, for a linear axis. */
export function rulerTicks(win: Win, widthPx: number, minGapPx = 110, bounds?: Win): { t: number; label: string }[] {
  const span = win.end - win.start;
  if (!(span > 0) || !(widthPx > 0)) return [];
  const minSeconds = (minGapPx / widthPx) * span;
  const step = STEPS.find((s) => s >= minSeconds) ?? STEPS[STEPS.length - 1];
  const out: { t: number; label: string }[] = [];
  // A label that would run past the right edge is left out (the board draws none at the very edge).
  const room = (LABEL_PX / widthPx) * span;
  for (let t = Math.ceil((Math.max(win.start, bounds?.start ?? -Infinity) - 0.5) / step) * step; t <= Math.min(win.end - room, bounds?.end ?? Infinity); t += step) out.push({ t, label: clockTime(t) });
  return out;
}

export function toX(axis: Axis, t: number): number {
  for (const p of axis.pieces) {
    if (p.folded) continue;
    if (t <= p.t1) return p.x0 + Math.max(0, (t - p.t0) / (p.t1 - p.t0)) * (p.x1 - p.x0);
  }
  const last = axis.pieces[axis.pieces.length - 1];
  return last ? last.x1 : 0;
}

/** Time at pixel x, or null inside a fold. */
export function toT(axis: Axis, x: number): number | null {
  for (const p of axis.pieces) {
    if (x > p.x1) continue;
    if (p.folded) return null;
    return p.t0 + ((x - p.x0) / (p.x1 - p.x0)) * (p.t1 - p.t0);
  }
  const last = axis.pieces[axis.pieces.length - 1];
  return last && !last.folded ? last.t1 : null;
}

/** `skipped` is the stretch left out of view; `gap` is the footage between the two sections it sits between. */
export type Fold = { x: number; width: number; skipped: number; gap: number; from: number; to: number };
export type FoldedAxis = { axis: Axis; fold: Fold[] };

/**
 * The folded layout for sections far apart, or null when nothing needs folding. Each section sits
 * in a stretch of `stretch` seconds (centred, with at least `margin` either side); the gap between
 * two stretches folds when it is long enough.
 */
export function foldedAxis(
  sections: readonly Range[],
  duration: number,
  widthPx: number,
  opts: { margin?: number; stretch?: number; foldWidth?: number; minGap?: number } = {},
): FoldedAxis | null {
  const stretch = opts.stretch ?? FOLD_MARGIN_SECONDS;
  const minMargin = opts.margin ?? FOLD_MIN_MARGIN_SECONDS;
  const foldWidth = opts.foldWidth ?? FOLD_WIDTH;
  const minGap = opts.minGap ?? FOLD_MIN_GAP_SECONDS;
  if (sections.length < 2) return null;
  const sorted = [...sections].sort((a, b) => a.start - b.start);
  // Merge sections whose margins touch into one window; what is left between windows may fold.
  const windows: (Win & { sStart: number; sEnd: number })[] = [];
  for (const s of sorted) {
    const margin = Math.max(minMargin, (stretch - (s.end - s.start)) / 2);
    const w = { start: Math.max(0, s.start - margin), end: Math.min(duration || Infinity, s.end + margin), sStart: s.start, sEnd: s.end };
    const prev = windows[windows.length - 1];
    if (prev && w.start - prev.end < minGap) {
      prev.end = Math.max(prev.end, w.end);
      prev.sEnd = Math.max(prev.sEnd, s.end);
    } else windows.push(w);
  }
  if (windows.length < 2) return null;
  const shown = windows.reduce((n, w) => n + (w.end - w.start), 0);
  const scale = (widthPx - foldWidth * (windows.length - 1)) / shown;
  if (!(scale > 0)) return null;
  const pieces: AxisPiece[] = [];
  const fold: Fold[] = [];
  let x = 0;
  windows.forEach((w, i) => {
    const wide = (w.end - w.start) * scale;
    pieces.push({ t0: w.start, t1: w.end, x0: x, x1: x + wide, folded: false });
    x += wide;
    const next = windows[i + 1];
    if (next) {
      pieces.push({ t0: w.end, t1: next.start, x0: x, x1: x + foldWidth, folded: true });
      fold.push({ x, width: foldWidth, skipped: next.start - w.end, gap: next.sStart - w.sEnd, from: w.end, to: next.start });
      x += foldWidth;
    }
  });
  return { axis: { pieces, width: x }, fold };
}

/** The zoom (0 to 100) that shows `span` seconds of a `duration` video. Inverse of spanFor. */
export function zoomForSpan(duration: number, span: number, padFrac = 0): number {
  const fit = duration / (1 - clampPad(padFrac));
  if (!(duration > 0) || !(span > 0) || span >= fit) return 0;
  if (fit <= CLOSEST_SECONDS) return 0;
  if (span <= CLOSEST_SECONDS) return 100;
  return Math.min(100, Math.max(0, (100 * Math.log(span / fit)) / Math.log(CLOSEST_SECONDS / fit)));
}

/** The zoom after the view gets `factor` times closer (factor above 1) or wider (below 1). Stops at Fit and at the closest. */
export function zoomForFactor(duration: number, zoom: number, factor: number, padFrac = 0): number {
  if (!(duration > 0) || !(factor > 0)) return zoom;
  return zoomForSpan(duration, spanFor(duration, zoom, padFrac) / factor, padFrac);
}

/**
 * The window centre that keeps time `t` under the same spot of the lane (`frac`, 0 to 1) after a zoom to
 * `zoom`: how a pinch or a click zooms into a point instead of sliding away from it.
 */
export function focusForAnchor(duration: number, zoom: number, t: number, frac: number, padFrac = 0): number {
  const span = spanFor(duration, zoom, padFrac);
  return t - Math.min(1, Math.max(0, frac)) * span + span / 2;
}

/** Ruler ticks for every shown stretch of an axis, as pixels. The fold has none (it is labelled). */
export function axisTicks(axis: Axis, minGapPx = 110, bounds?: Win): { t: number; x: number; label: string }[] {
  const out: { t: number; x: number; label: string }[] = [];
  for (const p of axis.pieces) {
    if (p.folded) continue;
    const w = p.x1 - p.x0;
    for (const tick of rulerTicks({ start: p.t0, end: p.t1 }, w, minGapPx, bounds)) {
      out.push({ ...tick, x: p.x0 + ((tick.t - p.t0) / (p.t1 - p.t0)) * w });
    }
  }
  return out;
}

/** The axis to draw and measure on: the one frozen when a drag began, else the live one. */
export function axisDuringDrag<T>(frozen: T | null, live: T): T {
  return frozen ?? live;
}
