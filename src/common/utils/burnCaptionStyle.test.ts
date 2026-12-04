import assert from "node:assert/strict";
import test from "node:test";
import { GLOW_CAPTION_STYLE, PURPLE_CAPTION_STYLE, isBurnCaptionStyle } from "./burnCaptionStyle";

test("isBurnCaptionStyle accepts a real style and rejects a half-shaped or missing one, so a malformed IPC payload is dropped rather than trusted", () => {
  assert.equal(isBurnCaptionStyle(GLOW_CAPTION_STYLE), true);
  assert.equal(isBurnCaptionStyle(PURPLE_CAPTION_STYLE), true);
  assert.equal(isBurnCaptionStyle(undefined), false);
  assert.equal(isBurnCaptionStyle({}), false);
  assert.equal(isBurnCaptionStyle({ ...GLOW_CAPTION_STYLE, glow: undefined }), false);
  assert.equal(isBurnCaptionStyle({ ...GLOW_CAPTION_STYLE, fontColor: 5 }), false);
});

test("Purple Caption's outline/glow/shadow are all invisible (opacity/blur/scale chosen to render nothing), matching the preview images that show no stroke/glow/shadow", () => {
  assert.equal(PURPLE_CAPTION_STYLE.outline.opacity, 0);
  assert.equal(PURPLE_CAPTION_STYLE.glow.blur, 0);
  assert.equal(PURPLE_CAPTION_STYLE.glow.scaleX, 1);
  assert.equal(PURPLE_CAPTION_STYLE.shadow.distance, 0);
  assert.equal(PURPLE_CAPTION_STYLE.allCaps, true);
  assert.equal(PURPLE_CAPTION_STYLE.id, "purple-caption");
  assert.notEqual(PURPLE_CAPTION_STYLE.id, GLOW_CAPTION_STYLE.id);
});
