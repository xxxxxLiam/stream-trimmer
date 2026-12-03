/**
 * File: requestInput.test.ts
 * Path: src/main/features/engine/services/download/requestInput.test.ts
 * Description: resolveDownloadRequest resolves ranges and totals correctly, and carries the
 *   auto-edit phase 1 item 5 bake data through untouched when the caller sent it. Pure (no
 *   binaries gate), so it runs anywhere, including a cloud session with no yt-dlp/ffmpeg.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { downloadSchema } from "../../utils/schemas";
import { resolveDownloadRequest } from "./requestInput";

const V = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

function resolve(body: unknown) {
  const parsed = downloadSchema.parse(body);
  return resolveDownloadRequest(parsed);
}

test("a plain request (no autoEdit) resolves with autoEdit undefined — today's build", () => {
  const resolved = resolve({ url: V, start: 0, end: 3 });
  assert.equal(resolved.ok, true);
  assert.ok(resolved.ok);
  assert.equal(resolved.request.autoEdit, undefined);
});

test("a request carrying autoEdit's kept ranges and captions ASS is passed through untouched", () => {
  const autoEdit = { keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 3 }], captionsAss: "[Script Info]\n" };
  const resolved = resolve({ url: V, start: 0, end: 3, autoEdit });
  assert.equal(resolved.ok, true);
  assert.ok(resolved.ok);
  assert.deepEqual(resolved.request.autoEdit, autoEdit);
});

test("no range at all is refused with a plain-words error, not thrown", () => {
  const resolved = resolve({ url: V });
  assert.equal(resolved.ok, false);
  assert.ok(!resolved.ok);
  assert.equal(resolved.error, "Mark at least one segment to cut");
});
