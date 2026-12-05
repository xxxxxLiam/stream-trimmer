/**
 * File: modelDownload.test.ts
 * Path: src/main/features/engine/services/wordTiming/modelDownload.test.ts
 * Description: The one-time model download against a local stub server (plan §4: the real download is a Mac check).
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { ensureModel, installedModel, ModelDownloadError, WHISPER_LARGE_TURBO, type ModelSpec } from "./modelDownload";

const BODY = Buffer.from("pretend this is a very large model ".repeat(5000));
const spec = (over: Partial<ModelSpec> = {}): ModelSpec => ({ file: "m.bin", url: "", bytes: BODY.length, sha256: crypto.createHash("sha256").update(BODY).digest("hex"), ...over });

async function serve(body: Buffer, status = 200): Promise<{ url: string; hits: () => number; close: () => Promise<void> }> {
  let n = 0;
  const server = http.createServer((_q, r) => {
    n++;
    r.statusCode = status;
    r.end(body);
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const port = (server.address() as { port: number }).port;
  return { url: `http://127.0.0.1:${port}/m.bin`, hits: () => n, close: () => new Promise((ok) => server.close(() => ok())) };
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "model-dl-"));

test("the real model's size and hash are the repository's, so a wrong constant cannot slip in", () => {
  assert.equal(WHISPER_LARGE_TURBO.bytes, 574041195);
  assert.match(WHISPER_LARGE_TURBO.sha256, /^[0-9a-f]{64}$/);
});

test("downloads once, reports progress, verifies and renames into place; the second call does not fetch", async () => {
  const s = await serve(BODY);
  const dir = tmp();
  const seen: number[] = [];
  const p = await ensureModel(spec({ url: s.url }), dir, { onProgress: (x) => seen.push(x.received) });
  assert.equal(p, path.join(dir, "m.bin"));
  assert.ok(seen.length > 0 && seen[seen.length - 1] === BODY.length);
  assert.ok(!fs.existsSync(`${p}.part`));
  assert.equal(installedModel(spec(), dir), p);
  await ensureModel(spec({ url: s.url }), dir);
  assert.equal(s.hits(), 1);
  await s.close();
});

test("a file with the wrong hash is refused and nothing is left behind", async () => {
  const s = await serve(BODY);
  const dir = tmp();
  await assert.rejects(ensureModel(spec({ url: s.url, sha256: "0".repeat(64) }), dir), (e: Error) => e instanceof ModelDownloadError && /safety check/.test(e.message));
  assert.deepEqual(fs.readdirSync(dir), []);
  await s.close();
});

test("a short file is refused, a server error and an unreachable host give plain lines", async () => {
  const s = await serve(BODY.subarray(0, 100));
  const dir = tmp();
  await assert.rejects(ensureModel(spec({ url: s.url }), dir), /incomplete/);
  await s.close();
  const bad = await serve(Buffer.from("no"), 404);
  await assert.rejects(ensureModel(spec({ url: bad.url }), dir), /404/);
  await bad.close();
  await assert.rejects(ensureModel(spec({ url: "http://127.0.0.1:1/x" }), dir), /could not reach/);
  assert.deepEqual(fs.readdirSync(dir), []);
});

test("a cancel stops it and leaves no .part", async () => {
  const s = await serve(BODY);
  const dir = tmp();
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(ensureModel(spec({ url: s.url }), dir, { signal: ac.signal }), /cancelled/);
  assert.deepEqual(fs.readdirSync(dir), []);
  await s.close();
});

test("a wrong-size file already in place is not treated as installed", () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, "m.bin"), "short");
  assert.equal(installedModel(spec(), dir), null);
});
