/**
 * File: TranscriptLane.test.tsx
 * Description: The Transcript lane says "Getting the transcript…" (dim, no spinner) while the transcript
 *   is on its way, and not once it has arrived.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { TimelineController } from "../hooks/useTimelineController";
import TranscriptLane from "./TranscriptLane";

const stub = (over: Partial<TimelineController>) =>
  ({ opening: false, lines: null, axis: { pieces: [] }, sections: [], transcriptLoading: false, ...over }) as unknown as TimelineController;

test("while the transcript is on its way the lane says so, dim and without a spinner", () => {
  const h = renderToStaticMarkup(<TranscriptLane c={stub({ transcriptLoading: true })} />);
  assert.match(h, /Getting the transcript…/);
  assert.match(h, /text-fg-dim/);
  assert.doesNotMatch(h, /animate-spin|<svg/);
});

test("once it has arrived the line is gone", () => {
  assert.doesNotMatch(renderToStaticMarkup(<TranscriptLane c={stub({})} />), /Getting the transcript/);
});

// A two-hour video at Fit: 1100px wide for 7200 s (about 6.5 s a pixel), lines of ~5 s are under 1px wide.
const twoHours = (over: Partial<TimelineController> = {}) => {
  const lines = Array.from({ length: 1440 }, (_, i) => ({ start: i * 5, end: i * 5 + 5, text: `line number ${i} said here` }));
  return stub({
    lines,
    duration: 7200,
    axis: { pieces: [{ t0: 0, t1: 7200, x0: 0, x1: 1100, folded: false }], width: 1100 },
    ...over,
  });
};

test("Liam 29 Nov: zoomed out, a 2-hour transcript at Fit shows one cell of words per Source tile (it showed none)", () => {
  const h = renderToStaticMarkup(<TranscriptLane c={twoHours()} />);
  const cells = h.match(/data-transcript-cell/g) ?? [];
  assert.equal(cells.length, Math.ceil(1100 / 64), "a cell per 64px tile of the plain stripe");
  assert.match(h, /line number \d+ said here/);
  assert.match(h, /height:44px/, "the lane is two lines tall");
  assert.match(h, /line-clamp-2/);
});

test("the cell holding a picked section is tinted Ice, the others stay dim", () => {
  const h = renderToStaticMarkup(<TranscriptLane c={twoHours({ sections: [{ start: 4324, end: 4366 }] })} />);
  assert.equal((h.match(/bg-ice-tint-15/g) ?? []).length, 1);
});

test("zoomed in, once a line is as wide as a tile, the lines sit where they were said", () => {
  const h = renderToStaticMarkup(<TranscriptLane c={twoHours({ axis: { pieces: [{ t0: 0, t1: 60, x0: 0, x1: 1100, folded: false }], width: 1100 } })} />);
  assert.doesNotMatch(h, /data-transcript-cell/);
  assert.match(h, /line number 0 said here/);
});
