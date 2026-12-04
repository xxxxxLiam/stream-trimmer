/**
 * File: captionPreviewStyle.test.ts
 * Path: src/renderer/src/features/captions/utils/captionPreviewStyle.test.ts
 */
import assert from "node:assert/strict";
import test from "node:test";
import { captionPreviewStyle } from "./captionPreviewStyle";
import { GLOW_STYLE_ID, PURPLE_STYLE_ID, type SavedCaptionStyle } from "../../../shared/utils/captionStyles";

test("Glow Caption's preview carries its own font/colour/glow and no background", () => {
  const look = captionPreviewStyle(GLOW_STYLE_ID, []);
  assert.equal(look.color, "#FFFFFF");
  assert.equal(look.fontFamily, "Avenir Next Condensed Medium");
  assert.ok(look.textShadow && look.textShadow.length > 0);
  assert.equal(look.background, undefined);
});

test("Purple Caption's preview carries its own purple, all-caps, a real background plate, and no glow/outline/shadow", () => {
  const look = captionPreviewStyle(PURPLE_STYLE_ID, []);
  assert.equal(look.color, "#7A3D88");
  assert.equal(look.allCaps, true);
  assert.deepEqual(look.background, { color: "#FFFFFF", opacity: 1 });
  assert.equal(look.textShadow, undefined);
});

test("an uploaded Final Cut style's preview reads font/colour straight off its own kept text-style-def XML", () => {
  const saved: SavedCaptionStyle[] = [
    {
      id: "c-1",
      name: "Neon",
      style: {
        version: "1.13",
        effect: '<effect id="cfx1" name="Neon"/>',
        title: '<text-style-def id="ts1"><text-style font="Helvetica Neue" fontColor="0 0.811938 1 1"/></text-style-def>',
        role: "subtitles.en-ZA",
        lane: "1",
        found: ["Neon"],
      },
      addedAt: 0,
    },
  ];
  const look = captionPreviewStyle("c-1", saved);
  assert.equal(look.fontFamily, "Helvetica Neue");
  assert.equal(look.color, "#00CFFF");
  assert.equal(look.textShadow, "var(--caption-glow)", "no BurnCaptionStyle exists for a Final Cut export, so this keeps the old generic glow");
});

test("a saved .moti style's preview is its own real BurnCaptionStyle, not the generic look", () => {
  const saved: SavedCaptionStyle[] = [
    {
      id: "c-2",
      name: "Mine",
      kind: "moti",
      burnStyle: {
        id: "c-2",
        name: "Mine",
        fontFamily: "Helvetica",
        fontColor: "#00FF00",
        fontSizeBase: 85,
        fontSizePop: 85,
        popDurationSec: 0,
        glow: { color: "#00FF00", scaleX: 1, scaleY: 1, blur: 0, offsetX: 0, offsetY: 0 },
        outline: { color: "#00FF00", opacity: 0, width: 0, blur: 0 },
        shadow: { color: "#00FF00", blur: 0, distance: 0 },
        fadeIn: { from: 1, to: 1, durationSec: 0 },
      },
      addedAt: 0,
    },
  ];
  const look = captionPreviewStyle("c-2", saved);
  assert.equal(look.color, "#00FF00");
  assert.equal(look.textShadow, undefined);
});

test("an unknown id gets an empty look, not a crash or a fabricated one", () => {
  assert.deepEqual(captionPreviewStyle("nope", []), {});
});
