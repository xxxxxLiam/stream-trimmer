/**
 * File: transcriptCells.ts
 * Path: src/renderer/src/features/player/utils/transcriptCells.ts
 * Description: The Transcript lane when zoomed out: one cell per Source thumbnail, aligned to its tile, holding the line
 *   spoken at the tile's centre. The tile maths is the Source lane's own (Filmstrip), so the cells line up with the
 *   pictures. Pure.
 */
import type { StoryboardLevel } from "../../../../../common/types/storyboard";
import { levelForHeight } from "./filmstrip";
import { toT, type Axis } from "./timelineAxis";

/** Without storyboards the Source lane is a plain stripe with this step. */
export const PLAIN_TILE_PX = 64;

/** A Source tile's width: the level's frame scaled to the strip's height. */
export function tileWidth(levels: readonly StoryboardLevel[] | undefined, stripHeight: number): number {
  const level = levelForHeight(levels, stripHeight);
  if (!level) return PLAIN_TILE_PX;
  return Math.max(1, Math.round(level.width * (stripHeight / level.height)));
}

export type Tile = { x: number; width: number; t: number; t0: number; t1: number };

/** Every tile of the strip, as Filmstrip lays them out: per piece of the axis, folded pieces left out, footage only. */
export function tiles(axis: Axis, tileW: number, duration?: number): Tile[] {
  const out: Tile[] = [];
  for (const p of axis.pieces) {
    if (p.folded) continue;
    const k = (p.x1 - p.x0) / (p.t1 - p.t0);
    const xa = p.x0 + (Math.max(p.t0, 0) - p.t0) * k;
    const xb = p.x0 + (Math.min(p.t1, duration ?? p.t1) - p.t0) * k;
    if (!(xb > xa)) continue;
    const count = Math.ceil((xb - xa) / tileW);
    for (let i = 0; i < count; i++) {
      const x = xa + i * tileW;
      const t = toT(axis, x + tileW / 2) ?? p.t0;
      const a = toT(axis, x) ?? p.t0;
      const b = toT(axis, Math.min(x + tileW, xb)) ?? p.t1;
      out.push({ x, width: tileW - 1, t, t0: a, t1: b });
    }
  }
  return out;
}

type Line = { start: number; end: number; text: string };

/** The line spoken at time `t`; else the nearest one before it; else null. Lines are in time order. */
export function lineAtTime<T extends Line>(lines: readonly T[], t: number): T | null {
  let lo = 0;
  let hi = lines.length - 1;
  let best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].start <= t) {
      best = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return best < 0 ? null : lines[best];
}

/** Cells while the lines are narrower than a tile (zoomed out); today's time-aligned lines once they are as wide as one. */
export function showsCells(lines: readonly Line[], tileW: number, toXFn: (t: number) => number): boolean {
  if (lines.length === 0) return false;
  const widths = lines.map((l) => toXFn(l.end) - toXFn(l.start)).sort((a, b) => a - b);
  return widths[Math.floor(widths.length / 2)] < tileW;
}

/** Does any part of a picked section fall inside the stretch [a, b)? */
export function holdsSection(sections: readonly { start: number; end: number }[], a: number, b: number): boolean {
  return sections.some((s) => s.start < b && s.end > a);
}
