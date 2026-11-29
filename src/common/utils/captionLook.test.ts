/**
 * File: captionLook.test.ts
 * Path: src/common/utils/captionLook.test.ts
 * Description: What parseCaptionStyle keeps from a Final Cut export with a caption title, and its
 *   plain-word errors.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { parseCaptionStyle } from "./captionLook";
import { GLOW_CAPTION_TITLE, captionSampleExport } from "./captionLook.fixture";

test("keeps the effect and title, renames the effect, and says what it found in words", () => {
  const result = parseCaptionStyle(captionSampleExport());
  assert.ok(result.ok, "expected ok:true");
  if (!result.ok) return;
  assert.equal(result.style.version, "1.13");
  assert.equal(result.style.role, "subtitles.en-ZA");
  assert.equal(result.style.lane, "1");
  assert.match(result.style.effect, /id="cfx1"/);
  assert.match(result.style.effect, /name="Glow Caption"/);
  assert.deepEqual(result.style.found, ["Glow Caption, Avenir Next Condensed"]);
});

test("a kept child that itself refs the title's own effect id is renamed to match", () => {
  const title =
    '<title ref="r20" lane="1" offset="0s" name="T" start="3600s" duration="24/30s" role="subtitles.en-ZA">' +
    '<param name="Look" key="k" value="0" ref="r20"/>' +
    '<text><text-style ref="ts1">Hi</text-style></text><text-style-def id="ts1"><text-style font="Helvetica"/></text-style-def></title>';
  const result = parseCaptionStyle(captionSampleExport({ title }));
  assert.ok(result.ok);
  if (!result.ok) return;
  assert.match(result.style.title, /ref="cfx1"/);
  assert.doesNotMatch(result.style.title, /ref="r20"/);
});

test("drops offset, start, duration, name and the text itself; keeps params and text-style-def", () => {
  const result = parseCaptionStyle(captionSampleExport());
  assert.ok(result.ok);
  if (!result.ok) return;
  assert.doesNotMatch(result.style.title, /offset="0s"/);
  assert.doesNotMatch(result.style.title, /start="3600s"/);
  assert.doesNotMatch(result.style.title, /duration="24\/30s"/);
  assert.doesNotMatch(result.style.title, /What are things/);
  assert.match(result.style.title, /<param name="Position"/);
  assert.match(result.style.title, /<text-style-def/);
});

test("the export version is carried through for every version Final Cut writes today", () => {
  for (const v of ["1.10", "1.11", "1.12", "1.13", "1.15"]) {
    const result = parseCaptionStyle(captionSampleExport({ version: v }));
    assert.ok(result.ok);
    if (result.ok) assert.equal(result.style.version, v);
  }
});

test("plain-word errors: empty, not XML, no title at all", () => {
  assert.deepEqual(parseCaptionStyle("   "), { ok: false, message: "That file is empty. Export your Final Cut project again." });
  const notXml = parseCaptionStyle("just some words");
  assert.ok(!notXml.ok);
  if (!notXml.ok) assert.match(notXml.message, /does not look like a Final Cut XML export/);
  const noTitle = parseCaptionStyle(captionSampleExport({ title: "" }));
  assert.ok(!noTitle.ok);
  if (!noTitle.ok) assert.match(noTitle.message, /No caption title was found/);
});

test("a title whose kept children are all missing has no caption style to read", () => {
  const result = parseCaptionStyle(
    captionSampleExport({ title: '<title ref="r20" lane="1" offset="0s" name="T" start="3600s" duration="24/30s"/>' }),
  );
  assert.ok(!result.ok);
  if (!result.ok) assert.match(result.message, /No caption title was found/);
});

test("the effect a title uses but the export lacks is treated as no caption found", () => {
  const result = parseCaptionStyle(captionSampleExport({ effects: "" }));
  assert.ok(!result.ok);
  if (!result.ok) assert.match(result.message, /No caption title was found/);
});

test("prefers the first title whose role starts with subtitles over an earlier, unrelated title", () => {
  const otherEffect =
    '    <effect id="r30" name="Basic Title" uid="x"/>\n' + '    <effect id="r20" name="Glow Caption" uid="y" src="z"/>';
  const otherTitle =
    '<title ref="r30" lane="2" offset="0s" name="Lower Third" start="3600s" duration="24/30s">' +
    '<text><text-style ref="ts1">Hi</text-style></text><text-style-def id="ts1"><text-style font="Helvetica"/></text-style-def></title>' +
    GLOW_CAPTION_TITLE;
  const result = parseCaptionStyle(captionSampleExport({ effects: otherEffect, title: otherTitle }));
  assert.ok(result.ok);
  if (!result.ok) return;
  assert.equal(result.style.role, "subtitles.en-ZA");
  assert.match(result.style.effect, /name="Glow Caption"/);
});

test("falls back to the first title connected to a clip when none has a subtitles role", () => {
  const plainEffect = '    <effect id="r30" name="Basic Title" uid="x" src="z"/>';
  const plainTitle =
    '<title ref="r30" lane="2" offset="0s" name="Lower Third" start="3600s" duration="24/30s" role="titles">' +
    '<param name="Position" key="k" value="0 0"/>' +
    '<text><text-style ref="ts1">Hi</text-style></text><text-style-def id="ts1"><text-style font="Helvetica"/></text-style-def></title>';
  const result = parseCaptionStyle(captionSampleExport({ effects: plainEffect, title: plainTitle }));
  assert.ok(result.ok);
  if (!result.ok) return;
  assert.equal(result.style.role, "titles");
  assert.match(result.style.effect, /name="Basic Title"/);
});

test("found falls back to a plain phrase when neither the effect name nor a font is present", () => {
  const nameless = '    <effect id="r20" name="" uid="x" src="z"/>';
  const title =
    '<title ref="r20" lane="1" offset="0s" name="T" start="3600s" duration="24/30s" role="subtitles.en-ZA">' +
    '<param name="Position" key="k" value="0 0"/>' +
    '<text><text-style ref="ts1">Hi</text-style></text><text-style-def id="ts1"></text-style-def></title>';
  const result = parseCaptionStyle(captionSampleExport({ effects: nameless, title }));
  assert.ok(result.ok);
  if (!result.ok) return;
  assert.deepEqual(result.style.found, ["Your caption style"]);
});

test("an export whose tags do not balance is refused in plain words", () => {
  const result = parseCaptionStyle(captionSampleExport().replace("</spine>", ""));
  assert.ok(!result.ok);
  if (!result.ok) assert.match(result.message, /does not look like a Final Cut XML export/);
});
