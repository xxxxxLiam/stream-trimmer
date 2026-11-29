/**
 * File: useZoomTween.test.ts
 * Path: src/renderer/src/features/player/hooks/useZoomTween.test.ts
 * Description: Pins the zoom easing: 150 ms ease-out for buttons, keys, notches and Fit; a pinch and a slider drag skip it.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ZOOM_TWEEN_MS, easeOut } from "./useZoomTween";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the easing runs 150 ms, quick at first and settling on exactly 1", () => {
  assert.equal(ZOOM_TWEEN_MS, 150);
  assert.equal(easeOut(0), 0);
  assert.equal(easeOut(1), 1);
  assert.ok(easeOut(0.5) > 0.5, "ease-out: more than half done at half time");
  assert.equal(easeOut(2), 1);
  assert.equal(easeOut(-1), 0);
});

test("Liam 29 Nov: buttons, keys, notches, the zoom tool and Fit ease; a pinch and a slider drag follow the hand directly", () => {
  const c = read("./useTimelineController.ts");
  assert.match(c, /tween\.run\(\(p\) => setZoomAround\(/, "discrete changes ease");
  assert.match(c, /\(tween\.cancel\(\), setZoomAround\(z, t, f\)\)/, "a pinch cancels any tween and follows the fingers");
  assert.match(c, /if \(ask\.direct\) \{\s*tween\.cancel\(\);\s*setZoomAround\(/, "a slider drag follows the hand");
  assert.match(c, /easeTo = \(zoom: number, focus: number\)/, "Fit eases");
  const effects = read("./useTimelineEffects.ts");
  assert.match(effects, /a\.easeTo\(zoomForSpan\(/);
  const tween = read("./useZoomTween.ts");
  assert.match(tween, /prefers-reduced-motion: reduce/);
  assert.match(tween, /frame\(1\);\s*return;/, "reduced motion jumps");
});

test("Liam 29 Nov: Cmd/Ctrl + and − zoom the timeline on the playhead; Shift+Z fits it; − and + presses answer on the playhead", () => {
  const effects = read("./useTimelineEffects.ts");
  assert.match(effects, /\["=", "\+", "-", "_"\]\.includes\(e\.key\)/);
  assert.match(effects, /requestZoomBy\(e\.key === "=" \|\| e\.key === "\+" \? ZOOM_STEP_FACTOR : 1 \/ ZOOM_STEP_FACTOR\)/);
  assert.match(effects, /e\.key\.toLowerCase\(\) === "z"\) \{\s*e\.preventDefault\(\);\s*requestFit\(\)/);
  const c = read("./useTimelineController.ts");
  assert.match(c, /const onScreen = L\.playhead >= L\.win\.start/, "the playhead when it is in view, else the middle");
  const tools = read("../components/TimelineTools.tsx");
  assert.match(tools, /onClick=\{\(\) => zoomBy\(1 \/ ZOOM_STEP_FACTOR\)\}/);
  assert.match(tools, /onClick=\{\(\) => zoomBy\(ZOOM_STEP_FACTOR\)\}/);
});
