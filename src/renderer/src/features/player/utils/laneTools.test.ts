/**
 * File: laneTools.test.ts
 * Path: src/renderer/src/features/player/utils/laneTools.test.ts
 * Description: Scissors clicks, edge grabbing and the zoom step.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { grabbedEdge, pickHintLead, scissorsClick, zoomStep, zoomThumbPercent } from "./laneTools";
import { ZOOM_MIN } from "../../../modules/layout/hooks/useToolState";

test("scissors: the first click is a start, the second ends the range", () => {
  assert.deepEqual(scissorsClick(null, 100), { kind: "start", at: 100 });
  assert.deepEqual(scissorsClick(100, 142), { kind: "range", start: 100, end: 142 });
});

test("scissors: an end clicked before the start still makes an ordered range", () => {
  assert.deepEqual(scissorsClick(100, 80), { kind: "range", start: 80, end: 100 });
});

test("an edge is grabbed within a few pixels, the nearer one wins", () => {
  assert.equal(grabbedEdge(103, 100, 400), "start");
  assert.equal(grabbedEdge(398, 100, 400), "end");
  assert.equal(grabbedEdge(250, 100, 400), null);
  assert.equal(grabbedEdge(102, 100, 104), "start");
});

test("alt zooms out", () => {
  assert.equal(zoomStep(false), 2, "the zoom tool: twice as close");
  assert.equal(zoomStep(true), 0.5, "Alt: twice as wide");
});

test("the first-clip hint matches the tool in hand", () => {
  assert.equal(pickHintLead("clip"), "Click the pictures to set the start, click again for the end");
  assert.equal(pickHintLead("pointer"), "Press D, then drag across the pictures");
});

test("B2-8: flag, hand and zoom each get their own hint, none says Drag", () => {
  const leads = ["flag", "hand", "zoom"].map(pickHintLead);
  assert.equal(new Set(leads).size, 3);
  for (const l of leads) assert.doesNotMatch(l, /^(Drag|Choose)/);
});

import { DEFAULT_SIZES } from "../../../modules/layout/utils/panelLayout";
import { TOOL_CURSORS, clampX, placeLabels, sourceLaneHeight, wheelAction } from "./laneTools";

test("wheel: sideways pans, Shift+wheel pans, Ctrl/Cmd+wheel zooms, plain vertical is left alone", () => {
  const e = { deltaX: 0, deltaY: 0, shiftKey: false, ctrlKey: false, metaKey: false };
  assert.deepEqual(wheelAction({ ...e, deltaX: 40, deltaY: 3 }), { kind: "pan", pixels: 40 });
  assert.deepEqual(wheelAction({ ...e, deltaY: 30, shiftKey: true }), { kind: "pan", pixels: 30 });
  assert.equal(wheelAction({ ...e, deltaY: 30 }), null);
  assert.deepEqual(wheelAction({ ...e, deltaY: -100, ctrlKey: true }), { kind: "zoom", factor: 1.25, notch: true }, "a wheel notch is one step");
  assert.deepEqual(wheelAction({ ...e, deltaY: 100, metaKey: true }), { kind: "zoom", factor: 1 / 1.25, notch: true });
  assert.deepEqual(wheelAction({ ...e, deltaY: -3, deltaMode: 1, ctrlKey: true }), { kind: "zoom", factor: 1.25, notch: true }, "a line-based wheel is a notch");
  const pinch = wheelAction({ ...e, deltaY: -2.5, ctrlKey: true });
  assert.equal(pinch?.kind === "zoom" && pinch.notch, false, "a pinch follows the fingers");
});

test("a scrub that leaves the lane stays on its ends", () => {
  assert.equal(clampX(-20, 500), 0);
  assert.equal(clampX(900, 500), 500);
  assert.equal(clampX(120, 500), 120);
});

test("each tool has its own cursor", () => {
  assert.equal(new Set(Object.values(TOOL_CURSORS)).size, 6);
});

test("a name that does not fit its bar continues into free space, and is cut only when space runs out", () => {
  const bars = [
    { left: 0, width: 20, label: "Brotherhood" }, // too narrow, 200px free after it
    { left: 220, width: 20, label: "Marriage" }, // too narrow, 30px free after it
    { left: 270, width: 300, label: "Short" }, // fits inside
    { left: 575, width: 10, label: "Lifestyle" }, // too narrow, nothing free after it
  ];
  const p = placeLabels(bars, 590);
  assert.deepEqual(p[0], { inside: false, outsideWidth: 93 }, "whole name, no ellipsis");
  assert.equal(p[1].inside, false);
  assert.ok(p[1].outsideWidth < 72, "cut to the 26px left");
  assert.equal(p[2].inside, true);
  assert.equal(p[3].inside, true, "no room: stays inside and truncates");
});

test("the Source lane is 68px at the default timeline and takes all the extra height", () => {
  assert.equal(sourceLaneHeight(DEFAULT_SIZES.timeline), 68);
  assert.equal(sourceLaneHeight(150), 68);
  assert.equal(sourceLaneHeight(DEFAULT_SIZES.timeline + 180), 248);
});

test("the default timeline holds the three lanes under the tools row and ruler", () => {
  // Transcript 32 + Source 68 + Clips 34, the ruler 26, the tools row 45, the panel's 8px padding.
  assert.ok(DEFAULT_SIZES.timeline >= 32 + 68 + 34 + 26 + 45 + 8);
});

import { cursorFor, zoomFromX } from "./laneTools";

test("V18-T-6: names laid out beside overlapping bars never run over the next bar or each other", () => {
  // Seven clips within two minutes of a 2 h video at zoom 0: 18 px bars, 3 px apart.
  const bars = Array.from({ length: 7 }, (_, i) => ({ left: 400 + i * 3, width: 18, label: `ACM-${i + 1}` }));
  const p = placeLabels(bars, 1262);
  // The last one has the free space after it; none of the others may print over a bar that starts after it.
  p.forEach((pl, i) => {
    if (pl.inside) return;
    const end = bars[i].left + bars[i].width + 4 + pl.outsideWidth;
    for (const other of bars) if (other.left > bars[i].left + 0.5) assert.ok(end <= other.left, `label ${i} runs over a bar at ${other.left}`);
  });
  assert.equal(p[0].inside, true, "no room beside a bar that overlaps the next: the name stays inside, cut");
  assert.equal(p[6].inside, false, "the last clip has room after it");
});

test("V18-T-11: the zoom tool's cursor zooms out while Alt is held", () => {
  assert.equal(cursorFor("zoom", false), "cursor-zoom-in");
  assert.equal(cursorFor("zoom", true), "cursor-zoom-out");
  assert.equal(cursorFor("hand", true), "cursor-grab", "Alt changes only the zoom tool");
});

test("V18-T-8: a slider position maps to a zoom and stays inside the slider's range (zoomed out to 100)", () => {
  assert.equal(zoomFromX(100, 100, 100), ZOOM_MIN);
  assert.equal(zoomFromX(50, 100, 100), ZOOM_MIN);
  assert.equal(zoomFromX(500, 100, 100), 100);
  assert.equal(zoomFromX(200, 100, 100), 100);
  assert.equal(zoomFromX(150, 100, 100), 50);
  assert.equal(zoomThumbPercent(0), 0, "Fit sits at the slider's left end");
  assert.equal(zoomThumbPercent(zoomFromX(130, 100, 100)), 30);
  assert.equal(zoomFromX(150, 100, 0), 0);
});

import { packRows } from "./laneTools";

test("V18-T-6: bars that overlap stack into rows; a lone bar stays full height", () => {
  const slots = packRows([
    { left: 0, width: 18 },
    { left: 10, width: 18 },
    { left: 20, width: 18 },
    { left: 200, width: 18 },
  ]);
  assert.deepEqual(slots[0], { row: 0, rows: 2, from: 0, to: 38 });
  assert.deepEqual(slots[1], { row: 1, rows: 2, from: 0, to: 38 });
  assert.deepEqual(slots[2], { row: 0, rows: 2, from: 0, to: 38 }); // fits after the first ended at 18
  assert.deepEqual(slots[3], { row: 0, rows: 1, from: 200, to: 218 });
  assert.equal(new Set(slots.slice(0, 3).map((s) => `${s.row}`)).size, 2);
});

test("V18-T-6: packed rows never overlap inside a row", () => {
  const bars = Array.from({ length: 30 }, (_, i) => ({ left: i * 5, width: 18 }));
  const slots = packRows(bars);
  for (let i = 0; i < bars.length; i++)
    for (let j = i + 1; j < bars.length; j++)
      if (slots[i].row === slots[j].row)
        assert.ok(bars[j].left >= bars[i].left + bars[i].width || bars[i].left >= bars[j].left + bars[j].width);
});

import { edgeScroll } from "./laneTools";

test("dragging near an end of the timeline scrolls it: harder the closer, full speed at or past the edge", () => {
  assert.equal(edgeScroll(400, 800), 0);
  assert.ok(edgeScroll(16, 800) < 0 && edgeScroll(16, 800) > -1);
  assert.ok(edgeScroll(784, 800) > 0 && edgeScroll(784, 800) < 1);
  assert.equal(edgeScroll(0, 800), -1);
  assert.equal(edgeScroll(-200, 800), -1);
  assert.equal(edgeScroll(1000, 800), 1);
  assert.ok(edgeScroll(8, 800) < edgeScroll(24, 800)); // closer is stronger (more negative)
  assert.equal(edgeScroll(5, 40), 0); // a lane too narrow for two zones never scrolls
});

test("Liam 29 Nov: a trackpad pinch is proportional, so a small pinch cannot cross the whole range", () => {
  const e = { deltaX: 0, deltaY: 3, shiftKey: false, ctrlKey: true, metaKey: false };
  // Thirty small events, the way a gentle pinch arrives. Today each added up to 20 zoom units: the whole range.
  let factor = 1;
  for (let i = 0; i < 30; i++) {
    const a = wheelAction(e);
    assert.ok(a && a.kind === "zoom");
    factor *= a.factor;
  }
  assert.ok(1 / factor < 2.5 && 1 / factor > 1.4, `30 events of 3 ended at x${(1 / factor).toFixed(2)}`);
  // The same pinch in 60 events of half the size is the same zoom.
  let half = 1;
  for (let i = 0; i < 60; i++) half *= (wheelAction({ ...e, deltaY: 1.5 }) as { factor: number }).factor;
  assert.ok(Math.abs(half - factor) < 0.01, "however many events it arrives in");
});
