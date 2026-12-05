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
import { GLOW_CAPTION_STYLE, PURPLE_CAPTION_STYLE } from "./burnCaptionStyle";
import { parseCaptionStyle } from "./captionLook";
import { captionSampleExport } from "./captionLook.fixture";
import type { Caption } from "./captionSplit";
import {
  buildBuiltInCaptionsFcpxml,
  builtInCaptionStyle,
  buildFinalCutCaptionsFcpxml,
  formatTime,
  isBuiltInTitleSource,
  parseFfmpegInfo,
  secondsToFrames,
  xmlEscape,
  type BuiltInTitleSource,
  type MediaInfo,
} from "./fcpxmlCaptions";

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

// ---------------------------------------------------------------------------
// Built-in looks (Glow/Purple Caption) and .moti-sourced styles: an ASSUMED title reference
// ---------------------------------------------------------------------------

const MOTI_SOURCE: BuiltInTitleSource = { kind: "moti", templateFileName: "Dr. Shadee Clips Subtitles.moti", burnStyle: PURPLE_CAPTION_STYLE };
const BASIC_SOURCE: BuiltInTitleSource = { kind: "basic", burnStyle: GLOW_CAPTION_STYLE };
const GLOW_SOURCE: BuiltInTitleSource = { kind: "glow", burnStyle: GLOW_CAPTION_STYLE };

test("Glow Caption (Clipr's one real shipped built-in) references its own real exported effect, copied verbatim from Liam's actual Final Cut export (Info.fcpxml, 4 Dec) — not a guess like Basic Title", () => {
  const xml = buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: GLOW_SOURCE });
  assert.match(xml, /<effect id="cfx1" name="Glow Caption" uid="~\/Titles\.localized\/Subtitles\.localized\/Glow Caption\/Glow Caption\.moti" src="file:\/\/\/Users\/liam\/Library\/Containers\/com\.apple\.FinalCutApp\/Data\/Movies\/Motion%20Templates\.localized\/Titles\.localized\/Subtitles\.localized\/Glow%20Caption\/Glow%20Caption\.moti"\/>/);
  assert.match(xml, /<title ref="cfx1" lane="1"/);
});

test("output validates against Apple's FCPXML 1.10 DTD (xmllint) for Glow's real effect reference", { skip: !hasXmllint }, () => {
  assert.equal(validate(buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: GLOW_SOURCE })), "");
});

test("a .moti-sourced style (Purple Caption) writes titles referencing the real installed-Motion-Templates path convention, never a fabricated real-export style", () => {
  const xml = buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: MOTI_SOURCE });
  assert.match(xml, /<effect id="cfx1" name="Dr\. Shadee Clips Subtitles" uid="~\/Titles\.localized\/Dr\. Shadee Clips Subtitles\.localized\/Dr\. Shadee Clips Subtitles\.moti"\/>/);
  assert.match(xml, /<title ref="cfx1"/);
  assert.match(xml, /fontColor="0\.478431 0\.239216 0\.533333 1"/);
  assert.match(xml, /backgroundColor="1 1 1 1"/);
  const titles = xml.match(/<title\b[^>]*>/g) ?? [];
  assert.equal(titles.length, 2);
});

test("Glow Caption (no real Motion template exists for it) falls back to Final Cut's own Basic Title (its real uid, not the old broken placeholder that imported as a plain clip), with Glow's font/colour/size/outline/glow set as its own text-style params", () => {
  const xml = buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: BASIC_SOURCE });
  assert.match(xml, /<effect id="cfx1" name="Basic Title" uid="\.\.\.\/Titles\.localized\/Bumper:Opener\.localized\/Basic Title\.localized\/Basic Title\.moti"\/>/);
  assert.match(xml, /font="Avenir Next Condensed Medium"/);
  assert.match(xml, /fontSize="85"/);
  assert.match(xml, /fontColor="1 1 1 1"/);
  assert.match(xml, /strokeColor="0 0 0 0\.3"/);
  assert.match(xml, /strokeWidth="-20"/);
  assert.match(xml, /shadowColor="0 0 0 1"/);
  assert.match(xml, /shadowBlurRadius="10"/);
});

test("negative control: the old placeholder uid (literal '...') never matched a real Final Cut effect, which is why it imported as a plain clip instead of a title — this is what the fix above replaced", () => {
  const broken = '<effect id="cfx1" name="Basic Title" uid=".../Basic Title.moti"/>';
  const xml = buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: BASIC_SOURCE });
  assert.equal(xml.includes(broken), false);
});

test("a built-in title carries a lane, same as a real uploaded style's title — Liam imported one of these and Final Cut showed no title clips at all, which a missing lane explains (every real export fixture always has one)", () => {
  const moti = buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: MOTI_SOURCE });
  const basic = buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: BASIC_SOURCE });
  const titles = [...(moti.match(/<title\b[^>]*>/g) ?? []), ...(basic.match(/<title\b[^>]*>/g) ?? [])];
  assert.equal(titles.length, 4);
  for (const t of titles) assert.match(t, /\blane="1"/);
});

test("negative control: without the fontColor attribute, a reader checking the burned-in colour made it onto the Final Cut title would wrongly pass", () => {
  const withoutColor = '<text-style font="Avenir Next Condensed Medium" fontSize="85" alignment="center"/>';
  assert.ok(!/fontColor="1 1 1 1"/.test(withoutColor), "proves the assertion above isn't vacuous");
});

test("allCaps styles (Purple Caption) upper-case the caption text in the built-in title, matching the burned-in video", () => {
  const xml = buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: MOTI_SOURCE });
  assert.match(xml, /<text-style ref="cts-a1-1">HELLO THERE<\/text-style>/);
  assert.equal(/<text-style ref="cts-a1-1">Hello there<\/text-style>/.test(xml), false);
});

test("output validates against Apple's FCPXML 1.10 DTD (xmllint) for both the moti-template and Basic Title paths", { skip: !hasXmllint }, () => {
  assert.equal(validate(buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: MOTI_SOURCE })), "");
  assert.equal(validate(buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: BASIC_SOURCE })), "");
});

test("DTD check can fail (mutation guard): a built-in title with no ref is rejected", { skip: !hasXmllint }, () => {
  const xml = buildBuiltInCaptionsFcpxml({ sourcePath: "/Users/liam/Movies/clip.mov", media: NTSC, captions: CAPTIONS, source: BASIC_SOURCE }).replace('<title ref="cfx1"', "<title");
  assert.notEqual(validate(xml), "");
});

test("isBuiltInTitleSource accepts a well-formed moti/basic source and rejects a malformed one crossing IPC", () => {
  assert.equal(isBuiltInTitleSource(MOTI_SOURCE), true);
  assert.equal(isBuiltInTitleSource(BASIC_SOURCE), true);
  assert.equal(isBuiltInTitleSource({ kind: "moti", burnStyle: PURPLE_CAPTION_STYLE }), false, "missing templateFileName");
  assert.equal(isBuiltInTitleSource({ kind: "moti", templateFileName: "", burnStyle: PURPLE_CAPTION_STYLE }), false, "empty templateFileName");
  assert.equal(isBuiltInTitleSource({ kind: "basic", burnStyle: { id: "x" } }), false, "malformed burnStyle");
  assert.equal(isBuiltInTitleSource(null), false);
  assert.equal(isBuiltInTitleSource("nope"), false);
});

test("builtInCaptionStyle: a built-in look becomes a CaptionStyle whose effect and title the project writer can use", () => {
  const style = builtInCaptionStyle({ kind: "glow", burnStyle: GLOW_CAPTION_STYLE });
  assert.match(style.effect, /<effect id="cfx1" name="Glow Caption"/);
  assert.match(style.title, /<text-style-def id="[^"]+">/);
  assert.match(style.title, /font="Avenir Next Condensed Medium"/);
  assert.equal(style.lane, "1");
});
