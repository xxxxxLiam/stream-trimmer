/**
 * File: handoffRebuild.test.ts
 * Path: src/renderer/src/shared/utils/handoffRebuild.test.ts
 * Description: rebuildUncutClip re-downloads an auto-edited clip's plain joined file (no
 *   `autoEdit`) and copies it into the clips folder, returning null (never the baked path)
 *   on any failure.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { rebuildUncutClip } from "./handoffRebuild";
import type { SessionClip } from "./fcpxml";

const clip: SessionClip = {
  id: "clip-1",
  path: "/clips/clip-1.mp4",
  segments: [{ start: 10, end: 20 }],
  sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  autoEdited: true,
  format: "mp4",
  quality: "1080",
};

test("sends no autoEdit field and copies the engine's temp path into clipsDir", async () => {
  const requests: { url: string; body: any }[] = [];
  (globalThis as any).fetch = async (url: string, init: any) => {
    requests.push({ url, body: JSON.parse(init.body) });
    return { ok: true, json: async () => ({ path: "/engine-temp/job1/clip.mp4" }) };
  };
  const copies: { dirPath: string; files: string[] }[] = [];
  const copy = {
    copyFiles: async (p: { dirPath: string; files: string[] }) => {
      copies.push(p);
      return { ok: true, copied: ["/clips/clip.mp4"] };
    },
  };
  const result = await rebuildUncutClip(clip, copy, "/clips");
  assert.equal(result, "/clips/clip.mp4");
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].body.segments, [{ start: 10, end: 20 }]);
  assert.equal(requests[0].body.autoEdit, undefined, "never re-bakes the rebuild itself");
  assert.equal(requests[0].body.format, "mp4");
  assert.equal(requests[0].body.quality, "1080");
  assert.deepEqual(copies[0], { dirPath: "/clips", files: ["/engine-temp/job1/clip.mp4"] });
});

test("downloadSegments, when set, is sent instead of the unpadded segments", async () => {
  const withPadding: SessionClip = { ...clip, segments: [{ start: 12, end: 18 }], downloadSegments: [{ start: 7, end: 23 }] };
  let sent: any;
  (globalThis as any).fetch = async (_url: string, init: any) => {
    sent = JSON.parse(init.body);
    return { ok: true, json: async () => ({ path: "/engine-temp/job2/clip.mp4" }) };
  };
  const copy = { copyFiles: async () => ({ ok: true, copied: ["/clips/clip.mp4"] }) };
  await rebuildUncutClip(withPadding, copy, "/clips");
  assert.deepEqual(sent.segments, [{ start: 7, end: 23 }]);
});

test("the engine refusing the rebuild gives null, never the baked path", async () => {
  (globalThis as any).fetch = async () => ({ ok: false });
  const copy = { copyFiles: async () => ({ ok: true, copied: ["/clips/clip.mp4"] }) };
  const result = await rebuildUncutClip(clip, copy, "/clips");
  assert.equal(result, null);
});

test("a copy failure gives null even though the rebuild itself succeeded", async () => {
  (globalThis as any).fetch = async () => ({ ok: true, json: async () => ({ path: "/engine-temp/job3/clip.mp4" }) });
  const copy = { copyFiles: async () => ({ ok: false, error: "disk full" }) };
  const result = await rebuildUncutClip(clip, copy, "/clips");
  assert.equal(result, null);
});

test("no source url or segments gives null without touching the network", async () => {
  let called = false;
  (globalThis as any).fetch = async () => {
    called = true;
    return { ok: true, json: async () => ({ path: "/x" }) };
  };
  const copy = { copyFiles: async () => ({ ok: true, copied: ["/clips/clip.mp4"] }) };
  const noUrl: SessionClip = { ...clip, sourceUrl: undefined };
  assert.equal(await rebuildUncutClip(noUrl, copy, "/clips"), null);
  const noSegs: SessionClip = { ...clip, segments: [] };
  assert.equal(await rebuildUncutClip(noSegs, copy, "/clips"), null);
  assert.equal(called, false);
});
