/**
 * File: EditorHandoff.test.ts
 * Path: src/renderer/src/features/handoff/components/EditorHandoff.test.ts
 * Description: The automatic "After cutting" path: its outcome is published (D-4), and the
 *   document it writes holds every clip cut this session rather than only the last (D-5).
 */
import assert from "node:assert/strict";
import test from "node:test";

type Write = { dirPath: string; filename: string; contents: string };
const writes: Write[] = [];
let libraryPresent = true;
const localStore = new Map<string, string>();
(globalThis as any).window = {
  electronAPI: {
    editor: {
      probe: async () => ({ ok: true, kind: "ffprobe", json: { streams: [{ codec_type: "video", width: 1080, height: 1920, avg_frame_rate: "30/1" }], format: { duration: "5" } } }),
      writeFcpxml: async (p: Write) => (writes.push(p), { ok: true, path: `${p.dirPath}/${p.filename}` }),
      openWith: async () => ({ ok: true }),
      pathExists: async () => ({ ok: true, exists: libraryPresent, isDirectory: true }),
      reveal: async () => ({ ok: true }),
      copyFiles: async () => ({ ok: true }),
      installed: async () => ({ ok: true }),
    },
  },
  localStorage: {
    getItem: (k: string) => (localStore.has(k) ? localStore.get(k)! : null),
    setItem: (k: string, v: string) => void localStore.set(k, v),
    removeItem: (k: string) => void localStore.delete(k),
  },
};

const mk = (id: string) => ({ id, path: `/c/${id}.mp4`, segments: [{ start: 0, end: 5 }] });
const ctx = (ids: string[], campaignId: string | null = "acme", campaignName = "Acme") => ({
  campaignId,
  campaignName,
  clipsDir: "/c",
  clips: ids.map(mk),
});

test("D-4: a failed automatic send is published with the same message as the panel's button", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  libraryPresent = false;
  const seen: string[] = [];
  const unsub = H.subscribeAfterCutting(() => seen.push(H.getAfterCuttingOutcome()!.outcome.message));
  const settings = { ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const, fcpLibrary: "/L/Gone.fcpbundle" };
  const out = await H.runAfterCutting(settings, ctx(["A-01"]));
  unsub();
  assert.equal(out?.ok, false);
  assert.match(H.getAfterCuttingOutcome()!.outcome.message, /There is no library at \/L\/Gone\.fcpbundle.*nothing was sent/);
  assert.equal(seen.length, 1, "subscribers are told");
  assert.equal(writes.length, 0, "fails closed");
  // "After cutting: Nothing" publishes nothing.
  H.resetSessionHandoff();
  await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS }, ctx(["A-02"]));
  assert.equal(H.getAfterCuttingOutcome(), null);
  libraryPresent = true;
});

const idsIn = (xml: string) => [...xml.matchAll(/<asset id="[^"]*" name="([^"]*)"/g)].map((m) => m[1]);
const eventsIn = (xml: string) => [...xml.matchAll(/<event name="([^"]*)"/g)].map((m) => m[1]);

test("D-5: each send is one document holding only that clip, never the earlier ones", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const on = { ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const };
  await H.runAfterCutting(on, ctx(["A-01"]));
  await H.runAfterCutting(on, ctx(["A-02"]));
  const out = await H.runAfterCutting(on, ctx(["A-03"]));
  assert.equal(out?.ok, true);
  assert.equal(writes.length, 3);
  assert.deepEqual(writes.map((w) => idsIn(w.contents)), [["A-01"], ["A-02"], ["A-03"]]);
  assert.equal(new Set(writes.map((w) => w.filename)).size, 3, "no send overwrites another's file");
});

test("D-5: clips from two videos of one campaign never land in each other's event", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const on = { ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const };
  await H.runAfterCutting(on, { ...ctx(["POD-01"]), sourceTitle: "Podcast 214" });
  await H.runAfterCutting(on, { ...ctx(["POD-02"]), sourceTitle: "Podcast 214" });
  await H.runAfterCutting(on, { ...ctx(["FND-01"]), sourceTitle: "Founder story" });
  assert.deepEqual(writes.map((w) => idsIn(w.contents)), [["POD-01"], ["POD-02"], ["FND-01"]]);
  assert.deepEqual(writes.map((w) => eventsIn(w.contents)), [["Export"], ["Export"], ["Export"]], "one campaign, one event");
  assert.match(writes[2].contents, /<keyword-collection name="Founder story"\/>/);
  assert.doesNotMatch(writes[2].contents, /Podcast 214/);
});

test("D-1: the event is the campaign's Event, falling back to Export", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const on = { ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const };
  await H.runAfterCutting({ ...on, mediaEvent: "Acme exports" }, { ...ctx(["A-01"]), sourceTitle: "Podcast 214" });
  await H.runAfterCutting(on, { ...ctx(["A-02"]), sourceTitle: "Podcast 214" });
  assert.deepEqual(writes.map((w) => eventsIn(w.contents)), [["Acme exports"], ["Export"]]);
});

test("D-3: a rejected handoff is published with the engine's reason and the clip it was for", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  const w = (globalThis as any).window.electronAPI.editor;
  const open = w.openWith;
  w.openWith = async () => ({ ok: false, error: "Final Cut Pro is not installed." });
  try {
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, ctx(["A-09"]));
    assert.equal(out?.ok, false);
    const answer = H.getAfterCuttingOutcome()!;
    assert.equal(answer.outcome.message, "Final Cut Pro is not installed.");
    assert.equal(answer.outcome.clipId, "A-09");
    assert.equal(answer.outcome.clipPath, "/c/A-09.mp4");
    assert.deepEqual(answer.ctx.clips.map((c) => c.id), ["A-09"], "kept so it can be sent to another editor");
    H.clearAfterCuttingOutcome();
    assert.equal(H.getAfterCuttingOutcome(), null);
  } finally {
    w.openWith = open;
  }
});

test("5d: an auto-edited clip is rebuilt (no autoEdit, same segments) and the rebuilt path is what gets sent, never the baked one", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const w = (globalThis as any).window.electronAPI.editor;
  const realCopyFiles = w.copyFiles;
  const realFetch = (globalThis as any).fetch;
  const requests: any[] = [];
  (globalThis as any).fetch = async (_url: string, init: any) => {
    requests.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({ path: "/engine-temp/job/clip.mp4" }) };
  };
  w.copyFiles = async (p: { dirPath: string; files: string[] }) => ({ ok: true, copied: [`${p.dirPath}/rebuilt.mp4`] });
  try {
    const autoEdited = {
      id: "A-20",
      path: "/c/A-20-baked.mp4",
      segments: [{ start: 0, end: 5 }],
      sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      autoEdited: true,
      format: "mp4",
      quality: "1080",
    };
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, {
      campaignId: "acme",
      campaignName: "Acme",
      clipsDir: "/c",
      clips: [autoEdited],
    });
    assert.equal(out?.ok, true);
    assert.equal(requests.length, 1, "rebuilds the clip once");
    assert.equal(requests[0].autoEdit, undefined, "the rebuild never re-bakes itself");
    assert.deepEqual(requests[0].segments, [{ start: 0, end: 5 }]);
    assert.ok(writes[0].contents.includes("/c/rebuilt.mp4"), "the FCPXML asset is the rebuilt file, not the baked one");
    assert.doesNotMatch(writes[0].contents, /A-20-baked\.mp4/);
  } finally {
    w.copyFiles = realCopyFiles;
    (globalThis as any).fetch = realFetch;
  }
});

test("5d: a clip that cannot be rebuilt is skipped with a reason, never sent as the baked file", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const realFetch = (globalThis as any).fetch;
  (globalThis as any).fetch = async () => ({ ok: false });
  try {
    const autoEdited = {
      id: "A-21",
      path: "/c/A-21-baked.mp4",
      segments: [{ start: 0, end: 5 }],
      sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      autoEdited: true,
    };
    const plain = { id: "A-22", path: "/c/A-22.mp4", segments: [{ start: 0, end: 5 }] };
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, {
      campaignId: "acme",
      campaignName: "Acme",
      clipsDir: "/c",
      clips: [autoEdited, plain],
    });
    assert.equal(out?.ok, true, "the plain clip still goes out");
    assert.deepEqual(idsIn(writes[0].contents), ["A-22"]);
    assert.equal(out?.skipped?.length, 1);
    assert.equal(out?.skipped?.[0].id, "A-21");
    assert.match(out?.skipped?.[0].reason ?? "", /rebuild/);
  } finally {
    (globalThis as any).fetch = realFetch;
  }
});

test("item 6: a vertical auto-edited clip asks for its crop track against the REBUILT file, and it lands in the FCPXML", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const w = (globalThis as any).window.electronAPI.editor;
  const realCopyFiles = w.copyFiles;
  const realFetch = (globalThis as any).fetch;
  (globalThis as any).fetch = async () => ({ ok: true, json: async () => ({ path: "/engine-temp/job/clip.mp4" }) });
  w.copyFiles = async (p: { dirPath: string; files: string[] }) => ({ ok: true, copied: [`${p.dirPath}/rebuilt.mp4`] });
  const seenFaceTrackArgs: unknown[] = [];
  w.faceTrack = async (p: { file: string; cropAspect: number }) => {
    seenFaceTrackArgs.push(p);
    return { ok: true, keyframes: [{ t: 0, x: 0.7, y: 0.5 }] };
  };
  try {
    const vertical = {
      id: "A-30",
      path: "/c/A-30-baked.mp4",
      segments: [{ start: 0, end: 5 }],
      sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      autoEdited: true,
      vertical: true,
      format: "mp4",
      quality: "1080",
    };
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, {
      campaignId: "acme",
      campaignName: "Acme",
      clipsDir: "/c",
      clips: [vertical],
    });
    assert.equal(out?.ok, true);
    assert.equal(seenFaceTrackArgs.length, 1);
    assert.equal((seenFaceTrackArgs[0] as { file: string }).file, "/c/rebuilt.mp4", "the crop track is run against the rebuilt file, not the baked one");
    assert.match(writes[0].contents, /<param name="position">/, "the crop keyframe landed in the FCPXML");
  } finally {
    w.copyFiles = realCopyFiles;
    delete w.faceTrack;
    (globalThis as any).fetch = realFetch;
  }
});

test("item 6: a vertical clip whose face track fails is still sent, just without a crop pan", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const w = (globalThis as any).window.electronAPI.editor;
  const realCopyFiles = w.copyFiles;
  const realFetch = (globalThis as any).fetch;
  (globalThis as any).fetch = async () => ({ ok: true, json: async () => ({ path: "/engine-temp/job/clip.mp4" }) });
  w.copyFiles = async (p: { dirPath: string; files: string[] }) => ({ ok: true, copied: [`${p.dirPath}/rebuilt.mp4`] });
  w.faceTrack = async () => ({ ok: false, error: "ffmpeg could not be found" });
  try {
    const vertical = {
      id: "A-31",
      path: "/c/A-31-baked.mp4",
      segments: [{ start: 0, end: 5 }],
      sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      autoEdited: true,
      vertical: true,
      format: "mp4",
      quality: "1080",
    };
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, {
      campaignId: "acme",
      campaignName: "Acme",
      clipsDir: "/c",
      clips: [vertical],
    });
    assert.equal(out?.ok, true, "the clip is still sent");
    assert.equal(out?.skipped?.length ?? 0, 0);
    assert.doesNotMatch(writes[0].contents, /<param name="position">/);
  } finally {
    w.copyFiles = realCopyFiles;
    delete w.faceTrack;
    (globalThis as any).fetch = realFetch;
  }
});

test("item 6: a clip cut straight to Final Cut (never baked, so autoEdited is false) still gets its crop track, against its own file, no rebuild", async () => {
  // Bug report (Liam, v20.1.0): a clip cut with destination = Final Cut Pro from the start never
  // had the engine bake anything, so `autoEdited` is false — but the crop track was previously
  // only ever computed inside the `autoEdited` (rebuild) branch, so vertical crop silently never
  // ran for this clip even with the campaign's vertical setting on.
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const w = (globalThis as any).window.electronAPI.editor;
  const realCopyFiles = w.copyFiles;
  const realFetch = (globalThis as any).fetch;
  const requests: any[] = [];
  (globalThis as any).fetch = async (_url: string, init: any) => {
    requests.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({ path: "/engine-temp/job/clip.mp4" }) };
  };
  w.copyFiles = async () => ({ ok: true, copied: ["/c/rebuilt.mp4"] });
  const seenFaceTrackArgs: unknown[] = [];
  w.faceTrack = async (p: { file: string; cropAspect: number }) => {
    seenFaceTrackArgs.push(p);
    return { ok: true, keyframes: [{ t: 0, x: 0.3, y: 0.5 }] };
  };
  try {
    const vertical = {
      id: "A-32",
      path: "/c/A-32.mp4",
      segments: [{ start: 0, end: 5 }],
      sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      vertical: true,
      // autoEdited deliberately absent: the engine never baked this clip.
    };
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, {
      campaignId: "acme",
      campaignName: "Acme",
      clipsDir: "/c",
      clips: [vertical],
    });
    assert.equal(out?.ok, true);
    assert.equal(requests.length, 0, "no rebuild: the clip was never baked, so its own path is already the plain file");
    assert.equal(seenFaceTrackArgs.length, 1);
    assert.equal((seenFaceTrackArgs[0] as { file: string }).file, "/c/A-32.mp4", "the crop track runs against the clip's own file, not a rebuilt one");
    assert.match(writes[0].contents, /<param name="position">/, "the crop keyframe landed in the FCPXML");
  } finally {
    w.copyFiles = realCopyFiles;
    delete w.faceTrack;
    (globalThis as any).fetch = realFetch;
  }
});

test("CD2-1: an automatic outcome is tagged with the campaign it ran for", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  const on = { ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const };
  await H.runAfterCutting(on, ctx(["AAA-01"], "client-a", "Client A"));
  assert.equal(H.getAfterCuttingOutcome()?.campaignId, "client-a");
});

test("languages: the original and its dubs go out as ONE document and ONE send to Final Cut", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const sends: unknown[] = [];
  const w = (globalThis as any).window.electronAPI.editor;
  const open = w.openWith;
  w.openWith = async (a: unknown) => (sends.push(a), { ok: true });
  const settings = { ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const };
  const c = { ...ctx([]), clips: [mk("Hook"), { ...mk("Hook ES"), parentId: "Hook" }] };
  await H.runAfterCutting(settings, c as any);
  w.openWith = open;
  assert.equal(writes.length, 1, "one file written");
  assert.equal(sends.length, 1, "Final Cut is sent to once");
  assert.equal(idsIn(writes[0].contents).length, 2, "both languages are in it");
});

test("Resolve: Clip writes one timeline file with the clip and its languages, opens Resolve with it, and says how to import", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const opened: any[] = [];
  const w = (globalThis as any).window.electronAPI.editor;
  const open = w.openWith;
  w.openWith = async (a: unknown) => (opened.push(a), { ok: true, shown: true });
  const settings = { ...DEFAULT_EDITOR_SETTINGS, openIn: "resolve" as const };
  const c = { ...ctx([]), clips: [mk("Hook"), { ...mk("Hook ES"), parentId: "Hook" }] };
  const out = await H.runAfterCutting(settings, c as any);
  w.openWith = open;
  assert.equal(writes.length, 1, "one timeline file");
  assert.equal((writes[0].contents.match(/<project /g) ?? []).length, 1, "one timeline for the clip, its language inside");
  assert.equal(opened.length, 1);
  assert.equal(opened[0].app, "resolve");
  assert.match(opened[0].file, /\.fcpxml$/, "Resolve is given the timeline file, not the mp4");
  assert.match(out!.message, /File > Import > Timeline/);
});

// ---- projectOptions: the campaign's own caption style and limits ----

async function captionStyleFixture() {
  const { parseCaptionStyle } = await import("../../../../../common/utils/captionLook");
  const { captionSampleExport } = await import("../../../../../common/utils/captionLook.fixture");
  const parsed = parseCaptionStyle(captionSampleExport());
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.style;
}

test("projectOptions: a campaign with Captions on and a style chosen gets the style and limits", async () => {
  const { projectOptions } = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  const style = await captionStyleFixture();
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true, captionStyleId: "c-1", captionChars: 20, captionWords: 2 }]));
  localStore.set("clipper.captionStyles", JSON.stringify([{ id: "c-1", name: "Glow", style, addedAt: 1 }]));
  const project = projectOptions(DEFAULT_EDITOR_SETTINGS, { campaignId: "acme", campaignName: "Acme" });
  assert.deepEqual(project?.captionStyle, style);
  assert.equal(project?.captionMaxChars, 20);
  assert.equal(project?.captionMaxWords, 2);
  localStore.delete("clipper.campaigns");
  localStore.delete("clipper.captionStyles");
});

test("projectOptions: Captions off leaves the caption fields unset even with a style chosen", async () => {
  const { projectOptions } = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  const style = await captionStyleFixture();
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: false, captionStyleId: "c-1" }]));
  localStore.set("clipper.captionStyles", JSON.stringify([{ id: "c-1", name: "Glow", style, addedAt: 1 }]));
  const project = projectOptions(DEFAULT_EDITOR_SETTINGS, { campaignId: "acme", campaignName: "Acme" });
  assert.equal(project?.captionStyle, undefined);
  assert.equal(project?.captionMaxChars, undefined);
  assert.equal(project?.captionMaxWords, undefined);
  localStore.delete("clipper.campaigns");
  localStore.delete("clipper.captionStyles");
});

test("projectOptions: Captions on but no style chosen yet (or a removed style) gets the built-in Glow Caption", async () => {
  const { projectOptions } = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true }]));
  localStore.set("clipper.captionStyles", JSON.stringify([]));
  let project = projectOptions(DEFAULT_EDITOR_SETTINGS, { campaignId: "acme", campaignName: "Acme" });
  assert.match(project?.captionStyle?.effect ?? "", /Glow Caption/, "no style chosen means Clipr's own Glow Caption, the same default the burn-in uses");

  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true, captionStyleId: "gone" }]));
  project = projectOptions(DEFAULT_EDITOR_SETTINGS, { campaignId: "acme", campaignName: "Acme" });
  assert.match(project?.captionStyle?.effect ?? "", /Glow Caption/, "a style id that no longer exists falls back to Glow Caption too");
  localStore.delete("clipper.campaigns");
  localStore.delete("clipper.captionStyles");
});

test("projectOptions: the campaign's pause setting and Zooms switch reach the project", async () => {
  const { projectOptions } = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", pauseSetting: "natural", zoomsOn: true }]));
  let project = projectOptions(DEFAULT_EDITOR_SETTINGS, { campaignId: "acme", campaignName: "Acme" });
  assert.equal(project?.pauseSetting, "natural");
  assert.notEqual(project?.zooms, false);
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", pauseSetting: "tight" }]));
  project = projectOptions(DEFAULT_EDITOR_SETTINGS, { campaignId: "acme", campaignName: "Acme" });
  assert.equal(project?.pauseSetting, "tight");
  assert.equal(project?.zooms, false, "Zooms off in the campaign means no punch-in even with pause cuts on");
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme" }]));
  project = projectOptions(DEFAULT_EDITOR_SETTINGS, { campaignId: "acme", campaignName: "Acme" });
  assert.equal(project?.pauseSetting, undefined);
  localStore.delete("clipper.campaigns");
});

const WORDS = [
  { text: "hello", start: 0, end: 0.5 },
  { text: "there", start: 0.5, end: 1 },
  { text: "general", start: 3, end: 3.5 },
  { text: "kenobi", start: 3.5, end: 4 },
];

test("Final Cut path: a clip with no word timing of its own is timed with whisper on its own file, and gets pause cuts and Glow captions (no zoom on a clip this short)", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true, pauseSetting: "natural", zoomsOn: true }]));
  const w = (globalThis as any).window.electronAPI.editor;
  const seen: string[] = [];
  w.wordTiming = async (p: { file: string }) => (seen.push(p.file), { ok: true, words: WORDS });
  try {
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, ctx(["W-01"]));
    assert.equal(out?.ok, true);
    assert.deepEqual(seen, ["/c/W-01.mp4"]);
    const xml = writes[0].contents;
    assert.equal([...xml.matchAll(/<asset-clip ref="a1"/g)].length >= 2, true, "the 2s silence is cut into separate pieces");
    assert.match(xml, /<title ref="cfx1"/);
    assert.match(xml, /Glow Caption/);
    assert.doesNotMatch(xml, /<param name="scale">/, "a short clip is not zoomed: the picture holds for 6 s before it may change");
    // The real document, checked against Apple's DTD (what Final Cut itself does on import).
    const { spawnSync } = await import("node:child_process");
    const { mkdtempSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    if (spawnSync("xmllint", ["--version"]).status === 0) {
      const f = join(mkdtempSync(join(tmpdir(), "handoff-")), "t.fcpxml");
      writeFileSync(f, xml);
      const dtd = new URL("../../../shared/utils/fixtures/fcpxml-1.10.dtd", import.meta.url).pathname;
      const r = spawnSync("xmllint", ["--noout", "--dtdvalid", dtd, f], { encoding: "utf8" });
      assert.equal(r.status, 0, r.stderr);
    }
  } finally {
    delete w.wordTiming;
    localStore.delete("clipper.campaigns");
  }
});

test("Final Cut path: whisper is not asked when nothing needs words", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  const w = (globalThis as any).window.electronAPI.editor;
  let calls = 0;
  w.wordTiming = async () => (calls++, { ok: true, words: WORDS });
  try {
    localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true, pauseSetting: "natural" }]));
    H.resetSessionHandoff();
    localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme" }]));
    H.resetSessionHandoff();
    await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, ctx(["W-03"]));
    assert.equal(calls, 0, "the campaign has captions, pause cuts and zooms all off");
  } finally {
    delete w.wordTiming;
    localStore.delete("clipper.campaigns");
  }
});

test("Final Cut path: if whisper fails the clip is still sent, just without the timed edits", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true, pauseSetting: "natural" }]));
  const w = (globalThis as any).window.electronAPI.editor;
  w.wordTiming = async () => ({ ok: false, error: "nope" });
  try {
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, ctx(["W-04"]));
    assert.equal(out?.ok, true);
    assert.doesNotMatch(writes[0].contents, /<title ref="cfx1"/);
  } finally {
    delete w.wordTiming;
    localStore.delete("clipper.campaigns");
  }
});

test("face tracking gets the clip's words (so the crop can follow whoever speaks), and a failure is said in the outcome instead of silently dropped", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  const w = (globalThis as any).window.electronAPI.editor;
  const seen: { words?: unknown[] }[] = [];
  try {
    w.faceTrack = async (p: { words?: unknown[] }) => (seen.push(p), { ok: true, keyframes: [{ t: 0, x: 0.6, y: 0.5 }] });
    H.resetSessionHandoff();
    await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, { ...ctx(["F-01"]), clips: [{ ...mk("F-01"), vertical: true, captionWords: WORDS }] });
    assert.equal(seen.length, 1);
    assert.deepEqual(seen[0].words, WORDS);

    w.faceTrack = async () => ({ ok: false, error: "ffmpeg isn't available." });
    H.resetSessionHandoff();
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, { ...ctx(["F-02"]), clips: [{ ...mk("F-02"), vertical: true }] });
    assert.equal(out?.ok, true, "still sent");
    assert.match(out!.message, /Face tracking did not run: ffmpeg isn't available\./);
  } finally {
    delete w.faceTrack;
  }
});

test("Final Cut path: YouTube's back-to-back word times hide real pauses, so whisper times the clip anyway and the pause is cut, keeping YouTube's spelling", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true, pauseSetting: "natural" }]));
  // Like Liam's Zuhd Ship file: each YouTube word "ends" where the next starts, so no gap shows.
  const youtube = [
    { text: ">>", start: 0, end: 0.1 },
    { text: "Zuhd", start: 0.1, end: 0.5 },
    { text: "means", start: 0.5, end: 2.6 },
    { text: "leaving", start: 2.6, end: 3.1 },
    { text: "everything", start: 3.1, end: 4 },
  ];
  const whisper = [
    { text: "zood", start: 0.1, end: 0.5 },
    { text: "means", start: 0.5, end: 0.9 },
    { text: "leaving", start: 2.6, end: 3.1 },
    { text: "everything", start: 3.1, end: 4 },
  ];
  const w = (globalThis as any).window.electronAPI.editor;
  let calls = 0;
  w.wordTiming = async () => (calls++, { ok: true, words: whisper });
  try {
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, { ...ctx(["W-05"]), clips: [{ ...mk("W-05"), captionWords: youtube }] });
    assert.equal(out?.ok, true);
    assert.equal(calls, 1, "whisper runs even though YouTube gave words");
    const xml = writes[0].contents;
    assert.equal([...xml.matchAll(/<asset-clip ref="a1"/g)].length, 3, "one in the event plus two pieces: the 1.7s silence after 'means' is cut");
    assert.match(xml, /Zuhd/, "YouTube's spelling is kept");
    assert.doesNotMatch(xml, /zood|&gt;&gt;/);
  } finally {
    delete w.wordTiming;
    localStore.delete("clipper.campaigns");
  }
});

// ---- script cuts through the real hand-off (plans/script-cut-plan.md step 4) -------------------

/** Words said back to back at 0.4s a word from `at`. */
const talk = (text: string, at: number) => text.split(" ").map((t, i) => ({ text: t, start: at + i * 0.4, end: at + i * 0.4 + 0.3 }));
const piecesOf = (xml: string) => [...xml.matchAll(/<asset-clip ref="a1" offset="([^"]+)"[^>]*start="([^"]+)" duration="([^"]+)"/g)].map((m) => [m[1], m[2], m[3]]);
const dtdProblem = async (xml: string) => {
  const { spawnSync } = await import("node:child_process");
  const { mkdtempSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  if (spawnSync("xmllint", ["--version"]).status !== 0) return "";
  const f = join(mkdtempSync(join(tmpdir(), "script-")), "t.fcpxml");
  writeFileSync(f, xml);
  const dtd = new URL("../../../shared/utils/fixtures/fcpxml-1.10.dtd", import.meta.url).pathname;
  const r = spawnSync("xmllint", ["--noout", "--dtdvalid", dtd, f], { encoding: "utf8" });
  return r.status === 0 ? "" : r.stderr;
};
/** The fake bridge's probe says every file is 5s; a longer file for tests whose talk runs past that. */
const longProbe = (w: any, seconds = 12) => {
  const real = w.probe;
  w.probe = async () => ({ ok: true, kind: "ffprobe", json: { streams: [{ codec_type: "video", width: 1080, height: 1920, avg_frame_rate: "30/1" }], format: { duration: String(seconds) } } });
  return () => void (w.probe = real);
};
const scriptedClip = (id: string, sections: { spanStart: number; spanEnd: number; script: string }[], extra: object = {}) => ({ ...mk(id), scriptSections: sections, ...extra });

test("script cuts: a clip with a script is timed with whisper (even though YouTube gave words), cut to the script's words, captioned in the script's spelling, and the file is DTD-valid", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true }]));
  // what was said: an aside, then the script's line, then more talk. 0..: "um let me think" (aside), then the line, then "right moving on".
  const heard = [...talk("um let me think", 0.2), ...talk("Zood means leaving the world", 2.5), ...talk("right moving on", 6)];
  const w = (globalThis as any).window.electronAPI.editor;
  let timedFile = "";
  w.wordTiming = async (p: { file: string }) => ((timedFile = p.file), { ok: true, words: heard });
  try {
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, {
      ...ctx(["S-01"]),
      clips: [scriptedClip("S-01", [{ spanStart: 0, spanEnd: 8, script: "Zuhd means leaving the world" }], { captionWords: [{ text: "ignored", start: 0, end: 1 }] })],
    });
    assert.equal(out?.ok, true);
    assert.equal(timedFile, "/c/S-01.mp4", "whisper ran on the plain file even though the clip had YouTube words");
    const xml = writes[0].contents;
    const pieces = piecesOf(xml);
    assert.equal(pieces.length, 1, "one piece: the script's words, nothing else");
    const f = { num: 30, den: 1 };
    const { formatTime, secondsToFrames } = await import("../../../shared/utils/fcpxml");
    assert.equal(pieces[0][1], formatTime(secondsToFrames(2.5 - 0.15, f), f), "starts 0.15s before the first script word");
    const shown = [...xml.matchAll(/<text>([\s\S]*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
    assert.ok(shown.includes("Zuhd means"), `captions use the script's own spelling: ${shown.join(" | ")}`);
    assert.doesNotMatch(xml, /Zood|ignored|um let me think|right moving on|&gt;&gt;/);
    assert.equal(await dtdProblem(xml), "");
  } finally {
    delete w.wordTiming;
    localStore.delete("clipper.campaigns");
  }
});

test("script cuts: an unheard script word becomes a Check marker; a section under 90% is kept whole with a marker and a plain line naming it", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true }]));
  const heard = [...talk("one two three four five six seven eight nine eleven", 0.2), ...talk("something else entirely today", 6)];
  const w = (globalThis as any).window.electronAPI.editor;
  w.wordTiming = async () => ({ ok: true, words: heard });
  const restoreProbe = longProbe(w);
  try {
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, {
      ...ctx(["S-02"]),
      clips: [
        scriptedClip("S-02", [
          { spanStart: 0, spanEnd: 5.5, script: "one two three four five six seven eight nine ten eleven" },
          { spanStart: 5.5, spanEnd: 8, script: "the script nobody read out loud at all" },
        ]),
      ],
    });
    assert.equal(out?.ok, true);
    const xml = writes[0].contents;
    assert.match(xml, /value="Check: &apos;ten&apos; not heard"/);
    assert.match(xml, /value="Script didn&apos;t match here"/);
    assert.match(out!.message, /S-02, section 2: the script did not match what was said, so it was kept whole\./);
    assert.doesNotMatch(out!.message, /section 1/);
    assert.equal(await dtdProblem(xml), "");
  } finally {
    restoreProbe();
    delete w.wordTiming;
    localStore.delete("clipper.campaigns");
  }
});

test("script cuts: when whisper fails the clip is still sent, uncut, and the message says the script was not used", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  H.resetSessionHandoff();
  writes.length = 0;
  const w = (globalThis as any).window.electronAPI.editor;
  w.wordTiming = async () => ({ ok: false, error: "The word-timing model is not installed." });
  try {
    const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, { ...ctx(["S-03"]), clips: [scriptedClip("S-03", [{ spanStart: 0, spanEnd: 5, script: "anything" }])] });
    assert.equal(out?.ok, true);
    const whole = piecesOf(writes[0].contents);
    assert.equal(whole.length, 1, "no cut: one whole clip");
    assert.equal(whole[0][1], "0s");
    assert.match(out!.message, /S-03: the script was not used \(The word-timing model is not installed\.\), so it was sent uncut\./);
  } finally {
    delete w.wordTiming;
  }
});

test("script cuts: the campaign's Zooms switch still decides zooms on a scripted cut, even with pause cuts off", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  const w = (globalThis as any).window.electronAPI.editor;
  // The first line runs 6.4 s and ends a sentence, so the cut after it is where the calm rule changes the picture.
  const first = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen done.";
  const heard = [...talk(first, 0.2), ...talk("um aside here", 7.5), ...talk("second line of the talk", 9)];
  w.wordTiming = async () => ({ ok: true, words: heard });
  const restoreProbe = longProbe(w, 12);
  const section = [{ spanStart: 0, spanEnd: 12, script: `${first} second line of the talk` }];
  try {
    for (const [zoomsOn, expect] of [[true, true], [false, false]] as const) {
      H.resetSessionHandoff();
      writes.length = 0;
      localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", zoomsOn }]));
      await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, { ...ctx(["S-04"]), clips: [scriptedClip("S-04", section)] });
      assert.equal(piecesOf(writes[0].contents).length, 2, "the aside is cut out: two pieces");
      assert.equal(/<param name="scale">/.test(writes[0].contents), expect, `zoomsOn=${zoomsOn}`);
    }
  } finally {
    restoreProbe();
    delete w.wordTiming;
    localStore.delete("clipper.campaigns");
  }
});

test("style extras: the speakers the face track found colour the captions (and a clip's hook no longer makes a box)", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  const w = (globalThis as any).window.electronAPI.editor;
  localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true, pauseSetting: "natural", verticalOn: true }]));
  w.wordTiming = async () => ({ ok: true, words: WORDS });
  try {
    for (const withSpeakers of [true, false]) {
      H.resetSessionHandoff();
      writes.length = 0;
      w.faceTrack = async () => ({
        ok: true,
        keyframes: [{ t: 0, x: 0.5, y: 0.5 }],
        ...(withSpeakers ? { speakers: [{ start: 0, end: 2, role: "interviewer" }, { start: 2, end: 9, role: "guest" }] } : {}),
      });
      const c = { ...ctx(["W-09"]), clips: [{ ...mk("W-09"), vertical: true, hook: "He gave up everything" }] };
      await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, c);
      const xml = writes[0].contents;
      assert.doesNotMatch(xml, /He gave up everything/, "the hook is removed from the export");
      assert.doesNotMatch(xml, /backgroundColor="1 1 1 1"/);
      assert.equal(/fontColor="1 0\.55 0 1"/.test(xml), withSpeakers, "orange interviewer captions only when speakers were found");
    }
  } finally {
    delete w.wordTiming;
    delete w.faceTrack;
    localStore.delete("clipper.campaigns");
  }
});

test("master switch off: every toggle on and a script on the clip, yet the export is the plain clip (no compound clip, no cuts, no captions, no markers, whisper and face track never run)", async () => {
  const H = await import("./EditorHandoff");
  const { DEFAULT_EDITOR_SETTINGS } = await import("../../../shared/utils/fcpxml");
  const w = (globalThis as any).window.electronAPI.editor;
  const heard = [...talk("um let me think", 0.2), ...talk("Zood means leaving the world", 2.5), ...talk("right moving on", 6)];
  const run = async (autoEditOff: boolean) => {
    H.resetSessionHandoff();
    writes.length = 0;
    localStore.set("clipper.campaigns", JSON.stringify([{ id: "acme", name: "Acme", captionsOn: true, pauseSetting: "tight", zoomsOn: true, verticalOn: true, ...(autoEditOff ? { autoEditOff: true } : {}) }]));
    const calls: string[] = [];
    w.wordTiming = async () => (calls.push("whisper"), { ok: true, words: heard });
    w.faceTrack = async () => (calls.push("face"), { ok: true, keyframes: [{ t: 0, x: 0.5, y: 0.5 }] });
    const restoreProbe = longProbe(w);
    try {
      const out = await H.runAfterCutting({ ...DEFAULT_EDITOR_SETTINGS, afterCutting: "finalcut" as const }, {
        ...ctx(["S-09"]),
        clips: [scriptedClip("S-09", [{ spanStart: 0, spanEnd: 8, script: "Zuhd means leaving the world" }], { vertical: true, captionWords: heard, markers: [{ at: 1, text: "x" }], keptRanges: [{ start: 2, end: 4 }] })],
      });
      assert.equal(out?.ok, true);
      return { xml: writes[0].contents as string, calls };
    } finally {
      restoreProbe();
      delete w.wordTiming;
      delete w.faceTrack;
      localStore.delete("clipper.campaigns");
    }
  };
  const off = await run(true);
  assert.deepEqual(off.calls, [], "no whisper, no face track");
  assert.doesNotMatch(off.xml, /comp-cuts|<media id=|<title\b|<marker\b|keyframeAnimation/);
  assert.equal(piecesOf(off.xml).length, 1, "one whole clip");
  assert.equal(piecesOf(off.xml)[0][1], "0s");
  // negative control: the same campaign with the switch left on is edited
  const on = await run(false);
  assert.ok(on.calls.includes("whisper"));
  assert.match(on.xml, /comp-cuts/);
});
