/**
 * File: TranscriptLane.tsx
 * Path: src/renderer/src/features/player/components/TranscriptLane.tsx
 * Description: The words said, above Source, two lines tall. Zoomed out, one cell per Source thumbnail shows the line spoken
 *   at that thumbnail; zoomed in, once a line is as wide as a thumbnail, the lines sit where they were said. Cells and lines
 *   holding a picked section are tinted Ice. While the transcript is on its way it says so in a dim line (no spinner).
 *   Shown or hidden from the Panels menu.
 */
import type { TimelineController } from "../hooks/useTimelineController";
import { toX } from "../utils/timelineAxis";
import { holdsSection, lineAtTime, showsCells, tileWidth, tiles } from "../utils/transcriptCells";
import LaneLabel from "./LaneLabel";

const MIN_WIDTH = 24;
export const TRANSCRIPT_LANE_HEIGHT = 44;
const CELL = "absolute top-[6px] h-[32px] overflow-hidden rounded-chip px-[6px] text-meta leading-[16px] line-clamp-2 break-words";
const TINT = "bg-ice-tint-15 text-fg shadow-[inset_0_0_0_1px_var(--ice-tint-50)]";

export default function TranscriptLane({ c, stripHeight = 32 }: { c: TimelineController; /** The Source lane's picture strip height, so the cells line up with its tiles. */ stripHeight?: number }) {
  const lines = c.opening ? [] : (c.lines ?? []);
  const first = c.axis.pieces[0]?.t0 ?? 0;
  const last = c.axis.pieces[c.axis.pieces.length - 1]?.t1 ?? 0;
  const shown = lines.filter((l) => l.end >= first && l.start <= last);
  const inRange = (start: number) => c.sections.some((s) => start >= s.start && start < s.end);
  const tileW = tileWidth(c.storyboards, stripHeight);
  const cells = showsCells(shown, tileW, (t) => toX(c.axis, t));
  return (
    <div className="flex items-center" style={{ height: TRANSCRIPT_LANE_HEIGHT }}>
      <LaneLabel>Transcript</LaneLabel>
      <div className="relative h-full flex-1 overflow-hidden">
        {c.transcriptLoading ? (
          <span role="status" className="absolute inset-y-[0px] left-[0px] flex items-center px-[6px] text-meta text-fg-dim">
            Getting the transcript…
          </span>
        ) : null}
        {cells
          ? tiles(c.axis, tileW, c.duration).map((tile) => {
              const line = lineAtTime(shown, tile.t);
              if (!line) return null;
              const on = holdsSection(c.sections, tile.t0, tile.t1);
              return (
                <span key={tile.x} data-transcript-cell title={line.text} className={`${CELL} ${on ? TINT : "text-fg-dim"}`} style={{ left: tile.x, width: tile.width }}>
                  {line.text}
                </span>
              );
            })
          : shown.map((l) => {
              const x = toX(c.axis, l.start);
              const w = toX(c.axis, l.end) - x;
              if (w < MIN_WIDTH) return null;
              return (
                <span key={`${l.start}-${l.text}`} title={l.text} className={`${CELL} ${inRange(l.start) ? TINT : "text-fg-dim"}`} style={{ left: x, width: w }}>
                  {l.text}
                </span>
              );
            })}
      </div>
    </div>
  );
}
