/**
 * File: burnCaptionAss.test.ts
 * Path: src/renderer/src/shared/utils/burnCaptionAss.test.ts
 * Description: Tests for the auto-edit phase 1 ASS caption burn-in generator (item 5, Glow Caption).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { assTime, buildCaptionAss } from "./burnCaptionAss";
import { GLOW_CAPTION_STYLE, PURPLE_CAPTION_STYLE, type BurnCaptionStyle } from "./burnCaptionStyle";

const CANVAS = { width: 1080, height: 1920 };
const ONE_CAPTION = [{ start: 1.2, end: 3.456, text: "Hello friend" }];

test("assTime formats H:MM:SS.cc", () => {
  assert.equal(assTime(0), "0:00:00.00");
  assert.equal(assTime(1.2), "0:00:01.20");
  assert.equal(assTime(61.5), "0:01:01.50");
  assert.equal(assTime(3600), "1:00:00.00");
  assert.equal(assTime(3.456), "0:00:03.46", "rounds to the nearest centisecond");
});

test("the document has a Script Info header sized to the project's own canvas, and the two styles", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  assert.match(ass, /\[Script Info\][\s\S]*PlayResX: 1080[\s\S]*PlayResY: 1920/);
  assert.match(ass, /\[V4\+ Styles\]/);
  assert.match(ass, /^Style: Main,Avenir Next Condensed Medium,85,/m);
  assert.match(ass, /^Style: Glow,Avenir Next Condensed Medium,85,/m);
  assert.match(ass, /\[Events\]/);
});

test("every caption becomes two Dialogue lines at the same start/end: a Glow line behind, a Main line on top", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  const lines = ass.split("\n").filter((l) => l.startsWith("Dialogue:"));
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^Dialogue: 0,0:00:01\.20,0:00:03\.46,Glow,/);
  assert.match(lines[1], /^Dialogue: 1,0:00:01\.20,0:00:03\.46,Main,/);
  assert.match(lines[0], /Hello friend/);
  assert.match(lines[1], /Hello friend/);
});

test("the pop goes from the style's base size to its pop size, as a percentage scale, over popDurationSec", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  const main = ass.split("\n").find((l) => l.includes(",Main,"))!;
  // 90/85 = 105.88...%, over 170ms (0.17s).
  assert.match(main, /\\fscx100\\fscy100\\t\(0,170,\\fscx105\.88\\fscy105\.88\)/);
});

test("the glow keeps its own 1.5x/1.2x scale at rest, and the same pop ratio applied on top of it", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  const glow = ass.split("\n").find((l) => l.includes(",Glow,") && l.startsWith("Dialogue:"))!;
  assert.match(glow, /\\fscx150\\fscy120\\t\(0,170,\\fscx158\.82\\fscy127\.06\)/);
});

test("opacity fades from 50% to 100% over fadeIn.durationSec, in ASS's inverted alpha", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  const main = ass.split("\n").find((l) => l.includes(",Main,"))!;
  // 50% opacity -> &H80&, fading to 100% opacity -> &H00&, over 100ms (0.1s).
  assert.match(main, /\\alpha&H80&\\t\(0,100,\\alpha&H00&\)/);
});

test("the glow sits at the frame's own centre, offset by the style's own glow offset", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  const main = ass.split("\n").find((l) => l.includes(",Main,"))!;
  const glow = ass.split("\n").find((l) => l.includes(",Glow,") && l.startsWith("Dialogue:"))!;
  assert.match(main, /\\pos\(540,960\)/, "the main line sits dead centre of a 1080x1920 canvas");
  assert.match(glow, /\\pos\(544\.7,955\.8\)/, "540+4.7, 960-4.2");
});

test("colours: white text, a translucent black outline (30% opacity), opaque black shadow and glow", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  assert.match(ass, /^Style: Main,[^,]+,85,&H00FFFFFF,&H000000FF,&HB3000000,&H00000000,/m, "white fill, 30%-opaque black outline, opaque black shadow colour");
  assert.match(ass, /^Style: Glow,[^,]+,85,&H00000000,&H000000FF,&H00000000,&H00000000,/m, "opaque black glow fill");
});

test("outline/shadow blur on the Main line is the average of the style's two blur numbers (no second blur slot in ASS)", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  const main = ass.split("\n").find((l) => l.includes(",Main,"))!;
  assert.match(main, /\\blur25\\fscx100/, "(outline.blur 40 + shadow.blur 10) / 2 = 25");
});

test("text is ASS-escaped: braces, backslashes and newlines never break the override block", () => {
  const ass = buildCaptionAss([{ start: 0, end: 1, text: "a{b}c\\d" }], GLOW_CAPTION_STYLE, CANVAS);
  assert.match(ass, /a\\\{b\\\}c\\\\d/);
});

test("negative control: a different style's own numbers change the output, not just the style name", () => {
  const custom: BurnCaptionStyle = { ...GLOW_CAPTION_STYLE, id: "x", name: "X", fontSizeBase: 50, fontSizePop: 50, fadeIn: { from: 1, to: 1, durationSec: 0 } };
  const ass = buildCaptionAss(ONE_CAPTION, custom, CANVAS);
  const main = ass.split("\n").find((l) => l.includes(",Main,"))!;
  assert.match(main, /\\fscx100\\fscy100\\t\(0,170,\\fscx100\\fscy100\)/, "no pop when base and pop sizes are equal");
  assert.match(main, /\\alpha&H00&\\t\(0,0,\\alpha&H00&\)/, "no fade when opacities are equal");
});

test("no captions gives a valid, empty-events document (no trailing garbage line)", () => {
  const ass = buildCaptionAss([], GLOW_CAPTION_STYLE, CANVAS);
  assert.match(ass, /\[Events\]\nFormat: [^\n]+\n$/);
});

test("a style with its own background (Purple Caption) draws the Main line as an opaque box fit to the text (BorderStyle 3), not an outline (1)", () => {
  const ass = buildCaptionAss(ONE_CAPTION, PURPLE_CAPTION_STYLE, CANVAS);
  assert.match(ass, /^Style: Main,[^,]+,85,&H00883D7A,&H000000FF,&HFF883D7A,&H00FFFFFF,0,0,0,0,100,100,0,0,3,0,0,5,0,0,0,1$/m, "BorderStyle 3, BackColour the decoded white plate, opaque (alpha 00)");
  assert.doesNotMatch(ass, /^Style: Glow,[^,]+,85,.*,3,/m, "the Glow line never gets the background box");
});

test("a style with no background keeps the ordinary outline BorderStyle (1), matching Glow Caption today", () => {
  const ass = buildCaptionAss(ONE_CAPTION, GLOW_CAPTION_STYLE, CANVAS);
  assert.match(ass, /^Style: Main,[^,]+,85,[^,]+,[^,]+,[^,]+,&H00000000,0,0,0,0,100,100,0,0,1,/m);
});
