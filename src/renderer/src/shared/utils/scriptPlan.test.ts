/**
 * File: scriptPlan.test.ts
 * Path: src/renderer/src/shared/utils/scriptPlan.test.ts
 * Description: Script-cut plan step 2 (download a little wider) and the marker/line helpers.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { scriptMarkers, scriptSkippedLines, widenForScript } from "./scriptPlan";

test("a clip with no script is not touched at all", () => {
  assert.equal(widenForScript([{ start: 10, end: 40 }], 600), null);
  assert.equal(widenForScript([{ start: 10, end: 40, script: "   " }], 600), null);
});

test("a scripted section downloads 1.5s each side, and its place in the joined file is worked out from the widened lengths", () => {
  const w = widenForScript([{ start: 10, end: 40, script: "the main part" }, { start: 100, end: 110, script: "the hook" }], 600)!;
  assert.deepEqual(w.segments, [{ start: 8.5, end: 41.5 }, { start: 98.5, end: 111.5 }]);
  assert.deepEqual(w.sections, [
    { spanStart: 0, spanEnd: 33, script: "the main part" },
    { spanStart: 33, spanEnd: 46, script: "the hook" },
  ]);
});

test("widening is clamped to the start of the video and to its end", () => {
  const w = widenForScript([{ start: 0.5, end: 4, script: "a" }, { start: 98, end: 100, script: "b" }], 100)!;
  assert.deepEqual(w.segments, [{ start: 0, end: 5.5 }, { start: 96.5, end: 100 }]);
  assert.deepEqual(w.sections.map((s) => [s.spanStart, s.spanEnd]), [[0, 5.5], [5.5, 9]]);
});

test("a mixed clip: sections without a script are downloaded as marked and carry an empty script", () => {
  const w = widenForScript([{ start: 20, end: 30 }, { start: 50, end: 60, script: "words" }], 600)!;
  assert.deepEqual(w.segments, [{ start: 20, end: 30 }, { start: 48.5, end: 61.5 }]);
  assert.deepEqual(w.sections.map((s) => s.script), ["", "words"]);
});

test("unheard words become one Check marker per spot, a skipped section becomes a 'didn't match' marker at its start", () => {
  const sections = [{ spanStart: 0, spanEnd: 10, script: "a" }, { spanStart: 10, spanEnd: 20, script: "b" }];
  const m = scriptMarkers(
    { keptRanges: [], words: [], unmatched: [{ text: "ten", at: 2 }, { text: "years", at: 2 }, { text: "ago", at: 5 }], sectionsSkipped: [{ index: 1, matched: 0.4 }] },
    sections,
  );
  assert.deepEqual(m, [
    { at: 2, text: "Check: 'ten years' not heard" },
    { at: 5, text: "Check: 'ago' not heard" },
    { at: 10, text: "Script didn't match here" },
  ]);
});

test("the plain line names the clip, and the section only when the clip has more than one", () => {
  const r = { keptRanges: [], words: [], unmatched: [], sectionsSkipped: [{ index: 1, matched: 0.2 }] };
  assert.deepEqual(scriptSkippedLines("Orbit Two", r, 2), ["Orbit Two, section 2: the script did not match what was said, so it was kept whole."]);
  assert.deepEqual(scriptSkippedLines("Orbit Two", r, 1), ["Orbit Two: the script did not match what was said, so it was kept whole."]);
});
