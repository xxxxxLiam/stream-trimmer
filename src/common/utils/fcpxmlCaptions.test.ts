/**
 * File: fcpxmlCaptions.test.ts
 * Path: src/common/utils/fcpxmlCaptions.test.ts
 * Description: Pins the single-clip FCPXML this writer produces for "Auto-caption a video for
 *   Final Cut…": one real-style connected <title> per caption, timed to the caption's own
 *   start/end, validated against Apple's FCPXML 1.10 DTD where xmllint is available.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parseCaptionStyle } from "./captionLook";
import { captionSampleExport } from "./captionLook.fixture";
import type { Caption } from "./captionSplit";
import { buildFinalCutCaptionsFcpxml, formatTime, parseFfmpegInfo, secondsToFrames, xmlEscape, type MediaInfo } from "./fcpxmlCaptions";

const DTD = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "renderer",
  "src",
  "shared",
  "utils",
  "fixtures",
  "fcpxml-1.10.dtd",
);
const hasXmllint = spawnSync("xmllint", ["--version"]).status === 0;

function validate(xml: string): string {
  const dir = mkdtempSync(join(tmpdir(), "fcpxml-captions-"));
  const file = join(dir, "t.fcpxml");
  writeFileSync(file, xml);
  const r = spawnSync("xmllint", ["--noout", "--dtdvalid", DTD, file], { encoding: "utf8" });
  return r.status === 0 ? "" : r.stderr;
}

const NTSC: MediaInfo = { width: 1920, height: 1080, fps: { num: 30000, den: 1001 }, durationSec: 10.01, hasAudio: true, audioRate: "48k", audioChannels: 2 };

function style() {
  const parsed = parseCaptionStyle(captionSampleExport());
  assert.ok(parsed.ok);
  return parsed.ok ? parsed.style : (undefined as never);
}

const CAPTIONS: Caption[] = [
  { start: 0, end: 2, text: "Hello there" },
  { start: 2.5, end: 5, text: "This is a caption" },
];

test("frame-rate text parsing is reused verbatim from the renderer's own ffmpeg -i fallback", () => {
  const stderr = "Duration: 00:00:10.01, start: 0.000000, bitrate: 1000 kb/s\n" + "Stream #0:0: Video: h264, yuv420p, 1920x1080, 30 fps\n" + "Stream #0:1: Audio: aac, 48000 Hz, stereo\n";
  const info = parseFfmpegInfo(stderr);
  assert.equal(info.width, 1920);
  assert.equal(info.height, 1080);
  assert.equal(info.fps.num, 30);
  assert.equal(info.hasAudio, true);
  assert.equal(info.audioRate, "48k");
  assert.equal(info.audioChannels, 2);
});

test("one connected title per caption, timed to that caption's own start and duration", () => {
  const xml = buildFinalCutCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, style: style() });
  const titles = xml.match(/<title\b[^>]*>/g) ?? [];
  assert.equal(titles.length, 2);
  assert.match(titles[0], /offset="0s"/);
  assert.match(titles[0], new RegExp(`duration="${formatTime(secondsToFrames(2, NTSC.fps), NTSC.fps).replace(/\//, "\\/")}"`));
  assert.match(titles[1], new RegExp(`offset="${formatTime(secondsToFrames(2.5, NTSC.fps), NTSC.fps).replace(/\//, "\\/")}"`));
  assert.match(xml, /<text-style ref="cts-a1-1">Hello there<\/text-style>/);
  assert.match(xml, /<text-style ref="cts-a1-2">This is a caption<\/text-style>/);
});

test("the real uploaded effect resource is written, never a fabricated one", () => {
  const xml = buildFinalCutCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, style: style() });
  assert.match(xml, /<effect id="cfx1" name="Glow Caption"/);
  assert.match(xml, /<title ref="cfx1"/);
});

test("negative control: a title with no text-style-def would be missing its caption text (proves the regex above isn't vacuous)", () => {
  const broken = '<title ref="cfx1" offset="0s" name="x" start="3600s" duration="1s"></title>';
  assert.ok(!/<text-style ref="cts-a1-1">Hello there<\/text-style>/.test(broken));
});

test("escapes an apostrophe in the source file name", () => {
  const xml = buildFinalCutCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/Liam's clip.mov", media: NTSC, captions: CAPTIONS, style: style() });
  assert.match(xml, /name="Liam&apos;s clip\.mov"/);
  assert.equal(xml.includes("Liam's clip.mov\""), false);
});

test("output validates against Apple's FCPXML 1.10 DTD (xmllint)", { skip: !hasXmllint }, () => {
  const xml = buildFinalCutCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, style: style() });
  assert.equal(validate(xml), "");
});

test("no captions still produces a DTD-valid document (an empty asset-clip, self-closed)", { skip: !hasXmllint }, () => {
  const xml = buildFinalCutCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: [], style: style() });
  assert.match(xml, /<asset-clip[^>]*\/>/);
  assert.equal(validate(xml), "");
});

test("DTD check can fail (mutation guard): a title with no ref is rejected", { skip: !hasXmllint }, () => {
  const xml = buildFinalCutCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, style: style() }).replace('<title ref="cfx1"', "<title");
  assert.notEqual(validate(xml), "");
});

test("xmlEscape re-exported here matches the renderer's own escaping", () => {
  assert.equal(xmlEscape(`a & b "c" <d>`), "a &amp; b &quot;c&quot; &lt;d&gt;");
});
