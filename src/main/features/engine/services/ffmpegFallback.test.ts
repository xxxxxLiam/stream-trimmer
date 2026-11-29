/**
 * File: ffmpegFallback.test.ts
 * Path: src/main/features/engine/services/ffmpegFallback.test.ts
 * Description: ffmpeg-static is a dev-only fallback — the packaged app ships `resources/bin/ffmpeg`
 *   and must never need the ffmpeg-static package installed. These spawn a fresh process per
 *   scenario so each sees its own module-load-time resolution of resolvedFfmpeg.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const here = path.dirname(new URL(import.meta.url).pathname);
const REPO_ROOT = path.resolve(here, "../../../../..");
const BINARIES = path.join(here, "binaries.ts");

function run(env: Record<string, string | undefined>, binariesPath = BINARIES) {
  const code = `const m = await import(${JSON.stringify(binariesPath)}); console.log(JSON.stringify({ resolvedFfmpeg: m.resolvedFfmpeg, binariesOk: m.binariesOk }));`;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  const out = r.stdout.trim().split("\n").filter((l) => l.startsWith("{")).pop();
  return { info: out ? JSON.parse(out) : null, status: r.status, stderr: r.stderr };
}

/**
 * An isolated copy of binaries.ts + its one local import, with no node_modules of its own and no
 * `ffmpeg-static` anywhere above it on disk, so Node's own module resolution genuinely fails to
 * find it — without touching the real, shared node_modules/ffmpeg-static (other test files run
 * concurrently in their own processes and may be spawning the real binary at the same time).
 */
function isolatedBinariesWithNoFfmpegStatic(): { entry: string; cleanup: () => void } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "clipr-no-ffmpeg-static-"));
  fs.cpSync(here, root, { recursive: true, filter: (src) => !/\.test\.ts$/.test(src) });
  // Without this, Node treats the copy as CommonJS (no "type": "module" anywhere above it in
  // /tmp) and the dynamic import below sees only a single synthesized `default` export.
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ type: "module" }));
  // Only dargs, binaries.ts's one real dependency, resolves — ffmpeg-static is deliberately absent.
  fs.mkdirSync(path.join(root, "node_modules"));
  fs.symlinkSync(path.join(REPO_ROOT, "node_modules", "dargs"), path.join(root, "node_modules", "dargs"));
  return { entry: path.join(root, "binaries.ts"), cleanup: () => fs.rmSync(root, { recursive: true, force: true }) };
}

test("a packaged ffmpeg wins over the ffmpeg-static fallback", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "clipr-ffmpeg-"));
  const bin = path.join(root, "resources", "bin");
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, "ffmpeg"), "#!/bin/sh\n", { mode: 0o755 });
  const r = run({ ELECTRON_RESOURCES: path.join(root, "resources") });
  fs.rmSync(root, { recursive: true, force: true });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.info, r.stderr);
  assert.equal(r.info.resolvedFfmpeg, path.join(bin, "ffmpeg"));
});

test("with no packaged ffmpeg, the dev ffmpeg-static package is used when installed", () => {
  const r = run({ ELECTRON_RESOURCES: "" });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.info, r.stderr);
  assert.match(r.info.resolvedFfmpeg, /ffmpeg-static/);
});

test("a packaged build with no node_modules/ffmpeg-static still starts, with ffmpeg reported missing rather than a crash", () => {
  const iso = isolatedBinariesWithNoFfmpegStatic();
  let r;
  try {
    r = run({ ELECTRON_RESOURCES: "" }, iso.entry);
  } finally {
    iso.cleanup();
  }
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.info, r.stderr);
  assert.equal(r.info.resolvedFfmpeg, null);
  assert.equal(r.info.binariesOk, false);
});
