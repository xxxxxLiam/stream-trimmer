/**
 * File: fcpxml.test.ts
 * Path: src/renderer/src/shared/utils/fcpxml.test.ts
 * Description: Pins the FCPXML generator: rational time, probed format values,
 *   notes, one event for a whole session, XML escaping, and (where xmllint and
 *   ffprobe exist) validation against Apple's DTD and a real probed file.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parseLook } from "../../../../common/utils/fcpLook";
import { sampleExport } from "../../../../common/utils/fcpLook.fixture";
import { builtInCaptionStyle } from "../../../../common/utils/fcpxmlCaptions";
import { GLOW_CAPTION_STYLE } from "../../../../common/utils/burnCaptionStyle";
import { parseCaptionStyle } from "../../../../common/utils/captionLook";
import { captionSampleExport } from "../../../../common/utils/captionLook.fixture";
import type { CaptionWord } from "../../../../common/utils/captionSplit";
import {
  AFTER_CUTTING_VALUES,
  DEFAULT_EDITOR_SETTINGS,
  DEFAULT_PROJECT_PATTERN,
  buildFcpxml,
  buildSessionFcpxml,
  importLayout,
  libraryLocation,
  libraryPath,
  normalizeTimeline,
  projectNameFor,
  resolveProjectNames,
  resolveTimeline,
  type FcpxmlProject,
  clipName,
  clipNotes,
  fcpxmlFilename,
  fileUrl,
  formatTime,
  normalizeEditorSettings,
  parseFfmpegInfo,
  parseFfprobe,
  parseRational,
  resolveEventName,
  secondsToFrames,
  snapFrameRate,
  sourceTimecode,
  xmlEscape,
  groupByVideo,
  dayLabel,
  type FcpLayout,
  type FcpClip,
  type MediaInfo,
} from "./fcpxml";

const NTSC: MediaInfo = {
  width: 1920,
  height: 1080,
  fps: { num: 30000, den: 1001 },
  durationSec: 10.01,
  hasAudio: true,
  audioRate: "48k",
  audioChannels: 2,
};

function clip(over: Partial<FcpClip> = {}): FcpClip {
  return {
    id: "M-abc-01",
    label: "the hook",
    path: "/Users/me/Clips/M-abc-01.mp4",
    segments: [{ start: 72, end: 90 }],
    sourceUrl: "https://www.youtube.com/watch?v=abc",
    media: NTSC,
    ...over,
  };
}

const DTD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "fcpxml-1.10.dtd");
const hasXmllint = spawnSync("xmllint", ["--version"]).status === 0;

/** Validate against Apple's full FCPXML 1.10 DTD; returns xmllint's complaint or "". */
function validate(xml: string): string {
  const dir = mkdtempSync(join(tmpdir(), "fcpxml-"));
  const file = join(dir, "t.fcpxml");
  writeFileSync(file, xml);
  const r = spawnSync("xmllint", ["--noout", "--dtdvalid", DTD, file], {
    encoding: "utf8",
  });
  return r.status === 0 ? "" : r.stderr;
}

// ---- rational time ---------------------------------------------------------

test("frame duration is rational, never decimal seconds", () => {
  assert.equal(formatTime(1, { num: 30000, den: 1001 }), "1001/30000s");
  assert.equal(formatTime(1, { num: 25, den: 1 }), "1/25s");
  assert.equal(formatTime(300, { num: 30000, den: 1001 }), "300300/30000s");
  assert.equal(formatTime(0, { num: 25, den: 1 }), "0s");
});

test("seconds become whole frames, rounded down", () => {
  const ntsc = { num: 30000, den: 1001 };
  assert.equal(secondsToFrames(10.01, ntsc), 300);
  assert.equal(secondsToFrames(10.0, ntsc), 299);
  assert.equal(secondsToFrames(1, { num: 25, den: 1 }), 25);
});

test("frame rates parse and snap to the exact NTSC rational", () => {
  assert.deepEqual(parseRational("30000/1001"), { num: 30000, den: 1001 });
  assert.deepEqual(parseRational("25/1"), { num: 25, den: 1 });
  assert.equal(parseRational("0/0"), null);
  assert.equal(parseRational("N/A"), null);
  assert.deepEqual(snapFrameRate({ num: 2997, den: 100 }), { num: 30000, den: 1001 });
  assert.deepEqual(snapFrameRate({ num: 2398, den: 100 }), { num: 24000, den: 1001 });
  assert.deepEqual(snapFrameRate({ num: 30, den: 1 }), { num: 30, den: 1 });
});

// ---- probing ---------------------------------------------------------------

test("ffprobe JSON gives size, exact rate, duration and audio", () => {
  const info = parseFfprobe({
    streams: [
      { codec_type: "video", width: 1280, height: 720, avg_frame_rate: "30000/1001", r_frame_rate: "30000/1001" },
      { codec_type: "audio", sample_rate: "44100", channels: 2 },
    ],
    format: { duration: "12.345000" },
  });
  assert.equal(info.width, 1280);
  assert.equal(info.height, 720);
  assert.deepEqual(info.fps, { num: 30000, den: 1001 });
  assert.equal(info.durationSec, 12.345);
  assert.equal(info.audioRate, "44.1k");
  assert.equal(info.audioChannels, 2);
});

test("ffprobe: a 0/0 average rate falls back to r_frame_rate", () => {
  const info = parseFfprobe({
    streams: [{ codec_type: "video", width: 640, height: 360, avg_frame_rate: "0/0", r_frame_rate: "25/1" }],
    format: { duration: "3" },
  });
  assert.deepEqual(info.fps, { num: 25, den: 1 });
  assert.equal(info.hasAudio, false);
});

test("ffprobe: a rotated phone clip swaps width and height", () => {
  const info = parseFfprobe({
    streams: [
      {
        codec_type: "video", width: 1920, height: 1080, avg_frame_rate: "30/1",
        side_data_list: [{ rotation: -90 }],
      },
    ],
    format: { duration: "3" },
  });
  assert.equal(info.width, 1080);
  assert.equal(info.height, 1920);
});

test("ffprobe: missing video, rate or duration is refused with a reason", () => {
  assert.throws(() => parseFfprobe({ streams: [{ codec_type: "audio" }], format: {} }), /no video stream/);
  assert.throws(
    () => parseFfprobe({ streams: [{ codec_type: "video", width: 10, height: 10 }], format: { duration: "1" } }),
    /frame rate/,
  );
  assert.throws(
    () => parseFfprobe({ streams: [{ codec_type: "video", width: 10, height: 10, avg_frame_rate: "30/1" }], format: {} }),
    /duration/,
  );
});

const FFMPEG_TEXT = `Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'a.mp4':
  Duration: 00:01:02.50, start: 0.000000, bitrate: 2000 kb/s
  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 1920x1080 [SAR 1:1 DAR 16:9], 1900 kb/s, 29.97 fps, 29.97 tbr, 30k tbn (default)
  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 128 kb/s (default)`;

test("ffmpeg -i fallback reads size, snaps 29.97 to 30000/1001, reads audio", () => {
  const info = parseFfmpegInfo(FFMPEG_TEXT);
  assert.equal(info.width, 1920);
  assert.equal(info.height, 1080);
  assert.deepEqual(info.fps, { num: 30000, den: 1001 });
  assert.equal(info.durationSec, 62.5);
  assert.equal(info.audioRate, "48k");
  assert.equal(info.audioChannels, 2);
});

test("ffmpeg -i fallback refuses a rate it cannot know exactly", () => {
  assert.throws(() => parseFfmpegInfo(FFMPEG_TEXT.replace("29.97 fps", "17.3 fps")), /cannot be read exactly/);
});

// ---- names and notes -------------------------------------------------------

test("clip name is the clip's own name (its label without the extension), else its id; never id plus label", () => {
  assert.equal(clipName({ id: "T1-A01", label: "the hook" }), "the hook");
  assert.equal(clipName({ id: "T1-A01", label: "the hook.mp4" }), "the hook");
  assert.equal(clipName({ id: "T1-A01" }), "T1-A01");
  assert.equal(clipName({ id: "T1-A01", label: "  " }), "T1-A01");
});

test("notes hold the canonical URL and every segment's source timecodes", () => {
  const one = clipNotes({ sourceUrl: "https://www.youtube.com/watch?v=abc", segments: [{ start: 72, end: 90 }] });
  assert.equal(
    one,
    "Source: https://www.youtube.com/watch?v=abc\nSource timecodes: 00:01:12 to 00:01:30",
  );
  const two = clipNotes({
    sourceUrl: "https://www.youtube.com/watch?v=abc",
    segments: [{ start: 72, end: 90 }, { start: 604, end: 620.5 }],
  });
  assert.match(two, /2 segments, joined in this order\): 00:01:12 to 00:01:30; 00:10:04 to 00:10:20\.500$/);
  assert.equal(sourceTimecode(3725), "01:02:05");
});

test("event name: campaign or source, with a fallback", () => {
  assert.equal(resolveEventName({ from: "campaign", campaignName: "Shorts", sourceTitle: "Talk" }), "Shorts");
  assert.equal(resolveEventName({ from: "source", campaignName: "Shorts", sourceTitle: "Talk" }), "Talk");
  assert.equal(resolveEventName({ from: "source", campaignName: "Shorts" }), "Shorts");
  assert.equal(resolveEventName({ from: "campaign" }), "Clips");
});

test("settings default to off and coerce junk", () => {
  assert.equal(normalizeEditorSettings(undefined).afterCutting, "nothing");
  assert.equal(normalizeEditorSettings({ afterCutting: "bogus" }).afterCutting, "nothing");
  // Premiere was removed (it cannot import FCPXML); a stored value falls back to nothing.
  assert.equal(normalizeEditorSettings({ afterCutting: "premiere" }).afterCutting, "nothing");
  assert.equal(normalizeEditorSettings({ afterCutting: "finalcut" }).afterCutting, "finalcut");
  assert.equal(normalizeEditorSettings({ eventName: "source" }).eventName, "source");
});

// ---- document --------------------------------------------------------------

test("single segment: version, format, rational durations, note", () => {
  const xml = buildFcpxml({ eventName: "Shorts", clips: [clip()] });
  assert.match(xml, /<fcpxml version="1\.10">/);
  assert.match(xml, /<format id="r1" frameDuration="1001\/30000s" width="1920" height="1080" colorSpace="1-1-1 \(Rec\. 709\)"\/>/);
  // 10.01s at 30000/1001 is 300 frames.
  assert.match(xml, /<asset id="a1" name="the hook" start="0s" duration="300300\/30000s" hasVideo="1" format="r1" hasAudio="1" audioSources="1" audioChannels="2" audioRate="48k">/);
  assert.match(xml, /<media-rep kind="original-media" src="file:\/\/\/Users\/me\/Clips\/M-abc-01\.mp4"\/>/);
  assert.match(xml, /<event name="Shorts">/);
  assert.match(xml, /<asset-clip ref="a1" name="the hook" start="0s" duration="300300\/30000s" format="r1" tcFormat="NDF">/);
  assert.match(xml, /<note>Source: https:\/\/www\.youtube\.com\/watch\?v=abc\nSource timecodes: 00:01:12 to 00:01:30<\/note>/);
  assert.ok(!xml.includes("\u2014"));
  assert.ok(!/duration="[\d.]+s"/.test(xml.replace(/\d+\/\d+s/g, "")), "no decimal-second durations");
});

test("multi-segment clip is ONE asset with the ranges in its note", () => {
  const xml = buildFcpxml({
    eventName: "Shorts",
    clips: [clip({ segments: [{ start: 72, end: 90 }, { start: 604, end: 620 }] })],
  });
  assert.equal((xml.match(/<asset /g) ?? []).length, 1);
  assert.equal((xml.match(/<asset-clip /g) ?? []).length, 1);
  assert.match(xml, /00:01:12 to 00:01:30; 00:10:04 to 00:10:20/);
});

test("several clips: one event, one asset each, formats shared or split", () => {
  const pal: MediaInfo = { ...NTSC, fps: { num: 25, den: 1 }, durationSec: 4 };
  const xml = buildFcpxml({
    eventName: "Session",
    clips: [
      clip({ id: "A-01", path: "/c/a.mp4" }),
      clip({ id: "A-02", path: "/c/b.mp4" }),
      clip({ id: "A-03", path: "/c/c.mp4", media: pal }),
    ],
  });
  assert.equal((xml.match(/<event /g) ?? []).length, 1);
  assert.equal((xml.match(/<asset-clip /g) ?? []).length, 3);
  assert.equal((xml.match(/<format /g) ?? []).length, 2);
  assert.match(xml, /<format id="r2" frameDuration="1\/25s"/);
  assert.match(xml, /<asset id="a3"[^>]*duration="100\/25s"[^>]*format="r2"/);
});

test("a clip with no audio omits the audio attributes", () => {
  const xml = buildFcpxml({ eventName: "E", clips: [clip({ media: { ...NTSC, hasAudio: false, audioRate: undefined, audioChannels: undefined } })] });
  assert.ok(!xml.includes("hasAudio"));
});

test("an empty clip list is refused", () => {
  assert.throws(() => buildFcpxml({ eventName: "E", clips: [] }), /no clips/);
});

// ---- escaping --------------------------------------------------------------

test("xmlEscape covers & < > and both quotes, drops control characters", () => {
  assert.equal(xmlEscape(`a&b<c>d"e'f`), "a&amp;b&lt;c&gt;d&quot;e&apos;f");
  assert.equal(xmlEscape("a\u0000b\u0008c"), "abc");
});

test("file URLs encode spaces, apostrophes, ampersands and non-Latin text", () => {
  assert.equal(fileUrl("/Users/me/My Clips/Bob's & Co.mp4"), "file:///Users/me/My%20Clips/Bob%27s%20%26%20Co.mp4");
  assert.equal(fileUrl("/Users/me/\u0645\u0631\u062D\u0628\u0627.mp4"), "file:///Users/me/%D9%85%D8%B1%D8%AD%D8%A8%D8%A7.mp4");
  assert.equal(fileUrl("C:\\Clips\\a b.mp4"), "file:///C:/Clips/a%20b.mp4");
  assert.throws(() => fileUrl("relative/a.mp4"), /relative/);
});

const AWKWARD = [
  { id: "M-a-01", label: "Bob's \"big\" idea & more <b>", path: "/Users/me/My Clips/Bob's & Co \"q\".mp4" },
  { id: "M-a-02", label: "\u0628\u0633\u0645 \u0627\u0644\u0644\u0647 \u65E5\u672C\u8A9E \u0420\u0443\u0441", path: "/Users/me/\u0645\u0631\u062D\u0628\u0627/\u65E5\u672C\u8A9E.mp4" },
];

test("awkward names produce well-formed XML that parses back to the originals", () => {
  const xml = buildFcpxml({
    eventName: `Q&A "live" <1>`,
    clips: AWKWARD.map((a) => clip({ ...a, segments: [{ start: 1, end: 2 }] })),
  });
  assert.ok(!xml.includes("Bob's & Co"), "raw ampersand must not appear");
  assert.match(xml, /<event name="Q&amp;A &quot;live&quot; &lt;1&gt;">/);
  assert.match(xml, /\u0628\u0633\u0645/);
  assert.match(xml, /src="file:\/\/\/Users\/me\/My%20Clips\/Bob%27s%20%26%20Co%20%22q%22\.mp4"/);
  if (hasXmllint) {
    assert.equal(validate(xml), "");
    // Re-read the attributes through a real XML parser: the names must round-trip.
    const py = "import sys,json,xml.etree.ElementTree as E;r=E.fromstring(sys.stdin.buffer.read());print(json.dumps([next(r.iter('event')).get('name')]+[a.get('name') for a in r.iter('asset-clip')]+[m.get('src') for m in r.iter('media-rep')],ensure_ascii=False))";
    const out = JSON.parse(execFileSync("python3", ["-I", "-c", py], { input: xml, encoding: "utf8" }));
    assert.equal(out[0], `Q&A "live" <1>`);
    assert.equal(out[1], `Bob's "big" idea & more <b>`);
    assert.equal(out[2], clipName(AWKWARD[1]));
    assert.equal(decodeURIComponent(out[4]), "file:///Users/me/\u0645\u0631\u062D\u0628\u0627/\u65E5\u672C\u8A9E.mp4");
  }
});

test("em dashes in labels are replaced, not emitted", () => {
  const xml = buildFcpxml({ eventName: "E\u2014F", clips: [clip({ label: "a\u2014b" })] });
  assert.ok(!xml.includes("\u2014"));
});

test("filename is safe and ends in .fcpxml", () => {
  assert.equal(fcpxmlFilename("Shorts"), "Shorts.fcpxml");
  assert.equal(fcpxmlFilename(`a/b:c*d?"e`), "a b c d e.fcpxml");
  assert.equal(fcpxmlFilename("  "), "Clips.fcpxml");
  assert.equal(fcpxmlFilename("..hidden"), "hidden.fcpxml");
  // D4-1: a long Event name gives way, never the clip's name, so two clips never share a file name.
  const long = "Q".repeat(120);
  const a = fcpxmlFilename(long, "Hot Take");
  const b = fcpxmlFilename(long, "Big Deal");
  assert.notEqual(a, b);
  assert.match(a, / Hot Take\.fcpxml$/);
  assert.ok(a.length <= 80 + ".fcpxml".length);
});

// ---- DTD -------------------------------------------------------------------

test("output validates against Apple's FCPXML 1.10 DTD (xmllint)", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({
    eventName: "Shorts",
    clips: [clip(), clip({ id: "B", path: "/x/b.mp4", segments: [{ start: 1, end: 2 }, { start: 5, end: 6 }] })],
  });
  assert.equal(validate(xml), "");
});

test("the DTD check can fail (mutation guard: a wrong version is rejected)", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({ eventName: "E", clips: [clip()] }).replace('version="1.10"', 'version="1.9"');
  assert.notEqual(validate(xml), "");
});

// ---- session batch ---------------------------------------------------------

test("session batch: ONE document for every clip, bad files reported not dropped", async () => {
  const result = await buildSessionFcpxml(
    [
      { id: "A-01", path: "/c/a.mp4", segments: [{ start: 0, end: 5 }] },
      { id: "A-02", path: "/c/missing.mp4", segments: [{ start: 0, end: 5 }] },
      { id: "A-03", label: "x", path: "/c/c.mp4", segments: [{ start: 0, end: 5 }] },
    ],
    "Shorts",
    async (p) => {
      if (p.includes("missing")) throw new Error("No such file");
      return { kind: "ffprobe", json: { streams: [{ codec_type: "video", width: 1080, height: 1920, avg_frame_rate: "30/1" }], format: { duration: "5" } } };
    },
  );
  assert.equal(result.included, 2);
  assert.deepEqual(result.skipped, [{ id: "A-02", reason: "No such file" }]);
  assert.equal(result.filename, "Shorts.fcpxml");
  assert.equal((result.xml.match(/<event /g) ?? []).length, 1);
  assert.equal((result.xml.match(/<asset-clip /g) ?? []).length, 2);
  assert.match(result.xml, /<format id="r1" frameDuration="1\/30s" width="1080" height="1920" colorSpace="1-1-1 \(Rec\. 709\)"\/>/);
});

test("session batch: nothing probeable is an error naming the reason", async () => {
  await assert.rejects(
    buildSessionFcpxml([{ id: "A", path: "/c/a.mp4", segments: [] }], "E", async () => {
      throw new Error("ffprobe not found");
    }),
    /ffprobe not found/,
  );
});

// ---- real file -------------------------------------------------------------

const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0 && spawnSync("ffprobe", ["-version"]).status === 0;

test("a real 29.97 fps file probes and validates end to end", { skip: !hasFfmpeg }, () => {
  const dir = mkdtempSync(join(tmpdir(), "fcpxml-real-"));
  const file = join(dir, "Bob's clip & more.mp4");
  const gen = spawnSync("ffmpeg", [
    "-v", "error", "-f", "lavfi", "-i", "testsrc=size=640x360:rate=30000/1001:duration=2",
    "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=2",
    "-shortest", "-pix_fmt", "yuv420p", "-y", file,
  ]);
  assert.equal(gen.status, 0, String(gen.stderr));
  const json = JSON.parse(
    execFileSync("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file], { encoding: "utf8" }),
  );
  const media = parseFfprobe(json);
  assert.equal(media.width, 640);
  assert.equal(media.height, 360);
  assert.deepEqual(media.fps, { num: 30000, den: 1001 });
  const xml = buildFcpxml({ eventName: "Real", clips: [clip({ path: file, media })] });
  assert.match(xml, /frameDuration="1001\/30000s" width="640" height="360"/);
  if (hasXmllint) assert.equal(validate(xml), "");
});

// ---- A6: two events, a project, library targeting, vertical timeline --------

const PROJECT: FcpxmlProject = {
  eventName: "Exports",
  namePattern: "{clipId} {label}",
  timeline: { kind: "vertical", width: 1080, height: 1920, fps: "30" },
};

/** Parse with python so assertions read the real tree, not regexes. */
function tree(xml: string): { library: string | null; hasLibraryEl: boolean; order: string[]; events: { name: string; clips: string[]; projects: { name: string; fmt: string; refs: string[] }[] }[]; formats: Record<string, string>; assets: string[] } {
  const py = `
import sys,json,xml.etree.ElementTree as E
r=E.fromstring(sys.stdin.buffer.read())
opt=[o.get('value') for o in r.iterfind('import-options/option') if o.get('key')=='library location']
fm={f.get('id'):f.get('width')+'x'+f.get('height')+'@'+f.get('frameDuration') for f in r.iter('format')}
ev=[]
for e in r.findall('event'):
  ev.append({'name':e.get('name'),'clips':[c.get('ref') for c in e.findall('asset-clip')],
   'projects':[{'name':p.get('name'),'fmt':p.find('sequence').get('format'),'refs':[c.get('ref') for c in p.iter('asset-clip')]} for p in e.findall('project')]})
print(json.dumps({'library':(opt[0] if opt else None),'hasLibraryEl':r.find('library') is not None,'order':[c.tag for c in r],'events':ev,'formats':fm,'assets':[a.get('id') for a in r.iter('asset')]},ensure_ascii=False))`;
  return JSON.parse(execFileSync("python3", ["-I", "-c", py], { input: xml, encoding: "utf8" }));
}

test("clip in ONE event, no project, when no project is asked for", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [clip()] });
  assert.equal(validate(xml), "");
  const t = tree(xml);
  assert.equal(t.events.length, 1);
  assert.deepEqual(t.events[0].clips, ["a1"]);
  assert.equal(t.events[0].projects.length, 0);
  assert.ok(!xml.includes("<project"));
  assert.ok(!xml.includes("<sequence"));
});

test("clip in TWO events: raw asset-clip plus a project that references the SAME asset", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [clip()], project: PROJECT });
  assert.equal(validate(xml), "");
  const t = tree(xml);
  assert.deepEqual(t.events.map((e) => e.name), ["Raw", "Exports"]);
  assert.deepEqual(t.events[0].clips, ["a1"]);
  assert.deepEqual(t.events[1].projects, [{ name: "M-abc-01 the hook", fmt: "r2", refs: ["a1"] }]);
  assert.deepEqual(t.assets, ["a1"], "the asset is referenced, never duplicated");
  assert.equal((xml.match(/<asset /g) ?? []).length, 1);
});

test("several clips in one batch: each gets its own project and asset", { skip: !hasXmllint }, () => {
  const clips = [
    clip({ id: "A-01", label: "one", path: "/c/a.mp4" }),
    clip({ id: "A-02", label: "two", path: "/c/b.mp4", projectName: "From my notes" }),
    clip({ id: "A-03", label: "", path: "/c/c.mp4" }),
  ];
  const xml = buildFcpxml({ eventName: "Raw", clips, project: PROJECT });
  assert.equal(validate(xml), "");
  const t = tree(xml);
  assert.deepEqual(t.events[1].projects.map((p) => p.name), ["A-01 one", "From my notes", "A-03"]);
  assert.deepEqual(t.events[1].projects.map((p) => p.refs[0]), ["a1", "a2", "a3"]);
  assert.deepEqual(t.assets, ["a1", "a2", "a3"]);
});

test("a vertical timeline over a horizontal source does NOT inherit the source", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [clip()], project: PROJECT });
  const t = tree(xml);
  assert.equal(t.formats.r1, "1920x1080@1001/30000s", "source format stays on the asset");
  assert.equal(t.formats.r2, "1080x1920@1/30s", "timeline is vertical at the chosen rate");
  assert.equal(t.events[1].projects[0].fmt, "r2");
  assert.match(xml, /<asset [^>]*format="r1"/);
});

test("timeline choices: vertical, match source, custom, each with an explicit rate", () => {
  assert.deepEqual(resolveTimeline({ kind: "vertical", width: 1, height: 1, fps: "29.97" }, NTSC), { width: 1080, height: 1920, fps: { num: 30000, den: 1001 } });
  assert.deepEqual(resolveTimeline({ kind: "source", width: 1, height: 1, fps: "source" }, NTSC), { width: 1920, height: 1080, fps: { num: 30000, den: 1001 } });
  assert.deepEqual(resolveTimeline({ kind: "source", width: 1, height: 1, fps: "25" }, NTSC), { width: 1920, height: 1080, fps: { num: 25, den: 1 } });
  assert.deepEqual(resolveTimeline({ kind: "custom", width: 1080, height: 1080, fps: "24" }, NTSC), { width: 1080, height: 1080, fps: { num: 24, den: 1 } });
  // bad stored values fall back to vertical 1080x1920 that follows the video's own rate
  assert.deepEqual(normalizeTimeline({ kind: "nope", fps: "banana", width: -4 }), { kind: "vertical", width: 1080, height: 1920, fps: "source" });
  assert.equal(normalizeTimeline({ kind: "vertical", fps: "source" }).fps, "source", "vertical may follow the video");
  assert.equal(normalizeTimeline({ kind: "vertical", fps: "25" }).fps, "source", "D4-2: a stored rate never overrides follow-the-video");
  assert.equal(normalizeTimeline({ kind: "vertical", fps: "29.97" }).fps, "source");
  assert.equal(normalizeTimeline({ kind: "custom", fps: "25" }).fps, "25", "a custom size keeps its rate");
  assert.equal(DEFAULT_EDITOR_SETTINGS.timelineFormat.kind, "vertical");
  assert.equal(DEFAULT_EDITOR_SETTINGS.createProject, false);
});

test("a custom rate different from the source gives whole timeline frames", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [clip()],
    project: { ...PROJECT, timeline: { kind: "custom", width: 1080, height: 1350, fps: "25" } },
  });
  assert.equal(validate(xml), "");
  assert.match(xml, /<sequence format="r2" duration="250\/25s"/); // 10.01 s source -> 250 frames
  assert.equal(tree(xml).formats.r2, "1080x1350@1/25s");
});

test("library goes in import-options (not <library location>), events are bare", { skip: !hasXmllint }, () => {
  const withLib = buildFcpxml({ eventName: "Raw", clips: [clip()], project: PROJECT, library: "/Users/me/Movies/Client A's Library.fcpbundle" });
  assert.equal(validate(withLib), "");
  const tw = tree(withLib);
  assert.equal(tw.library, "file:///Users/me/Movies/Client%20A%27s%20Library.fcpbundle");
  assert.ok(tw.library?.startsWith("file:///"));
  assert.match(withLib, /<option key="library location" value="file:\/\/\//);
  assert.deepEqual(tw.order, ["import-options", "resources", "event", "event"]);
  assert.equal(tw.hasLibraryEl, false);
  assert.ok(!withLib.includes("<library"), "the export-only <library location> must be gone");
  assert.ok(!withLib.includes("location=\""), "no location attribute anywhere");
  const without = buildFcpxml({ eventName: "Raw", clips: [clip()], project: PROJECT });
  assert.equal(validate(without), "");
  assert.equal(tree(without).library, null);
  assert.ok(!without.includes("import-options"));
  assert.deepEqual(tree(without).order, ["resources", "event", "event"]);
  const blank = buildFcpxml({ eventName: "Raw", clips: [clip()], library: "   " });
  assert.ok(!blank.includes("import-options"));
});

test("library accepts a file URL as is, and refuses a relative path", () => {
  assert.equal(libraryLocation("file:///Users/me/L.fcpbundle/"), "file:///Users/me/L.fcpbundle");
  assert.equal(libraryLocation("file:///Users/me/L.fcpbundle"), "file:///Users/me/L.fcpbundle");
  assert.equal(libraryPath("file:///Users/me/My%20L.fcpbundle/"), "/Users/me/My L.fcpbundle");
  assert.equal(libraryPath("/Users/me/L.fcpbundle"), "/Users/me/L.fcpbundle");
  assert.throws(() => libraryLocation("Movies/L.fcpbundle"), /relative/);
});

test("escaping: apostrophes, ampersands and non-Latin names in events, projects and library", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({
    eventName: `Bob's "raw" & co`,
    library: "/Users/me/\u65E5\u672C\u8A9E & Co/L's.fcpbundle",
    project: { ...PROJECT, eventName: "\u0645\u0631\u062D\u0628\u0627 <exports>" },
    clips: [clip({ label: "Tom & Jerry's \u0420\u0443\u0441" })],
  });
  assert.equal(validate(xml), "");
  const t = tree(xml);
  assert.equal(t.events[0].name, `Bob's "raw" & co`);
  assert.equal(t.events[1].name, "\u0645\u0631\u062D\u0628\u0627 <exports>");
  assert.equal(t.events[1].projects[0].name, "M-abc-01 Tom & Jerry's \u0420\u0443\u0441");
  assert.equal(decodeURIComponent(t.library ?? ""), "file:///Users/me/\u65E5\u672C\u8A9E & Co/L's.fcpbundle");
  assert.ok(!xml.includes("Tom & Jerry"), "raw ampersand must not appear");
});

test("project name: pattern tokens, dangling separators, per-clip override, duplicates", () => {
  const c = { id: "M-01", label: "hook" };
  assert.equal(projectNameFor(c, "{clipId} {label}"), "M-01 hook");
  assert.equal(projectNameFor({ id: "M-01" }, "{clipId} - {label}"), "M-01");
  assert.equal(projectNameFor(c, "{campaign}: {clipId}", { campaignName: "Shorts" }), "Shorts: M-01");
  assert.equal(projectNameFor({ id: "M-01", projectName: "  My   notes\u2014name " }, "{clipId}"), "My notes - name");
  assert.equal(projectNameFor({ id: "M-01" }, "{label}"), "M-01", "an empty name falls back to the id");
  assert.deepEqual(
    resolveProjectNames([{ id: "A", projectName: "Same" }, { id: "B", projectName: "Same" }, { id: "C", projectName: "Same" }], { namePattern: "{clipId}" }),
    ["Same", "Same 2", "Same 3"],
  );
});

test("same name for both events merges them into one event", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({ eventName: "Shared", clips: [clip()], project: { ...PROJECT, eventName: " Shared " } });
  assert.equal(validate(xml), "");
  const t = tree(xml);
  assert.equal(t.events.length, 1);
  assert.equal(t.events[0].clips.length, 1);
  assert.equal(t.events[0].projects.length, 1);
});

test("session batch with a project: names reported, library and timeline carried", async () => {
  const result = await buildSessionFcpxml(
    [
      { id: "A-01", label: "x", path: "/c/a.mp4", segments: [{ start: 0, end: 5 }] },
      { id: "A-02", path: "/c/b.mp4", segments: [{ start: 0, end: 5 }], projectName: "Typed" },
    ],
    "Raw",
    async () => ({ kind: "ffprobe", json: { streams: [{ codec_type: "video", width: 1920, height: 1080, avg_frame_rate: "30000/1001" }], format: { duration: "5" } } }),
    { library: "/L/Client.fcpbundle", project: PROJECT, libraryExists: async (p) => p === "/L/Client.fcpbundle" },
  );
  assert.deepEqual(result.projectNames, ["A-01 x", "Typed"]);
  assert.match(result.xml, /<option key="library location" value="file:\/\/\/L\/Client\.fcpbundle"\/>/);
  assert.ok(!result.xml.includes("<library"));
  assert.equal((result.xml.match(/<project /g) ?? []).length, 2);
  assert.equal(validateIfPossible(result.xml), "");
});

function validateIfPossible(xml: string): string {
  return hasXmllint ? validate(xml) : "";
}

test("DTD check rejects a project outside an event (mutation guard for the structure)", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [clip()], project: PROJECT }).replace('<project name="M-abc-01 the hook">', '<project name="x"><bogus/>');
  assert.notEqual(validate(xml), "");
});

test("a file:// library URL containing & is escaped in the attribute", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [clip()], library: "file:///Users/me/A&B.fcpbundle" });
  assert.equal(validate(xml), "");
  assert.equal(tree(xml).library, "file:///Users/me/A&B.fcpbundle");
});

test("settings from an older version gain safe defaults for the new fields", () => {
  const s = normalizeEditorSettings({ afterCutting: "finalcut", eventName: "source" });
  assert.equal(s.fcpLibrary, "");
  assert.equal(s.createProject, false);
  assert.equal(s.projectEvent, "");
  assert.equal(s.projectNamePattern, "{clipId} {label}");
  assert.equal(s.timelineFormat.kind, "vertical");
  const t = normalizeEditorSettings({ fcpLibrary: "  /L/a.fcpbundle ", createProject: true, projectEvent: "X", timelineFormat: { kind: "custom", width: 1080, height: 1350, fps: "25" } });
  assert.equal(t.fcpLibrary, "/L/a.fcpbundle");
  assert.deepEqual(t.timelineFormat, { kind: "custom", width: 1080, height: 1350, fps: "25" });
});

const FFPROBE_5S = async () => ({ kind: "ffprobe" as const, json: { streams: [{ codec_type: "video", width: 1920, height: 1080, avg_frame_rate: "30" }], format: { duration: "5" } } });
const ONE = [{ id: "A-01", path: "/c/a.mp4", segments: [{ start: 0, end: 5 }] }];

test("a library path that does not exist is refused, never sent", async () => {
  await assert.rejects(
    buildSessionFcpxml(ONE, "Raw", FFPROBE_5S, { library: "/L/Typo.fcpbundle", libraryExists: async () => false }),
    /no library at \/L\/Typo\.fcpbundle.*nothing was sent/s,
  );
});

test("a library that cannot be checked is refused too (fail closed)", async () => {
  await assert.rejects(buildSessionFcpxml(ONE, "Raw", FFPROBE_5S, { library: "/L/X.fcpbundle" }), /could not be checked/);
  // No library named: no check needed.
  const ok = await buildSessionFcpxml(ONE, "Raw", FFPROBE_5S);
  assert.ok(!ok.xml.includes("import-options"));
});

test("the checker receives the decoded local path, for a path or a file URL", async () => {
  const seen: string[] = [];
  const exists = async (p: string) => (seen.push(p), true);
  await buildSessionFcpxml(ONE, "Raw", FFPROBE_5S, { library: "file:///L/My%20Lib.fcpbundle/", libraryExists: exists });
  assert.deepEqual(seen, ["/L/My Lib.fcpbundle"]);
});

test("Premiere is not an After cutting choice", () => {
  assert.deepEqual([...AFTER_CUTTING_VALUES], ["nothing", "reveal", "finalcut"]);
});

test("the default project name pattern includes the clip id, so names do not collide by construction", () => {
  assert.ok(DEFAULT_PROJECT_PATTERN.includes("{clipId}"));
  assert.ok(DEFAULT_EDITOR_SETTINGS.projectNamePattern.includes("{clipId}"));
  // A blank pattern falls back to it.
  assert.equal(projectNameFor({ id: "M-07", label: "x" }, "  "), "M-07 x");
  const names = resolveProjectNames([{ id: "A", label: "same" }, { id: "B", label: "same" }], { namePattern: DEFAULT_PROJECT_PATTERN });
  assert.notEqual(names[0], names[1]);
});

// ---- D-9: one unusable clip must not take the batch down --------------------

test("session batch: a clip shorter than a timeline frame is left out with a reason, the rest are exported", { skip: !hasXmllint }, async () => {
  const probe = async (p: string) =>
    p.includes("tiny")
      ? { kind: "ffprobe" as const, json: { streams: [{ codec_type: "video", width: 1080, height: 1920, avg_frame_rate: "1000/1" }], format: { duration: "0.001" } } }
      : { kind: "ffprobe" as const, json: { streams: [{ codec_type: "video", width: 1080, height: 1920, avg_frame_rate: "30/1" }], format: { duration: "5" } } };
  const clips = [
    { id: "G-01", path: "/c/g1.mp4", segments: [{ start: 0, end: 5 }] },
    { id: "T-SUBFRAME", path: "/c/tiny.mp4", segments: [{ start: 0, end: 1 }] },
    { id: "G-02", path: "/c/g2.mp4", segments: [{ start: 0, end: 5 }] },
  ];
  for (const project of [PROJECT, undefined]) {
    const r = await buildSessionFcpxml(clips, "Raw", probe, { project });
    const sub = project ? 1 : 0; // without a project the same clip is a valid one-frame asset
    assert.equal(r.included, 2 + (1 - sub));
    assert.equal(r.skipped.length, sub);
    if (project) {
      assert.equal(r.skipped[0].id, "T-SUBFRAME");
      assert.match(r.skipped[0].reason, /shorter than one timeline frame/);
      assert.equal(r.projectNames.length, 2);
    }
    assert.equal(validate(r.xml), "");
  }
});

// ---- the user's own look ----------------------------------------------------
//
// The bundled DTD is 1.10 only, and its version attribute is fixed. So for exports written at
// 1.11 to 1.13 the check below validates the same document with only that attribute set back to
// 1.10: it proves the structure around the look is valid, not that Final Cut at 1.13 accepts it.
// Not verified in Final Cut (macOS only): see the PR for what to try on a Mac.

for (const version of ["1.10", "1.11", "1.12", "1.13"]) {
  test(`a project with the user's look (export version ${version}) keeps the look and validates against the DTD`, { skip: !hasXmllint }, () => {
    const look = parseLook(sampleExport({ version }));
    const xml = buildFcpxml({ eventName: "Raw", clips: [clip(), clip({ id: "B", path: "/x/b.mp4" })], project: { ...PROJECT, look } });
    assert.match(xml, new RegExp(`<fcpxml version="${version.replace(".", "\\.")}">`));
    assert.equal((xml.match(/<adjust-transform scale="1\.2 1\.2"\/>/g) ?? []).length, 2, "the look is on every project clip");
    assert.match(xml, /<effect id="fx1" name="Color Board"/);
    assert.equal(validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">')), "");
  });
}

test("the look's DTD check can fail (mutation guard: an element the DTD does not know is rejected)", { skip: !hasXmllint }, () => {
  const parsed = parseLook(sampleExport());
  const look = { ...parsed, clip: `${parsed.clip}\n<not-a-final-cut-element/>` };
  const xml = buildFcpxml({ eventName: "Raw", clips: [clip()], project: { ...PROJECT, look } });
  assert.notEqual(validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">')), "");
});

// D-6: a look export whose clip carries a connected clip or a title still gives valid projects.
const TITLE_EFFECT = '    <effect id="r6" name="Basic Title" uid=".../Basic Title.moti"/>';
const REAL_LOOK_CHILDREN = `
              <adjust-transform scale="3.5 3.5"/>
              <audio-channel-source srcCh="1, 2" role="dialogue.dialogue-1"/>
              <filter-video ref="r3" name="Color Board"><param name="Exposure" key="1" value="0.1"/></filter-video>
              <filter-video ref="r3" name="Color Board"><param name="Exposure" key="1" value="0.2"/></filter-video>`;

const BUSY_EXPORTS: Record<string, { clipChildren: string; effects?: string }> = {
  "a connected clip": {
    clipChildren: `<adjust-transform scale="1.2 1.2"/>
      <asset-clip ref="r2" lane="1" offset="0s" name="Broll" duration="2s"><adjust-volume amount="-96dB"/></asset-clip>
      <adjust-volume amount="-3dB"/>`,
  },
  "a title": {
    clipChildren: `<adjust-transform scale="1.2 1.2"/>
      <title ref="r6" lane="1" offset="0s" name="Basic Title" duration="5s"><text><text-style ref="ts1">Title</text-style></text><text-style-def id="ts1"><text-style font="Helvetica" fontSize="63"/></text-style-def></title>`,
    effects: `${TITLE_EFFECT}\n    <effect id="r3" name="Color Board" uid=".../Color Board"/>`,
  },
  "nested clips two deep": {
    clipChildren: `<asset-clip ref="r2" lane="1" offset="0s" name="Outer" duration="2s"><asset-clip ref="r2" lane="2" offset="0s" name="Inner" duration="1s"><adjust-volume amount="-96dB"/></asset-clip></asset-clip>
      <adjust-transform scale="1.2 1.2"/>
      <filter-video ref="r3" name="Color Board"><param name="Exposure" key="1" value="0.1"/></filter-video>`,
  },
};

for (const [what, o] of Object.entries(BUSY_EXPORTS)) {
  for (const version of ["1.10", "1.11", "1.12", "1.13"]) {
    test(`a look export with ${what} (version ${version}) gives projects that validate against the DTD`, { skip: !hasXmllint }, () => {
      const look = parseLook(sampleExport({ version, ...o }));
      assert.doesNotMatch(look.clip, /<asset-clip|<title|lane=/, "nothing connected is carried");
      const xml = buildFcpxml({ eventName: "Raw", clips: [clip()], project: { ...PROJECT, look } });
      assert.equal(validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">')), "");
    });
  }
}

// ---- the user's own caption style -------------------------------------------

const CAPTION_STYLE = (() => {
  const parsed = parseCaptionStyle(captionSampleExport());
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.style;
})();

/** "a b c" at 0.3s per word, back to back, from `startAt`. */
function words(text: string, startAt = 0): CaptionWord[] {
  let t = startAt;
  return text.split(" ").map((w) => {
    const start = t;
    t += 0.3;
    return { start, end: t, text: w };
  });
}

test("a project with a caption style gets a connected title per split caption, in the style's effect, lane and role", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: words("hello there friend how are you") }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE },
  });
  assert.match(xml, /<effect id="cfx1" name="Glow Caption"/);
  const titles = [...xml.matchAll(/<title\b[^>]*\/?>(?:[\s\S]*?<\/title>)?/g)].map((m) => m[0]);
  assert.ok(titles.length >= 2, "the example line splits into more than one caption");
  for (const t of titles) {
    assert.match(t, /ref="cfx1"/);
    assert.match(t, /lane="1"/);
    assert.match(t, /role="subtitles\.en-ZA"/);
    assert.match(t, /<param name="Position"/, "the style's own params are kept");
    assert.match(t, /<text-style ref="[^"]+">[^<]+<\/text-style>/, "the caption's own words, not the sample's");
    assert.doesNotMatch(t, /\sid="ts127"/, "the saved style's own text-style-def id is never reused across titles");
  }
  assert.doesNotMatch(xml, /What are things/, "the sample title's own words are never carried");
});

test("captions are ordered param*, text*, text-style-def* (the DTD's required order) and validate", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: words("a short caption line here") }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE },
  });
  const title = /<title\b[\s\S]*?<\/title>/.exec(xml)?.[0] ?? "";
  const order = [...title.matchAll(/<(param|text-style-def|text-style|text)\b/g)].map((m) => m[1]).filter((t) => t !== "text-style");
  const lastParam = order.lastIndexOf("param");
  const firstText = order.indexOf("text");
  const firstDef = order.indexOf("text-style-def");
  assert.ok(lastParam < firstText && firstText < firstDef, `wrong order: ${order.join(",")}`);
  assert.equal(validate(xml), "");
});

test("every caption's text-style-def gets its own id, even across captions and across clips (no duplicate DTD ids)", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [
      { ...clip(), captionWords: words("a short caption line here") },
      { ...clip({ id: "B", path: "/x/b.mp4" }), captionWords: words("another different caption line") },
    ],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE },
  });
  const ids = [...xml.matchAll(/<text-style-def\b[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 2, "more than one caption title was emitted");
  assert.equal(new Set(ids).size, ids.length, `duplicate text-style-def ids: ${ids.join(",")}`);
  assert.equal(validate(xml), "");
});

test("a clip with no captionWords gets no titles, even with a caption style set", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [clip()], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  assert.doesNotMatch(xml, /<title\b/);
  assert.doesNotMatch(xml, /effect id="cfx1"/);
});

test("no caption style on the project leaves captionWords unused", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), captionWords: words("hi there") }], project: PROJECT });
  assert.doesNotMatch(xml, /<title\b/);
});

test("the characters and words limits are passed through to the real splitter", () => {
  const long = words("a b c d e f g h");
  const tight = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: long }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, captionMaxWords: 1 },
  });
  const loose = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip({ id: "B", path: "/x/b.mp4" }), captionWords: long }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, captionMaxWords: 6 },
  });
  const count = (xml: string) => (xml.match(/<title\b/g) ?? []).length;
  assert.ok(count(tight) > count(loose), `expected more, shorter captions at maxWords 1 (${count(tight)} vs ${count(loose)})`);
});

test("each caption title's offset and duration follow the clip's own words, not the source segments", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: words("hello there", 2) }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, captionMaxWords: 6 },
  });
  const title = /<title\b[^>]*offset="([^"]+)"[^>]*duration="([^"]+)"/.exec(xml);
  assert.ok(title, xml);
  // PROJECT's timeline is an explicit 30fps, not the clip's own NTSC media rate: captions follow
  // the TIMELINE's frame rate, same as the asset-clip they are connected to.
  const tlFps = { num: 30, den: 1 };
  assert.equal(title?.[1], formatTime(secondsToFrames(2, tlFps), tlFps));
  // The caption's own end (2.6s) plus the splitter's 0.2s trailing gap for the last caption in the list.
  assert.equal(title?.[2], formatTime(secondsToFrames(0.8, tlFps), tlFps));
});

// ---- auto-edit phase 1: pause cuts (item 4) --------------------------------------------------

const w = (start: number, end: number, text: string): CaptionWord => ({ start, end, text });
// A 0.5s pause (>= Natural's 0.35s) falls exactly where the sentence already breaks ("friend."),
// so caption 1 ("Hello friend.") and caption 2 ("There you are.") land one per kept segment.
const PAUSE_WORDS: CaptionWord[] = [
  w(0, 0.3, "Hello"),
  w(0.3, 0.6, "friend."),
  w(1.1, 1.4, "There"),
  w(1.4, 1.7, "you"),
  w(1.7, 2.0, "are."),
];

// Four 2.1 s sentences ("a b c d e f g." style) 0.4 s apart: Natural cuts the gaps, the output reaches the
// 4 s hold at the third piece, which is therefore the first one that is punched in (the fourth stays in) (see autoZooms.ts).
const ZOOM_WORDS: CaptionWord[] = [0, 1, 2, 3].flatMap((s) =>
  Array.from({ length: 7 }, (_, i) => w(s * 2.5 + i * 0.3, s * 2.5 + i * 0.3 + 0.3, i === 6 ? "end." : `w${i}`)),
);

test("pauseSetting off (the default) is the single whole-clip asset-clip, unchanged", () => {
  const withOff = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "off" },
  });
  const noSetting = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE },
  });
  assert.equal(withOff, noSetting, "off and unset give byte-for-byte the same document");
  assert.equal((withOff.match(/<asset-clip\b/g) ?? []).length, 2, "one in the event, one in the project");
});

test("Natural cuts the pause into two back-to-back asset-clips of the same asset", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  // One asset-clip in the event (the whole file), two in the project's own spine (the cut).
  assert.equal((xml.match(/<asset-clip\b/g) ?? []).length, 3);
  const tlFps = { num: 30, den: 1 };
  const pieces = [...xml.matchAll(/<asset-clip ref="a1" offset="([^"]+)"[^>]*start="([^"]+)"[^>]*duration="([^"]+)"/g)];
  assert.equal(pieces.length, 2, "two pieces in the project's own spine");
  assert.equal(pieces[0][1], "0s", "the first piece starts the timeline at 0");
  assert.equal(pieces[0][2], "0s", "the first piece's in-point is the asset's own start");
  assert.equal(pieces[0][3], formatTime(secondsToFrames(0.7, tlFps), tlFps), "kept up to 0.1s after \"friend.\"");
  assert.equal(pieces[1][1], pieces[0][3], "the second piece's offset picks up right where the first ends");
  assert.equal(pieces[1][2], formatTime(secondsToFrames(1.0, tlFps), tlFps), "in-point resumes 0.1s before \"There\"");
});

test("negative control: Tight's own threshold (0.2s) does not reach this 0.5s gap any differently, but a gap just under Natural's is left alone", () => {
  const words: CaptionWord[] = [w(0, 0.3, "Hello"), w(0.6, 0.9, "there")]; // 0.3s gap: under Natural (0.35s)
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: words }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  assert.equal((xml.match(/<asset-clip ref="a1"/g) ?? []).length, 2, "no cut: one in the event, one in the project's spine");
});

test("each caption lands on the piece that holds its words, in that piece's own local time (an asset-clip's local time is the source's, from its start)", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  const titles = [...xml.matchAll(/<title\b[^>]*offset="([^"]+)"[\s\S]*?<\/title>/g)];
  assert.equal(titles.length, 2);
  const tlFps = { num: 30, den: 1 };
  assert.equal(titles[0][1], "0s");
  // "There" starts at 1.1s in the file. Its piece is an asset-clip with start="1s", whose own
  // timeline runs 1s..end, so the title sits at 1.1s (0.1s into the piece). At 0.1s it would sit
  // before the piece's first frame and never show.
  assert.equal(titles[1][1], formatTime(secondsToFrames(1.1, tlFps), tlFps));
  assert.match(xml, /Hello friend(?!\.)/);
  assert.match(xml, /There you are(?!\.)/);
});

test("decisions-current (3 Dec): a clip with a dub never gets cut at all, kept whole with a note saying why", () => {
  const dub: FcpClip = { ...clip({ id: "B", path: "/x/b.mp4", parentId: "M-abc-01" }), captionWords: undefined };
  const cutXml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }, dub],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  assert.match(cutXml, /lane="-2"/, "the dub line is kept");
  assert.equal((cutXml.match(/<asset-clip ref="a1"/g) ?? []).length, 2, "no cut: one in the event, one in the project");
  assert.match(cutXml, /Pause cuts skipped: this clip has a dubbed language track/);

  const offXml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }, dub],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "off" },
  });
  assert.match(offXml, /lane="-2"/, "off: the dub line is kept exactly as before");
  assert.doesNotMatch(offXml, /Pause cuts skipped/, "off: nothing was skipped, so no note");
});

test("negative control: without a dub, the same words and setting do cut", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  assert.equal((xml.match(/<asset-clip ref="a1"/g) ?? []).length, 3, "cut: one in the event, two in the project");
  assert.doesNotMatch(xml, /Pause cuts skipped/);
});

test("the look clip is copied onto every piece, same as it already is onto the one piece", () => {
  const look = parseLook(sampleExport());
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", look, minPieceSeconds: 0 },
  });
  // Piece 0 (no zoom) carries the look inline; piece 1 (zoom + look, see the compound-clip
  // test below) carries it inside the compound's own media instead — either way, the look's
  // own static transform appears once per piece.
  assert.equal((xml.match(/<adjust-transform scale="1\.2 1\.2"\/>/g) ?? []).length, 2, "each piece carries the look");
});

test("negative control: without pauseSetting (off by default), the look clip appears only once, on the one piece", () => {
  const look = parseLook(sampleExport());
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, look },
  });
  assert.equal((xml.match(/<adjust-transform\b/g) ?? []).length, 1, "the look clip is inserted only once, on the one piece");
});

test("the cut project validates against the FCPXML 1.10 DTD", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  assert.equal(validate(xml), "");
});

// ---- auto-edit phase 1: punch-in zoom as a keyframed scale (item 4b) -------------------------

test("the punch-in is a calm held scale: pieces before the hold are wide, the third piece carries one keyframe at its own start and nothing animates inside it", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: ZOOM_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  const pieces = [...xml.matchAll(/<asset-clip ref="a1"[\s\S]*?<\/asset-clip>|<asset-clip ref="a1"[^>]*\/>/g)].slice(0, -1);
  assert.equal(pieces.length, 4);
  for (const wide of pieces.slice(0, 2)) assert.doesNotMatch(wide[0], /<adjust-transform\b/, "no zoom before the hold has passed");
  const [transform] = pieces[2][0].match(/<adjust-transform\b[\s\S]*?<\/adjust-transform>/) ?? [];
  assert.ok(transform, "the third piece carries the zoom");
  const keyframes = [...transform!.matchAll(/<keyframe time="([^"]+)" value="([^"]+)"/g)].map((m) => [m[1], m[2]]);
  const fps = { num: 30, den: 1 };
  assert.deepEqual(keyframes, [[formatTime(secondsToFrames(4.9, fps), fps), "1.25 1.25"]], "one held keyframe, at the piece's start (0.1 s before its first word)");
});

test("zooms: false still cuts the pauses but leaves out the punch-in zoom (the campaign's Zooms switch)", () => {
  const base = { eventName: "Raw", clips: [{ ...clip(), captionWords: ZOOM_WORDS }] };
  const on = buildFcpxml({ ...base, project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 } });
  const off = buildFcpxml({ ...base, project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", zooms: false } });
  assert.match(on, /<param name="scale">/);
  assert.doesNotMatch(off, /<param name="scale">/);
  assert.equal([...off.matchAll(/<asset-clip ref="a1"/g)].length, [...on.matchAll(/<asset-clip ref="a1"/g)].length, "same cuts either way");
});

test("a look (with its filters) plus captions validates against the DTD: connected titles come before the look's filter-video, in a clip with and without cuts", { skip: !hasXmllint }, () => {
  const look = parseLook(sampleExport({ version: "1.10" }));
  assert.match(look.clip, /<filter-video\b/, "the sample look carries a filter, which must come after any connected title");
  for (const project of [
    { ...PROJECT, captionStyle: CAPTION_STYLE, look },
    { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural" as const, zooms: false, look },
    { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural" as const, look },
  ]) {
    const xml = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), captionWords: PAUSE_WORDS }], project });
    assert.match(xml, /<title ref="cfx1"/);
    assert.equal(validate(xml), "");
  }
});

test("every combination of look, captions, pause cuts, zooms, vertical crop, a dub and a note validates against Apple's DTD", { skip: !hasXmllint }, () => {
  const looks = [
    undefined,
    parseLook(sampleExport({ version: "1.10" })),
    parseLook(sampleExport({ version: "1.10", clipChildren: BUSY_EXPORTS["nested clips two deep"].clipChildren })),
    // The shape of Liam's real look (Zuhd Ship, 5 Dec): scale, then an audio-channel-source, then
    // two filters. The audio-channel-source sat before the captions and Final Cut refused the file.
    parseLook(sampleExport({ version: "1.10", clipChildren: REAL_LOOK_CHILDREN })),
  ];
  const crop = [{ t: 0.2, x: 0.5, y: 0.5 }, { t: 1.2, x: 0.7, y: 0.5 }];
  let n = 0;
  for (const look of looks) for (const captions of [undefined, CAPTION_STYLE, builtInCaptionStyle({ kind: "glow", burnStyle: GLOW_CAPTION_STYLE })]) for (const pauseSetting of [undefined, "natural", "tight"] as const) for (const zooms of [true, false]) for (const vertical of [false, true]) for (const dub of [false, true]) {
    const main = { ...clip(), captionWords: PAUSE_WORDS, ...(vertical ? { verticalCropKeyframes: crop } : {}) };
    const dubClip = clip({ id: "B", path: "/x/b.mp4", parentId: main.id });
    const xml = buildFcpxml({
      eventName: "Raw",
      clips: dub ? [main, dubClip] : [main],
      project: { ...PROJECT, ...(look ? { look } : {}), ...(captions ? { captionStyle: captions } : {}), ...(pauseSetting ? { pauseSetting } : {}), zooms },
    });
    const err = validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">'));
    assert.equal(err, "", `look=${!!look} captions=${captions?.found} pause=${pauseSetting} zooms=${zooms} vertical=${vertical} dub=${dub}\n${err}`);
    n++;
  }
  assert.equal(n, 4 * 3 * 3 * 2 * 2 * 2);
});

// ---- script cuts: explicit kept ranges and markers -------------------------------------------

const SCRIPT_RANGES = [{ start: 0, end: 1.05 }, { start: 2.5, end: 4.02 }];
const scripted = (over: object = {}) => ({ ...clip(), captionWords: PAUSE_WORDS, keptRanges: SCRIPT_RANGES, ...over });

test("keptRanges replace the pause calculation: pieces follow the given ranges, even with pause cuts off", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [scripted()], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  const pieces = [...xml.matchAll(/<asset-clip ref="a1" offset="([^"]+)"[^>]*start="([^"]+)" duration="([^"]+)"/g)];
  assert.equal(pieces.length, 2);
  const f = { num: 30, den: 1 };
  assert.equal(pieces[1][2], formatTime(secondsToFrames(2.5, f), f), "second piece starts at 2.5s of the file");
});

test("frame rounding keeps kept words whole: a range's end rounds up, never down", () => {
  // 1.01s is 30.3 frames at 30fps (nearest would give 30, shaving the word's tail), 4.02s is
  // 120.6: both ends must round UP (31 and 121).
  const xml = buildFcpxml({ eventName: "Raw", clips: [scripted({ keptRanges: [{ start: 0, end: 1.01 }, { start: 2.5, end: 4.02 }] })], project: PROJECT });
  const durs = [...xml.matchAll(/<asset-clip ref="a1" offset="[^"]+"[^>]*start="[^"]+" duration="([^"]+)"/g)].map((m) => m[1]);
  const f = { num: 30, den: 1 };
  assert.equal(durs[0], formatTime(31, f), "0 to 1.01s keeps frames 0..31");
  assert.equal(durs[1], formatTime(121 - 75, f), "2.5s (frame 75) to 4.02s keeps through frame 121");
});

test("a single kept range that is not the whole file still trims it", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [scripted({ keptRanges: [{ start: 1, end: 3 }] })], project: PROJECT });
  const piece = [...xml.matchAll(/<asset-clip ref="a1" offset="[^"]+"[^>]*start="([^"]+)" duration="([^"]+)"/g)][0];
  const f = { num: 30, den: 1 };
  assert.equal(piece[1], formatTime(30, f));
  assert.equal(piece[2], formatTime(60, f));
});

test("a clip with a dub is never cut, keptRanges or not", () => {
  const dub: FcpClip = { ...clip({ id: "B", path: "/x/b.mp4", parentId: "M-abc-01" }), captionWords: undefined };
  const xml = buildFcpxml({ eventName: "Raw", clips: [scripted(), dub], project: PROJECT });
  assert.equal([...xml.matchAll(/<asset-clip ref="a1" offset="0s" name="[^"]*" start="0s"/g)].length >= 1, true);
  assert.doesNotMatch(xml, /offset="[^"0][^"]*" name="[^"]*" start="(?!0s)/, "no second piece");
});

test("markers land in the piece holding their spot, in that piece's own local time, with the text", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [scripted({ markers: [{ at: 0.5, text: "Check: 'ten' not heard" }, { at: 3, text: "Script didn't match here" }] })],
    project: PROJECT,
  });
  const marks = [...xml.matchAll(/<marker start="([^"]+)" duration="[^"]+" value="([^"]*)"\/>/g)];
  assert.equal(marks.length, 2);
  const f = { num: 30, den: 1 };
  assert.equal(marks[0][1], formatTime(15, f), "0.5s is 0.5s into the first piece, which starts at 0s of the file");
  assert.equal(marks[1][1], formatTime(90, f), "an asset-clip's local time is the file's, so 3s is frame 90");
  assert.match(marks[0][2], /Check: &apos;ten&apos; not heard/);
});

test("scripted clips with markers, captions, zooms, crop, a look and a dub-free project validate against the DTD in every arrangement", { skip: !hasXmllint }, () => {
  const looks = [undefined, parseLook(sampleExport({ version: "1.10" })), parseLook(sampleExport({ version: "1.10", clipChildren: REAL_LOOK_CHILDREN }))];
  const crop = [{ t: 0.2, x: 0.5, y: 0.5 }, { t: 2.6, x: 0.7, y: 0.5 }];
  let n = 0;
  for (const look of looks) for (const ranges of [SCRIPT_RANGES, [{ start: 1, end: 3 }], [{ start: 0, end: 5 }]]) for (const captions of [false, true]) for (const zooms of [true, false]) for (const vertical of [false, true]) for (const markers of [false, true]) {
    const xml = buildFcpxml({
      eventName: "Raw",
      clips: [{ ...clip(), captionWords: PAUSE_WORDS, keptRanges: ranges, ...(markers ? { markers: [{ at: 0.4, text: "Check: 'x' not heard" }, { at: 4.5, text: "late" }] } : {}), ...(vertical ? { verticalCropKeyframes: crop } : {}) }],
      project: { ...PROJECT, ...(look ? { look } : {}), ...(captions ? { captionStyle: CAPTION_STYLE } : {}), pauseSetting: "natural", zooms },
    });
    const err = validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">'));
    assert.equal(err, "", `look=${!!look} ranges=${JSON.stringify(ranges)} captions=${captions} zooms=${zooms} vertical=${vertical} markers=${markers}\n${err}`);
    n++;
  }
  assert.equal(n, 3 * 3 * 2 * 2 * 2 * 2);
});

test("negative control: without pauseSetting (off, no cut), there is no zoom at all", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE },
  });
  assert.doesNotMatch(xml, /<keyframeAnimation>/);
});

test("a look clip and a zoom on the same piece both survive: the look moves into a compound clip, the zoom sits on the outer ref-clip", () => {
  const look = parseLook(sampleExport());
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: ZOOM_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", look },
  });
  // Pieces 0 and 1 (wide): plain asset-clips carrying the look directly, same as before.
  // Pieces 2 and 3 (zoom + look): a <ref-clip> with the held zoom, referencing a <media> that holds the look on an
  // inner asset-clip — one look (static) plus one zoom = 2 adjust-transform for each, 6 in all.
  assert.match(xml, /<keyframeAnimation>/, "the zoom is not skipped");
  assert.equal((xml.match(/<adjust-transform\b/g) ?? []).length, 6);
  assert.match(xml, /<media id="comp-a1-3" name="[^"]*">/);
  assert.match(xml, /<ref-clip ref="comp-a1-3"/);
  // The media's own sequence carries the look on its inner asset-clip, not the zoom.
  const [mediaXml] = xml.match(/<media id="comp-a1-3"[\s\S]*?<\/media>/) ?? [];
  assert.ok(mediaXml);
  assert.doesNotMatch(mediaXml!, /<keyframeAnimation>/, "the zoom stays on the outer ref-clip, not inside the compound");
  assert.match(mediaXml!, /<adjust-transform scale="1\.2 1\.2"\/>/, "the look's own static transform is inside the compound");
});

test("the look-and-zoom compound project validates against the FCPXML 1.10 DTD", { skip: !hasXmllint }, () => {
  const look = parseLook(sampleExport({ version: "1.10" }));
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, pauseSetting: "natural", look },
  });
  assert.equal(validate(xml), "");
});

test("negative control: a long clip with no sentence end anywhere is never zoomed, however many cuts it has", () => {
  const words = ZOOM_WORDS.map((x) => ({ ...x, text: x.text.replace(".", "") }));
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: words }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  assert.equal([...xml.matchAll(/<asset-clip ref="a1"/g)].length, 5, "still cut into four pieces");
  assert.doesNotMatch(xml, /<param name="scale">/);
});

test("the zoom-bearing project validates against the FCPXML 1.10 DTD", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  assert.equal(validate(xml), "");
});

// ---- auto-edit phase 1 item 6: vertical crop keyframes in the FCPXML handoff -----------------
// PROJECT's timeline is 1080x1920; clip()'s media is 1920x1080, so fillScale = max(1080/1920,
// 1920/1080) = 1920/1080 ≈ 1.77778 throughout (the standard widescreen-into-vertical case).

test("a centered crop keyframe (no cut) writes adjust-conform fill plus a position of 0 0", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), verticalCropKeyframes: [{ t: 0, x: 0.5, y: 0.5 }] }],
    project: PROJECT,
  });
  assert.match(xml, /<adjust-conform type="fill"\/>/);
  const [transform] = xml.match(/<adjust-transform\b[\s\S]*?<\/adjust-transform>/) ?? [];
  assert.ok(transform, "the one piece carries the crop transform");
  assert.match(transform!, /<param name="position">/);
  assert.match(transform!, /<keyframe time="0s" value="0 0"\/>/);
});

test("an off-center crop keyframe becomes a position offset scaled by the fill factor", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), verticalCropKeyframes: [{ t: 0, x: 0.7, y: 0.5 }] }],
    project: PROJECT,
  });
  // px = (0.5 - 0.7) * 1920 * (1920/1080) = -682.67; py = 0. FCPXML's unit is 1% of the frame height (19.2 px here): -35.56.
  assert.match(xml, /<keyframe time="0s" value="-35\.56 0"\/>/);
});

test("negative control: with no verticalCropKeyframes, there is no adjust-conform and no position param", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [clip()], project: PROJECT });
  assert.doesNotMatch(xml, /<adjust-conform/);
  assert.doesNotMatch(xml, /<adjust-transform/);
  assert.doesNotMatch(xml, /name="position"/);
});

test("crop keyframes are split per cut piece, in each asset-clip piece's own (source) local time", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [
      {
        ...clip(),
        captionWords: PAUSE_WORDS,
        // One sample before the cut (t=0.2), one just after it (t=1.2) — PAUSE_WORDS cuts at 1.0s.
        verticalCropKeyframes: [{ t: 0.2, x: 0.5, y: 0.5 }, { t: 1.2, x: 0.7, y: 0.5 }],
      },
    ],
    project: { ...PROJECT, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  const pieces = [...xml.matchAll(/<asset-clip ref="a1"[\s\S]*?<\/asset-clip>|<asset-clip ref="a1"[^>]*\/>/g)].slice(0, -1);
  assert.equal(pieces.length, 2);
  const fps = { num: 30, den: 1 };
  const [p0Transform] = pieces[0][0].match(/<adjust-transform\b[\s\S]*?<\/adjust-transform>/) ?? [];
  assert.ok(p0Transform, "the first piece carries its own sample (t=0.2, inside [0,1.0))");
  assert.match(p0Transform!, /<keyframe time="[^"]+" value="0 0"\/>/);
  const [p1Transform] = pieces[1][0].match(/<adjust-transform\b[\s\S]*?<\/adjust-transform>/) ?? [];
  assert.ok(p1Transform, "the second piece carries its own sample (t=1.2)");
  // piece 1 is an asset-clip, so its local time is the source's; the position is held, written at the piece's own start
  const start = /<asset-clip ref="a1"[^>]*start="([^"]+)"/.exec(pieces[1][0])![1];
  assert.match(p1Transform!, new RegExp(`<keyframe time="${start.replace(/\//, "\\/")}" value="-35\\.56 0"\\/>`));
});

test("a face that only drifts inside a piece is held at one position; a real move (speaker switch) keeps its keyframes", () => {
  const drift = Array.from({ length: 8 }, (_, i) => ({ t: 1.1 + i * 0.1, x: 0.5 + i * 0.004, y: 0.5 }));
  const jump = [{ t: 1.1, x: 0.4, y: 0.5 }, { t: 1.3, x: 0.4, y: 0.5 }, { t: 1.5, x: 0.7, y: 0.5 }, { t: 1.7, x: 0.7, y: 0.5 }];
  const keyframesIn = (cropKeys: { t: number; x: number; y: number }[]) => {
    const xml = buildFcpxml({
      eventName: "Raw",
      clips: [{ ...clip(), captionWords: PAUSE_WORDS, verticalCropKeyframes: cropKeys }],
      project: { ...PROJECT, pauseSetting: "natural", minPieceSeconds: 0 },
    });
    const piece = [...xml.matchAll(/<asset-clip ref="a1"[\s\S]*?<\/asset-clip>/g)].slice(0, -1)[1][0];
    return (piece.match(/<keyframe time=/g) ?? []).length;
  };
  assert.equal(keyframesIn(drift), 1, "small drift: one held position");
  assert.equal(keyframesIn(jump), 4, "a real move keeps every keyframe");
});

test("a zoom on a ref-clip piece (look + zoom) is timed from the ref-clip's own 0, not the source time, so it lands at the start of the piece", () => {
  const look = parseLook(sampleExport());
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: ZOOM_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", look },
  });
  const [ref] = xml.match(/<ref-clip ref="comp-a1-3"[\s\S]*?<\/ref-clip>/) ?? [];
  assert.ok(ref);
  const times = [...ref!.matchAll(/<keyframe time="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(times[0], "0s", "the zoom starts at the first frame of the piece");
  const titles = [...ref!.matchAll(/<title\b[^>]*offset="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(titles[0], formatTime(secondsToFrames(0.1, { num: 30, den: 1 }), { num: 30, den: 1 }), "captions are 0-based inside a ref-clip too");
});

test("a look clip and a crop on the same (uncut) piece both survive: the look moves into a compound clip", () => {
  const look = parseLook(sampleExport());
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), verticalCropKeyframes: [{ t: 0, x: 0.7, y: 0.5 }] }],
    project: { ...PROJECT, look },
  });
  assert.match(xml, /<media id="comp-a1-0" name="[^"]*">/);
  assert.match(xml, /<ref-clip ref="comp-a1-0"/);
  const [mediaXml] = xml.match(/<media id="comp-a1-0"[\s\S]*?<\/media>/) ?? [];
  assert.ok(mediaXml);
  assert.doesNotMatch(mediaXml!, /<keyframeAnimation>/, "the crop stays on the outer ref-clip, not inside the compound");
  assert.match(mediaXml!, /<adjust-transform scale="1\.2 1\.2"\/>/, "the look's own static transform is inside the compound");
});

test("the crop-bearing project (with and without a cut) validates against the FCPXML 1.10 DTD", { skip: !hasXmllint }, () => {
  const noCut = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), verticalCropKeyframes: [{ t: 0, x: 0.7, y: 0.5 }] }],
    project: PROJECT,
  });
  assert.equal(validate(noCut), "");
  const cut = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: PAUSE_WORDS, verticalCropKeyframes: [{ t: 0.2, x: 0.5, y: 0.5 }, { t: 1.2, x: 0.7, y: 0.5 }] }],
    project: { ...PROJECT, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  assert.equal(validate(cut), "");
  const look = parseLook(sampleExport({ version: "1.10" }));
  const withLook = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), verticalCropKeyframes: [{ t: 0, x: 0.7, y: 0.5 }] }],
    project: { ...PROJECT, look },
  });
  assert.equal(validate(withLook), "");
});

// ---- layouts: where clips and projects land in the editor ------------------------------------

const DAY1 = new Date(2026, 10, 25, 9).getTime();
const DAY2 = new Date(2026, 10, 26, 9).getTime();
const TALK = { sourceUrl: "https://youtu.be/talk", sourceTitle: "Podcast #214, the long talk" };
const MORNING = { sourceUrl: "https://youtu.be/morning", sourceTitle: "Morning routine" };
const THREE = [
  clip({ id: "ACM-talk-01", label: "Honest", path: "/c/1.mp4", ...TALK, cutAt: DAY1 }),
  clip({ id: "ACM-morning-01", label: "Coffee", path: "/c/2.mp4", ...MORNING, cutAt: DAY1 }),
  clip({ id: "ACM-talk-02", label: "Second", path: "/c/3.mp4", ...TALK, cutAt: DAY2 }),
];

/** Structure as data: event > folders and what each holds. */
function shape(xml: string): { event: string; collections: string[]; smart: Record<string, string[]>; items: string[]; keywords: Record<string, string[]> }[] {
  const py = `
import sys,json,xml.etree.ElementTree as E
r=E.fromstring(sys.stdin.buffer.read())
out=[]
for e in r.iter('event'):
    out.append({'event':e.get('name'),
      'collections':[k.get('name') for k in e.iterfind('keyword-collection')],
      'smart':{s.get('name'):[m.get('value') for m in s.iterfind('match-text')] for s in e.iterfind('smart-collection')},
      'items':[(c.tag+':'+c.get('name')) for c in e if c.tag in('asset-clip','project')],
      'keywords':{c.get('name'):[k.get('value') for k in c.iterfind('keyword')] for c in e.iterfind('asset-clip')}})
print(json.dumps(out))`;
  return JSON.parse(execFileSync("python3", ["-I", "-c", py], { input: xml, encoding: "utf8" }));
}
const layoutXml = (layout: FcpLayout, eventName = "", project = true) =>
  buildFcpxml({ eventName, layout, clips: THREE, ...(project ? { project: PROJECT } : {}) });
const dtdOk = (xml: string) => validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">'));

test("layout A: one Export event, a folder per video holding its raw clips, projects gathered per video", () => {
  const [event, ...rest] = shape(layoutXml("export"));
  assert.equal(rest.length, 0, "one event for everything");
  assert.equal(event.event, "Export", "blank campaign Event falls back to Export");
  assert.deepEqual(event.collections, ["Podcast #214 the long talk", "Morning routine"], "a comma in a title becomes a space: commas split keywords");
  assert.deepEqual(event.keywords["Honest"], ["Podcast #214 the long talk"]);
  // The smart collection is named like the keyword collection and matches by the video's name (one spelling),
  // so every project from that video lands in it, now and on later imports.
  assert.deepEqual(Object.keys(event.smart), ["Podcast #214 the long talk", "Morning routine"]);
  assert.deepEqual(event.smart["Podcast #214 the long talk"], ["Podcast #214 the long talk"]);
  assert.equal(event.items.filter((i) => i.startsWith("project:")).length, 3);
});

test("layout A uses the campaign's own Event name when it has one", () => {
  assert.equal(shape(layoutXml("export", "Acme exports"))[0].event, "Acme exports");
});

test("layout B: one event per video, no folders", () => {
  const events = shape(layoutXml("video"));
  assert.deepEqual(events.map((e) => e.event), ["Podcast #214, the long talk", "Morning routine"]);
  assert.deepEqual(events[0].collections, []);
  assert.deepEqual(events[0].items, ["asset-clip:Honest", "project:ACM-talk-01 Honest", "asset-clip:Second", "project:ACM-talk-02 Second"]);
});

test("layout C: one event per day with a folder per video inside", () => {
  const events = shape(layoutXml("day"));
  assert.deepEqual(events.map((e) => e.event), ["25 Nov 2026", "26 Nov 2026"]);
  assert.deepEqual(events[0].collections, ["Podcast #214 the long talk", "Morning routine"]);
  assert.deepEqual(events[1].collections, ["Podcast #214 the long talk"]);
  assert.equal(dayLabel(DAY1), "25 Nov 2026");
});

test("layout D: everything in the campaign's event, no folders", () => {
  const [event, ...rest] = shape(layoutXml("flat", "Acme"));
  assert.equal(rest.length, 0);
  assert.equal(event.event, "Acme");
  assert.deepEqual(event.collections, []);
  assert.deepEqual(event.smart, {});
  assert.equal(event.items.length, 6);
  assert.equal(shape(layoutXml("flat"))[0].event, "Export", "a blank Event falls back to Export, as the plan and the preview say");
});

test("a clip never lands under another video's folder or event (D-5 / D-1)", () => {
  const [a] = shape(layoutXml("export"));
  const morning = a.keywords["Coffee"];
  assert.ok(morning.includes("Morning routine") && !morning.includes("Podcast #214 the long talk"));
  assert.deepEqual(shape(layoutXml("video")).find((e) => e.event === "Morning routine")?.items.filter((i) => i.startsWith("asset-clip")), ["asset-clip:Coffee"]);
});

test("without projects the folders still hold the raw clips and no smart collection is written", () => {
  const [event] = shape(layoutXml("export", "", false));
  assert.equal(event.collections.length, 2);
  assert.deepEqual(event.smart, {});
  assert.equal(event.items.every((i) => i.startsWith("asset-clip")), true);
});

test("two videos with the same title keep separate folders", () => {
  const groups = groupByVideo([
    { sourceUrl: "u1", sourceTitle: "Same" },
    { sourceUrl: "u2", sourceTitle: "Same" },
    { sourceUrl: "u1", sourceTitle: "Same" },
    { sourceUrl: "u3" },
  ]);
  assert.deepEqual(groups.map((g) => g.name), ["Same", "Same 2", "Video 3"]);
  assert.deepEqual(groups[0].indexes, [0, 2]);
});

for (const layout of ["export", "video", "day", "flat"] as const) {
  test(`layout ${layout} validates against the DTD, with and without projects and a look`, { skip: !hasXmllint }, () => {
    assert.equal(dtdOk(layoutXml(layout, "Acme")), "");
    assert.equal(dtdOk(layoutXml(layout, "Acme", false)), "");
    const look = parseLook(sampleExport());
    assert.equal(dtdOk(buildFcpxml({ eventName: "", layout, clips: THREE, project: { ...PROJECT, look } })), "");
  });
}

test("the layout check can fail (mutation guard: a keyword collection with no name is rejected)", { skip: !hasXmllint }, () => {
  assert.notEqual(dtdOk(layoutXml("export").replace(/<keyword-collection name="[^"]*"\/>/, "<keyword-collection/>")), "");
});

test("an unknown stored layout falls back to the Export layout", () => {
  assert.equal(normalizeEditorSettings({ layout: "weird" }).layout, "export");
  assert.equal(normalizeEditorSettings({ layout: "day" }).layout, "day");
  assert.equal(normalizeEditorSettings({}).layout, "export");
});

test("D-1: the event is the campaign's Event, or the campaign name while that is blank", () => {
  assert.equal(importLayout({ mediaEvent: "Acme exports" }, { campaignName: "Acme" }).eventName, "Acme exports");
  assert.equal(importLayout({ mediaEvent: "  " }, { campaignName: "Acme" }).eventName, "Acme");
  assert.equal(importLayout({}, { campaignName: "Acme", sourceTitle: "Talk" }).eventName, "Acme", "never the video's title");
  assert.equal(importLayout({ mediaEvent: "" }, {}).eventName, "Clips");
});

test("D-1: each source video is a keyword collection in the event, and its clips carry that keyword", () => {
  const xml = buildFcpxml({
    eventName: "Acme",
    clips: [
      clip({ id: "A-01", keyword: importLayout({}, { sourceTitle: "Podcast #214, the long talk" }).keyword }),
      clip({ id: "A-02", path: "/x/a2.mp4", keyword: importLayout({}, { sourceTitle: "Podcast #214, the long talk" }).keyword }),
      clip({ id: "B-01", path: "/x/b1.mp4", keyword: "Founder story" }),
    ],
  });
  assert.equal((xml.match(/<event /g) ?? []).length, 1);
  const collections = [...xml.matchAll(/<keyword-collection name="([^"]*)"\/>/g)].map((m) => m[1]);
  assert.deepEqual(collections, ["Podcast #214 the long talk", "Founder story"], "one per video, commas dropped");
  const keywords = [...xml.matchAll(/<keyword [^>]*value="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(keywords, ["Podcast #214 the long talk", "Podcast #214 the long talk", "Founder story"]);
  assert.equal(importLayout({}, { sourceTitle: "a, b\nc" }).keyword, "a b c");
  // A clip with no known source video keeps just Raw, and no empty collection appears.
  const bare = buildFcpxml({ eventName: "Acme", clips: [clip()] });
  assert.doesNotMatch(bare, /keyword-collection/);
});

test("D-1: a document with keyword collections still validates against the FCPXML 1.10 DTD", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({
    eventName: "Acme",
    clips: [clip({ keyword: "Podcast" }), clip({ id: "B-01", path: "/x/b.mp4", keyword: "Founder" })],
    project: PROJECT,
  });
  assert.equal(validate(xml), "");
});

test("D-5: a one-clip document is named for the clip, so sends never overwrite each other", async () => {
  const probe = async () => ({ kind: "ffprobe" as const, json: { streams: [{ codec_type: "video", width: 1080, height: 1920, avg_frame_rate: "30/1" }], format: { duration: "5" } } });
  const one = await buildSessionFcpxml([{ id: "A-01", path: "/c/a.mp4", segments: [{ start: 0, end: 5 }] }], "Acme", probe);
  assert.equal(one.filename, "Acme A-01.fcpxml");
  assert.equal(fcpxmlFilename("Acme"), "Acme.fcpxml");
});

test("D2-6: no raw clip carries a \"Raw\" keyword, which Final Cut would turn into a Raw folder even in no-folders layouts", () => {
  for (const layout of ["export", "video", "day", "flat"] as const) {
    assert.ok(!layoutXml(layout).includes('value="Raw"'), layout);
  }
});

test("D2-1: layouts A and C name the smart collection like the keyword collection and find projects by the video's name", () => {
  for (const layout of ["export", "day"] as const) {
    const xml = layoutXml(layout);
    assert.match(xml, /<smart-collection name="Podcast #214 the long talk" match="any">\s*<match-text rule="includes" scope="notes" value="Podcast #214 the long talk"\/>/);
    assert.ok(!xml.includes(" projects\""), "no second spelling or \"projects\" folder");
    // Every project of that video carries the name the collection looks for.
    assert.equal((xml.match(/<note>Podcast #214 the long talk<\/note>/g) ?? []).length >= 2, true);
    if (hasXmllint) assert.equal(dtdOk(xml), "");
  }
});

test("D2-2: a blank Event on the flat layout writes Export, not Clips", () => {
  assert.match(layoutXml("flat"), /<event name="Export">/);
  assert.ok(!layoutXml("flat").includes('<event name="Clips">'));
});

// ---- timeline: from the look, and vertical following the video ----------------------------------

const PAL: MediaInfo = { ...NTSC, fps: { num: 25, den: 1 }, durationSec: 10 };

test("vertical follows the video's frame rate by default, and an explicit rate still wins (C)", () => {
  assert.deepEqual(DEFAULT_EDITOR_SETTINGS.timelineFormat.fps, "source");
  const v = DEFAULT_EDITOR_SETTINGS.timelineFormat;
  assert.deepEqual(resolveTimeline(v, PAL), { width: 1080, height: 1920, fps: { num: 25, den: 1 } });
  assert.deepEqual(resolveTimeline(v, NTSC), { width: 1080, height: 1920, fps: { num: 30000, den: 1001 } });
  assert.deepEqual(resolveTimeline({ ...v, fps: "30" }, PAL), { width: 1080, height: 1920, fps: { num: 30, den: 1 } });
});

test("kind look makes the project in the look's size and rate; no format in the look gives vertical (b)", () => {
  const fmt = { kind: "look" as const, width: 1080, height: 1920, fps: "source" };
  assert.deepEqual(resolveTimeline(fmt, NTSC, { width: 3840, height: 2160, fps: "25" }), { width: 3840, height: 2160, fps: { num: 25, den: 1 } });
  assert.deepEqual(resolveTimeline(fmt, PAL, { width: 1080, height: 1350, fps: "29.97" }), { width: 1080, height: 1350, fps: { num: 30000, den: 1001 } });
  assert.deepEqual(resolveTimeline(fmt, PAL), { width: 1080, height: 1920, fps: { num: 25, den: 1 } });
  assert.deepEqual(resolveTimeline({ ...fmt, kind: "vertical" }, PAL, { width: 3840, height: 2160, fps: "25" }), { width: 1080, height: 1920, fps: { num: 25, den: 1 } }, "other kinds ignore the look");
});

test("a project in kind look carries the look's size and rate and validates against the DTD (b)", { skip: !hasXmllint }, () => {
  const look = parseLook(sampleExport({ version: "1.10" }));
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [clip()],
    project: { ...PROJECT, look, timeline: { kind: "look", width: 1080, height: 1920, fps: "source" } },
  });
  assert.equal(validate(xml), "");
  assert.ok(Object.values(tree(xml).formats).includes("1920x1080@1001/30000s"), "a 1920x1080 29.97 format is written for the project");
  const vertical = buildFcpxml({ eventName: "Raw", clips: [clip()], project: { ...PROJECT, look } });
  assert.ok(Object.values(tree(vertical).formats).includes("1080x1920@1/30s"), "kind vertical is unchanged");
});

test("language copies: one project per clip, the dubs inside it as switched-off lanes", { skip: !hasXmllint }, () => {
  const clips = [
    clip({ id: "Hook", label: "", path: "/c/hook.mp4" }),
    clip({ id: "Hook ES", label: "", path: "/c/hook-es.mp4", parentId: "Hook" }),
    clip({ id: "Hook PT", label: "", path: "/c/hook-pt.mp4", parentId: "Hook" }),
  ];
  const xml = buildFcpxml({ eventName: "Raw", clips, project: PROJECT });
  assert.equal(validate(xml), "");
  assert.equal((xml.match(/<project /g) ?? []).length, 1, "one project, not one per language");
  assert.equal((xml.match(/<asset /g) ?? []).length, 3, "every language is still imported");
  assert.equal((xml.match(/enabled="0"/g) ?? []).length, 2, "the dubs sit in the project, switched off");
  assert.match(xml, /lane="-2"/);
  assert.match(xml, /lane="-3"/);
});

test("without a parent every file is its own project (the old behaviour this replaces)", () => {
  const clips = [clip({ id: "Hook", path: "/c/hook.mp4" }), clip({ id: "Hook ES", path: "/c/hook-es.mp4" })];
  const xml = buildFcpxml({ eventName: "Raw", clips, project: PROJECT });
  assert.equal((xml.match(/<project /g) ?? []).length, 2);
});

test("session build with language copies: counted and named as one clip", async () => {
  const probe = async () => ({ ok: true as const, kind: "ffprobe" as const, json: { streams: [{ codec_type: "video", width: 1080, height: 1920, avg_frame_rate: "30/1" }], format: { duration: "5" } } });
  const r = await buildSessionFcpxml(
    [
      { id: "Hook", path: "/c/hook.mp4", segments: [{ start: 0, end: 5 }] },
      { id: "Hook ES", path: "/c/hook-es.mp4", segments: [{ start: 0, end: 5 }], parentId: "Hook" },
    ],
    "Raw",
    probe as any,
    { project: PROJECT },
  );
  assert.equal(r.included, 1);
  assert.deepEqual(r.projectNames, ["Hook"]);
  assert.match(r.filename, /Hook/);
});

test("with Liam's look (scale 3.5), a face off to the side is shifted by the look's picture size, not a plain fill's", () => {
  // A 1920x1080 source in a 1080x1920 frame: Final Cut fits it (1080 wide), the look scales that by 3.5,
  // so the picture is 3780 wide. A face at 0.7 must move (0.5 - 0.7) * 3780 = -756 px to centre. The old
  // fill-size sum gave -682.67 (the picture is 10% bigger than a plain fill), so every pan stopped short.
  const media = { ...NTSC, width: 1920, height: 1080 };
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip({ media }), verticalCropKeyframes: [{ t: 0, x: 0.7, y: 0.5 }] }],
    project: { ...PROJECT, look: parseLook(sampleExport({ version: "1.10", clipChildren: REAL_LOOK_CHILDREN })) },
  });
  // -756 px, written in FCPXML's unit (1% of the 1920 px frame height = 19.2 px): -39.375.
  assert.match(xml, /<keyframe time="0s" value="-39\.3[78] 0"\/>/);
  assert.ok(!/value="-756 0"/.test(xml), "never raw pixels");
  assert.ok(!/-682\.67/.test(xml));
});

test("5 Dec: position is written in FCPXML's own unit (1% of the frame height), as in Liam's hand-set Never Dependent edit", () => {
  // His edit: 18.2292 = 350 px, 20.8333 = 400 px, 57.29 = 1100 px on a 1920 px high frame (all multiples of 50 px / 19.2).
  // Raw pixels (the old output, -788 and the like) sit 19x too far: the picture leaves the frame and the viewer is black.
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), verticalCropKeyframes: [{ t: 0, x: 0.5 - 350 / (1920 * (1920 / 1080)), y: 0.5 }] }],
    project: PROJECT,
  });
  assert.match(xml, /<keyframe time="0s" value="18\.2[23] 0"\/>/);
});

test("lookScaleOf reads the look's scale and is 1 when there is none", async () => {
  const { lookScaleOf } = await import("./fcpxml");
  assert.equal(lookScaleOf('<adjust-transform scale="3.5 3.5"/>'), 3.5);
  assert.equal(lookScaleOf('<adjust-transform position="1 2"/>'), 1);
  assert.equal(lookScaleOf(undefined), 1);
});

// ---- style extras off Liam's finished edit: key word, speaker colour, hook box ---------------

const HOOK = "Why he left it all behind";
const SPEAKERS = [{ start: 0, end: 1, role: "interviewer" as const }, { start: 1, end: 9, role: "guest" as const }];
const titlesOf = (xml: string) => [...xml.matchAll(/<title\b[\s\S]*?<\/title>/g)].map((m) => m[0]);

test("each caption has one bold italic key word in its own run", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), captionWords: words("hello there friend how are you") }], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  const caps = titlesOf(xml).filter((t) => /<text-style ref="[^"]*">[^<]* [^<]*<\/text-style>|-e">/.test(t));
  assert.ok(caps.length >= 2, "captions of two or more words");
  for (const t of caps) {
    assert.equal((t.match(/<text-style-def id="[^"]*-e">/g) ?? []).length, 1, "one emphasised definition");
    assert.match(t, /bold="1"/);
    assert.match(t, /italic="1"/);
  }
});

test("negative control: a clip's one-word captions carry no emphasis", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), captionWords: words("misunderstanding") }], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  assert.equal(titlesOf(xml).length, 1);
  assert.doesNotMatch(xml, /italic="1"/);
});

test("interviewer captions are orange and guest captions white when the speakers are known", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: [...words("so tell me about it", 0), ...words("well it started badly", 1.2)], speakers: SPEAKERS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, captionMaxWords: 4 },
  });
  const caps = titlesOf(xml);
  assert.match(caps[0], /fontColor="1 0\.55 0 1"/);
  assert.match(caps[caps.length - 1], /fontColor="1 1 1 1"/);
  assert.doesNotMatch(caps[caps.length - 1], /fontColor="1 0\.55 0 1"/);
});

test("negative control: with no speakers the style's own colour is kept", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), captionWords: words("so tell me about it") }], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  assert.doesNotMatch(xml, /fontColor="1 0\.55 0 1"/);
});

test("a hook is one white-box title over the first five seconds, a lane above the captions", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), hook: HOOK, captionWords: words("hello there friend how are you") }], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  const hook = titlesOf(xml).filter((t) => t.includes(HOOK));
  assert.equal(hook.length, 1);
  assert.match(hook[0], /lane="2"/);
  assert.match(hook[0], /offset="0s"/);
  assert.match(hook[0], /duration="150\/30s"|duration="5s"/);
  assert.match(hook[0], /backgroundColor="1 1 1 1"/);
  assert.match(hook[0], /fontColor="0 0 0 1"/);
  assert.match(hook[0], /bold="1"/);
  assert.doesNotMatch(hook[0], /-e"/, "the hook has no key word");
});

test("negative control: no hook means no hook title, and no caption style means none either", () => {
  const plain = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), captionWords: words("hello there friend") }], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  assert.doesNotMatch(plain, /backgroundColor/);
  const noStyle = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), hook: HOOK }], project: { ...PROJECT } });
  assert.doesNotMatch(noStyle, /Why he left/);
});

test("a hook on a cut clip sits on the first piece, from that piece's own start", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [scripted({ hook: HOOK })], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  assert.equal((xml.match(/Why he left it all behind/g) ?? []).length, 1);
  const piece0 = /<asset-clip ref="a1" offset="0s"[\s\S]*?<\/asset-clip>/.exec(xml.slice(xml.indexOf("<spine>")))?.[0] ?? "";
  assert.ok(piece0.includes(HOOK), "on the first piece");
});

test("a hook with a short clip never runs past the clip", () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [scripted({ hook: HOOK, keptRanges: [{ start: 0, end: 2 }] })], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  const hook = titlesOf(xml).find((t) => t.includes(HOOK)) ?? "";
  assert.match(hook, /duration="60\/30s"|duration="2s"/);
});

test("hook, key words and speaker colours validate against the DTD in every arrangement", { skip: !hasXmllint }, () => {
  const looks = [undefined, parseLook(sampleExport({ version: "1.10" })), parseLook(sampleExport({ version: "1.10", clipChildren: REAL_LOOK_CHILDREN }))];
  let n = 0;
  for (const look of looks) for (const ranges of [SCRIPT_RANGES, [{ start: 0, end: 5 }], undefined]) for (const hook of [HOOK, "Tom & Jerry <3 \"quotes\""]) for (const speakers of [SPEAKERS, undefined]) for (const maxWords of [1, 3]) for (const zooms of [true, false]) {
    const xml = buildFcpxml({
      eventName: "Raw",
      clips: [{ ...clip(), captionWords: PAUSE_WORDS, hook, ...(speakers ? { speakers } : {}), ...(ranges ? { keptRanges: ranges } : {}) }],
      project: { ...PROJECT, ...(look ? { look } : {}), captionStyle: CAPTION_STYLE, captionMaxWords: maxWords, pauseSetting: "natural", zooms },
    });
    const err = validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">'));
    assert.equal(err, "", `look=${!!look} ranges=${JSON.stringify(ranges)} hook=${hook} speakers=${!!speakers} words=${maxWords} zooms=${zooms}\n${err}`);
    n++;
  }
  assert.equal(n, 3 * 3 * 2 * 2 * 2 * 2);
});

test("the DTD check can fail on these titles (mutation guard: a bad bold value is rejected)", { skip: !hasXmllint }, () => {
  const xml = buildFcpxml({ eventName: "Raw", clips: [{ ...clip(), hook: HOOK, captionWords: words("hello there friend") }], project: { ...PROJECT, captionStyle: CAPTION_STYLE } });
  assert.notEqual(validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">').replace('bold="1"', 'bold="yes"')), "");
});

test("a calm-zoom clip validates against the DTD in every arrangement of look, captions, crop and script ranges", { skip: !hasXmllint }, () => {
  const looks = [undefined, parseLook(sampleExport({ version: "1.10" })), parseLook(sampleExport({ version: "1.10", clipChildren: REAL_LOOK_CHILDREN }))];
  const crop = [{ t: 0.2, x: 0.5, y: 0.5 }, { t: 5, x: 0.7, y: 0.5 }, { t: 8, x: 0.4, y: 0.5 }];
  let zoomed = 0;
  let n = 0;
  for (const look of looks) for (const captions of [false, true]) for (const vertical of [false, true]) for (const setting of ["natural", "tight"] as const) {
    const xml = buildFcpxml({
      eventName: "Raw",
      clips: [{ ...clip(), captionWords: ZOOM_WORDS, ...(vertical ? { verticalCropKeyframes: crop } : {}) }],
      project: { ...PROJECT, ...(look ? { look } : {}), ...(captions ? { captionStyle: CAPTION_STYLE } : {}), pauseSetting: setting },
    });
    if (/<param name="scale">/.test(xml)) zoomed++;
    const err = validate(xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">'));
    assert.equal(err, "", `look=${!!look} captions=${captions} vertical=${vertical} ${setting}\n${err}`);
    n++;
  }
  assert.equal(n, 24);
  assert.ok(zoomed >= 12, `the zoom was in ${zoomed} of ${n}, so the sweep really covers it`);
});

test("by default a piece shorter than a second is not cut off: PAUSE_WORDS' 0.5 s pause stays in, with the override it is cut", () => {
  const build = (extra: object) =>
    buildFcpxml({
      eventName: "Raw",
      clips: [{ ...clip(), captionWords: PAUSE_WORDS }],
      project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", ...extra },
    });
  const pieces = (xml: string) => [...xml.matchAll(/<asset-clip ref="a1" offset=/g)].length;
  assert.equal(pieces(build({ minPieceSeconds: 0 })), 2, "raw geometry: two pieces");
  assert.equal(pieces(build({})), 1, "default: the 0.7 s piece joins its neighbour, pause kept");
});

test("cuts live inside ONE compound clip, and the project holds just that compound clip (Liam's own workflow)", () => {
  const xml = buildFcpxml({
    eventName: "Raw",
    clips: [{ ...clip(), captionWords: ZOOM_WORDS }],
    project: { ...PROJECT, captionStyle: CAPTION_STYLE, pauseSetting: "natural", minPieceSeconds: 0 },
  });
  const [media] = xml.match(/<media id="comp-cuts-a1"[\s\S]*?<\/media>/) ?? [];
  assert.ok(media, "a compound clip holds the cuts");
  assert.equal((media!.match(/<asset-clip ref="a1"/g) ?? []).length, 4, "all four cuts are inside it");
  assert.match(media!, /<param name="scale">/, "the zoom is inside it too");
  const [spine] = xml.match(/<project[\s\S]*?<\/project>/) ?? [];
  assert.equal((spine!.match(/<ref-clip\b/g) ?? []).length, 1, "the project holds one clip");
  assert.doesNotMatch(spine!, /<asset-clip\b/, "no loose cuts in the project");
});
