/**
 * File: requestInput.test.ts
 * Path: src/main/features/engine/services/download/requestInput.test.ts
 * Description: parseDownloadRequest resolves ranges and totals correctly, and carries the
 *   auto-edit phase 1 item 5 bake data through untouched when the caller sent it.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { type Request, type Response } from "express";
import { parseDownloadRequest } from "./requestInput";

const V = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

function fakeReq(body: unknown): Request {
  return { body, query: {} } as unknown as Request;
}

function fakeRes(): Response {
  return {
    status() {
      return this;
    },
    json() {
      return this;
    },
  } as unknown as Response;
}

test("a plain request (no autoEdit) resolves with autoEdit undefined — today's build", () => {
  const parsed = parseDownloadRequest(fakeReq({ url: V, start: 0, end: 3 }), fakeRes());
  assert.ok(parsed);
  assert.equal(parsed!.autoEdit, undefined);
});

test("a request carrying autoEdit's kept ranges and captions ASS is passed through untouched", () => {
  const autoEdit = { keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 3 }], captionsAss: "[Script Info]\n" };
  const parsed = parseDownloadRequest(fakeReq({ url: V, start: 0, end: 3, autoEdit }), fakeRes());
  assert.ok(parsed);
  assert.deepEqual(parsed!.autoEdit, autoEdit);
});
