import assert from "node:assert/strict";
import test from "node:test";
import { fitToYunetInput, faceCenterToSourceFraction } from "./letterbox";

test("a landscape 1920x1080 frame scales down by width (the wider dimension), padded at the bottom", () => {
  const box = fitToYunetInput(1920, 1080);
  assert.equal(box.scale, 640 / 1920);
  assert.equal(box.fitWidth, 640);
  assert.ok(box.fitHeight < 640, "shorter than the full 640 once scaled, so the rest is padding");
});

test("a square 640x640 frame needs no scaling at all", () => {
  const box = fitToYunetInput(640, 640);
  assert.equal(box.scale, 1);
  assert.equal(box.fitWidth, 640);
  assert.equal(box.fitHeight, 640);
});

test("a detection at the fitted box's own center maps back to the source frame's center", () => {
  const box = fitToYunetInput(1920, 1080);
  const { x, y } = faceCenterToSourceFraction(box.fitWidth / 2, box.fitHeight / 2, 1920, 1080, box);
  assert.ok(Math.abs(x - 0.5) < 1e-9);
  assert.ok(Math.abs(y - 0.5) < 1e-9);
});
