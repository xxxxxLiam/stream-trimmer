/**
 * File: transcriptCells.test.ts
 * Path: src/renderer/src/features/player/utils/transcriptCells.test.ts
 * Description: Pins the zoomed-out Transcript lane: a cell per Source tile, the line at the tile's centre.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { holdsSection, lineAtTime, PLAIN_TILE_PX, showsCells, tileWidth, tiles } from "./transcriptCells";
import { linearAxis } from "./timelineAxis";

const lines = [
  { start: 0, end: 5, text: "welcome back" },
  { start: 5, end: 12, text: "so how did you" },
  { start: 30, end: 36, text: "nobody wanted" },
];

test("lineAtTime: the line holding the time, else the nearest before, else none", () => {
  assert.equal(lineAtTime(lines, 2)?.text, "welcome back");
  assert.equal(lineAtTime(lines, 5)?.text, "so how did you");
  assert.equal(lineAtTime(lines, 20)?.text, "so how did you", "in a gap: the nearest line before");
  assert.equal(lineAtTime(lines, 99)?.text, "nobody wanted");
  assert.equal(lineAtTime(lines, -1), null, "before the first line: empty");
  assert.equal(lineAtTime([], 3), null);
});

test("tileWidth: the level's frame scaled to the strip, 64px for the plain stripe", () => {
  assert.equal(tileWidth(undefined, 32), PLAIN_TILE_PX);
  const level = { width: 160, height: 90, columns: 5, rows: 5, fps: 0.1, sheets: [] } as never;
  assert.equal(tileWidth([level], 90), 160);
  assert.equal(tileWidth([level], 45), 80);
});

test("tiles: one per tile width across footage, with the time at each centre and its stretch", () => {
  const axis = linearAxis({ start: 0, end: 600 }, 640); // 10 tiles of 64px, 60 s each
  const t = tiles(axis, 64, 600);
  assert.equal(t.length, 10);
  assert.equal(Math.round(t[0].t), 30);
  assert.equal(Math.round(t[0].t1), 60);
  assert.equal(t[1].x, 64);
});

test("showsCells: zoomed out the lines are narrower than a tile; zoomed in they are not", () => {
  const out = [{ start: 0, end: 5, text: "a" }, { start: 5, end: 9, text: "b" }];
  assert.equal(showsCells(out, 64, (t) => t * 0.1), true);
  assert.equal(showsCells(out, 64, (t) => t * 20), false);
  assert.equal(showsCells([], 64, (t) => t), false);
});

test("holdsSection: a cell holds a section when any part of it falls inside the stretch", () => {
  assert.equal(holdsSection([{ start: 4324, end: 4366 }], 4320, 4380), true);
  assert.equal(holdsSection([{ start: 4324, end: 4366 }], 4380, 4440), false);
  assert.equal(holdsSection([{ start: 4324, end: 4366 }], 4000, 4324), false);
});
