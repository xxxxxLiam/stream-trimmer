/**
 * File: bundleBinaries.test.ts
 * Path: scripts/bundleBinaries.test.ts
 * Description: Guards two real Mac v20.0.0 packaging bugs: the bgutil git clone cache shipping
 *   inside resources/bin (read-only pack files `xattr -dr` can't touch), and dangling
 *   node_modules/.bin CLI shims shipping inside the vendored pot-provider.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { minimatch } from "minimatch";

const require = createRequire(import.meta.url);
const {
  removeDanglingBin,
  keepVendoredPotProviderFile,
  pruneOnnxRuntimeNode,
}: {
  removeDanglingBin: (serverDir: string) => void;
  keepVendoredPotProviderFile: (absPath: string) => boolean;
  pruneOnnxRuntimeNode: (root?: string) => void;
} = require("./bundle-binaries.cjs");

const root = process.cwd();

function binFilter(): string[] {
  const pkg = JSON.parse(require("node:fs").readFileSync(path.join(root, "package.json"), "utf8"));
  const entry = pkg.build.extraResources.find((r: { from: string }) => r.from === "resources/bin");
  assert.ok(entry, "package.json build.extraResources must have a resources/bin entry");
  return entry.filter;
}

function isShipped(filter: string[], relPath: string): boolean {
  let shipped = false;
  for (const pattern of filter) {
    if (pattern.startsWith("!")) {
      if (minimatch(relPath, pattern.slice(1), { dot: true })) shipped = false;
    } else if (minimatch(relPath, pattern, { dot: true })) {
      shipped = true;
    }
  }
  return shipped;
}

test("resources/bin's extraResources filter excludes .cache, so a vendored bgutil git clone never ships", () => {
  const filter = binFilter();
  assert.equal(
    isShipped(filter, ".cache/bgutil-src/.git/objects/pack/pack-abc.pack"),
    false,
    "the bgutil clone's read-only git pack files must not be packaged — macOS xattr -dr fails on them",
  );
  assert.equal(isShipped(filter, ".cache/ffmpeg-darwin-arm64.gz"), false);
  // An ordinary bundled binary must still ship.
  assert.equal(isShipped(filter, "yt-dlp"), true, "a real bundled binary must still be packaged");
});

test("ffmpeg-static is a devDependency, so electron-builder's default production-dependency packaging never ships its 77MB bundled binary", () => {
  const pkg = JSON.parse(require("node:fs").readFileSync(path.join(root, "package.json"), "utf8"));
  assert.ok(!("ffmpeg-static" in (pkg.dependencies ?? {})), "ffmpeg-static must not be a production dependency");
  assert.ok("ffmpeg-static" in (pkg.devDependencies ?? {}), "ffmpeg-static must stay installed for dev/test (binaries.ts's dev fallback)");
});

test("removeDanglingBin deletes node_modules/.bin so a dangling shim never ships", () => {
  const serverDir = mkdtempSync(path.join(tmpdir(), "pot-provider-fixture-"));
  const binDir = path.join(serverDir, "node_modules", ".bin");
  mkdirSync(binDir, { recursive: true });
  // Simulate the real failure: a shim whose target package was removed by `npm prune --omit=dev`.
  symlinkSync(path.join(serverDir, "node_modules", "tldts", "bin", "cli.js"), path.join(binDir, "tldts"));
  try {
    removeDanglingBin(serverDir);
    assert.equal(existsSync(binDir), false, ".bin must be gone after removeDanglingBin");
  } finally {
    rmSync(serverDir, { recursive: true, force: true });
  }
});

test("keepVendoredPotProviderFile drops youtubei.js/bundle, .map, .d.ts and .md, keeps everything else including canvas", () => {
  const nm = path.join(root, "node_modules"); // a real, stable prefix; these paths need not exist
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "youtubei.js", "bundle", "browser.js")), false);
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "youtubei.js", "bundle")), false, "the bundle directory itself is dropped, so cpSync skips its whole subtree");
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "undici", "lib", "api.js.map")), false);
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "undici", "types", "api.d.ts")), false);
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "tldts-core", "README.md")), false);
  // Kept: the plain Node build youtubei.js's own code actually imports, canvas (left in until a
  // Mac check clears it), and any other ordinary runtime file.
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "youtubei.js", "dist", "index.js")), true);
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "canvas", "build", "Release", "canvas.node")), true);
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "canvas", "package.json")), true);
  assert.equal(keepVendoredPotProviderFile(path.join(nm, "tldts-core", "dist", "index.js")), true);
});

test("pruneOnnxRuntimeNode keeps only this build's own platform/arch binary, deleting the rest", () => {
  const fixtureRoot = mkdtempSync(path.join(tmpdir(), "onnxruntime-node-fixture-"));
  const napiDir = path.join(fixtureRoot, "bin", "napi-v6");
  const combos = [
    ["darwin", "arm64"],
    ["linux", "arm64"],
    ["linux", "x64"],
    ["win32", "arm64"],
    ["win32", "x64"],
  ];
  for (const [plat, a] of combos) {
    const dir = path.join(napiDir, plat, a);
    mkdirSync(dir, { recursive: true });
    require("node:fs").writeFileSync(path.join(dir, "onnxruntime_binding.node"), "fake binary");
  }
  try {
    pruneOnnxRuntimeNode(fixtureRoot);
    for (const [plat, a] of combos) {
      const stillThere = existsSync(path.join(napiDir, plat, a));
      const isCurrent = plat === process.platform && a === process.arch;
      assert.equal(stillThere, isCurrent, `${plat}/${a} should ${isCurrent ? "survive" : "be pruned"}`);
    }
  } finally {
    rmSync(fixtureRoot, { recursive: true, force: true });
  }
});

test("pruneOnnxRuntimeNode does nothing (no throw) when the napi-v6 dir doesn't exist", () => {
  const fixtureRoot = mkdtempSync(path.join(tmpdir(), "onnxruntime-node-missing-"));
  try {
    assert.doesNotThrow(() => pruneOnnxRuntimeNode(fixtureRoot));
  } finally {
    rmSync(fixtureRoot, { recursive: true, force: true });
  }
});
