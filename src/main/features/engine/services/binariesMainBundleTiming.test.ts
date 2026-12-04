/**
 * File: binariesMainBundleTiming.test.ts
 * Path: src/main/features/engine/services/binariesMainBundleTiming.test.ts
 * Description: Reproduces the real "ffmpeg isn't available" bug Liam hit on a packaged Mac build
 *   using auto-caption. In the real app, src/main/index.ts calls registerHandlers() (which
 *   statically imports binaries.ts, pulled in via src/main/ipc/*) BEFORE startBackend() sets
 *   process.env.ELECTRON_RESOURCES — so any consumer relying on the module-level consts
 *   (resolvedFfmpeg etc.) sees them frozen at null forever. The *Now() functions must stay
 *   correct no matter when ELECTRON_RESOURCES is set relative to this module's first import.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const here = path.dirname(new URL(import.meta.url).pathname);
const BINARIES = path.join(here, "binaries.ts");

function run(resourcesDir: string) {
  // Mirrors the real bundling bug: import the module with ELECTRON_RESOURCES still unset (as it
  // is when Electron's main bundle loads and registerHandlers() runs), THEN set the env var
  // (as startBackend() does moments later), THEN resolve.
  const code = `
    const before = await import(${JSON.stringify(BINARIES)});
    process.env.ELECTRON_RESOURCES = ${JSON.stringify(resourcesDir)};
    console.log(JSON.stringify({
      frozenConst: before.resolvedFfmpeg,
      freshCall: before.resolveFfmpegPathNow(),
    }));
    process.exit(0);
  `;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code], {
    cwd: path.resolve(here, "../../../../.."),
    encoding: "utf8",
    env: { ...process.env, ELECTRON_RESOURCES: "" },
  });
  const out = r.stdout.trim().split("\n").filter((l) => l.startsWith("{")).pop();
  return { info: out ? JSON.parse(out) : null, stderr: r.stderr };
}

test("resolveFfmpegPathNow() finds a packaged ffmpeg even when ELECTRON_RESOURCES was set AFTER this module was first imported", { skip: process.platform === "win32" }, () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "clipr-main-bundle-timing-"));
  const resourcesDir = path.join(root, "resources");
  const binDir = path.join(resourcesDir, "bin");
  fs.mkdirSync(binDir, { recursive: true });
  fs.writeFileSync(path.join(binDir, "ffmpeg"), "#!/bin/sh\necho fake ffmpeg\n", { mode: 0o755 });
  try {
    const { info, stderr } = run(resourcesDir);
    assert.ok(info, stderr);
    const packagedPath = path.join(binDir, "ffmpeg");
    // The module-level const is the known bug: it froze its answer before ELECTRON_RESOURCES
    // existed, so it never sees the real packaged binary no matter when the env var is set later
    // (it falls through to whatever dev fallback was available at that first, too-early moment).
    assert.notEqual(info.frozenConst, packagedPath, "resolvedFfmpeg must never see the packaged binary under this import order — this is the bug itself, not the fix");
    // The fresh-call resolver is the fix: it must find the real packaged binary regardless.
    assert.equal(info.freshCall, packagedPath, "resolveFfmpegPathNow() must resolve the real packaged ffmpeg regardless of when ELECTRON_RESOURCES was set relative to import");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
