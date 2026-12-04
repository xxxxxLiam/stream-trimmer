import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { parseMotiCaptionStyle } from "./motiCaptionStyle";

const FIXTURE = readFileSync(path.join(import.meta.dirname, "__fixtures__", "moti", "purple-caption.moti"), "utf8");

test("reads the real 'Purple Caption' source .moti: bold condensed font, the right purple, all caps", () => {
  const result = parseMotiCaptionStyle(FIXTURE, "x", "Purple Caption");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.style.fontFamily, "Avenir Next Condensed Bold");
  assert.equal(result.style.fontColor, "#7A3D88");
  assert.equal(result.style.allCaps, true);
  assert.ok(result.found.join(" ").includes("Avenir Next Condensed Bold"));
});

test("outline/glow/shadow come back off, matching the preview images (no visible stroke/glow/shadow) - Motion's own enabled bit for these isn't decoded, see the file header", () => {
  const result = parseMotiCaptionStyle(FIXTURE, "x", "Purple Caption");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.style.outline.opacity, 0);
  assert.equal(result.style.glow.blur, 0);
  assert.equal(result.style.shadow.distance, 0);
});

test("a non-.moti file is refused with a plain-words message, not a crash - negative control for the ozxmlscene sniff", () => {
  const result = parseMotiCaptionStyle("<html><body>not a template</body></html>", "x", "Mine");
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.message, /Motion template/);
});

test("a .moti with no text layer's Style factory is refused, not silently given a blank/default look", () => {
  const empty = `<?xml version="1.0"?><!DOCTYPE ozxmlscene><ozml version="5.15"><scene></scene></ozml>`;
  const result = parseMotiCaptionStyle(empty, "x", "Mine");
  assert.equal(result.ok, false);
});

test("reads the real 'Purple Caption' source .moti's own Background layer: a real plate behind the text, not switched off, white fill, fully opaque", () => {
  const result = parseMotiCaptionStyle(FIXTURE, "x", "Purple Caption");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.style.background, { color: "#FFFFFF", opacity: 1 });
  assert.ok(result.found.includes("a background"));
});

test("a template with no Background layer at all gets no background - not fabricated for every template", () => {
  const noBackground = FIXTURE.replace('<layer name="Background" id="3336685305">', '<layer name="Not Background" id="3336685305">');
  const result = parseMotiCaptionStyle(noBackground, "x", "Mine");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.style.background, undefined);
});

test("a Background layer whose shape is switched off (<enabled>0</enabled>) is not read as a visible background", () => {
  const disabled = FIXTURE.replace(
    '<layer name="Background" id="3336685305">\n\t\t\t<scenenode name="Shape" id="3336678548" factoryID="16" version="5">',
    '<layer name="Background" id="3336685305">\n\t\t\t<scenenode name="Shape" id="3336678548" factoryID="16" version="5">\n\t\t\t\t<enabled>0</enabled>',
  );
  assert.notEqual(disabled, FIXTURE, "the replacement must actually have matched something, or this test proves nothing");
  const result = parseMotiCaptionStyle(disabled, "x", "Mine");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.style.background, undefined);
});

test("buildCaptionAss actually uppercases the text when allCaps is set - the real effect of the parsed style, not just a flag nobody reads", async () => {
  const { buildCaptionAss } = await import("./burnCaptionAss");
  const { PURPLE_CAPTION_STYLE } = await import("./burnCaptionStyle");
  const ass = buildCaptionAss([{ start: 0, end: 1, text: "add text here" }], PURPLE_CAPTION_STYLE, { width: 1920, height: 1080 });
  assert.match(ass, /ADD TEXT HERE/);
  assert.doesNotMatch(ass, /add text here/);
});
