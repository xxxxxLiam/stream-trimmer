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
import { spawnSync } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { minimatch } from "minimatch";

const require = createRequire(import.meta.url);
const {
  removeDanglingBin,
  keepVendoredPotProviderFile,
  pruneOnnxRuntimeNode,
  whisperCmakeArgs,
  WHISPER_MODELS,
  WHISPER_MODEL_SHA256,
}: {
  removeDanglingBin: (serverDir: string) => void;
  keepVendoredPotProviderFile: (absPath: string) => boolean;
  pruneOnnxRuntimeNode: (root?: string) => void;
  whisperCmakeArgs: () => string[];
  WHISPER_MODELS: Array<{ name: string; url: string; minBytes: number }>;
  WHISPER_MODEL_SHA256: Record<string, string | null>;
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

// -------- whisper-cli (word-timing brief, step 1) --------

test("whisperCmakeArgs turns on Metal only on darwin, never on linux/win32", () => {
  const args = whisperCmakeArgs();
  assert.ok(args.includes("-DBUILD_SHARED_LIBS=OFF"), "must build a single self-contained executable");
  assert.ok(args.includes("-DGGML_NATIVE=OFF"), "must not tune for the CI host's own CPU");
  const hasMetal = args.includes("-DGGML_METAL=ON");
  assert.equal(hasMetal, process.platform === "darwin", `-DGGML_METAL=ON should appear only on darwin (platform here: ${process.platform})`);
});

test("resources/models's extraResources filter excludes .cache, matching resources/bin's own pattern", () => {
  const pkg = JSON.parse(require("node:fs").readFileSync(path.join(root, "package.json"), "utf8"));
  const entry = pkg.build.extraResources.find((r: { from: string }) => r.from === "resources/models");
  assert.ok(entry, "package.json build.extraResources must have a resources/models entry");
  assert.ok(entry.filter.includes("!.cache") && entry.filter.includes("!.cache/**"), "resources/models/.cache (whisper model downloads) must never be packaged");
});

test("WHISPER_MODELS names the two real huggingface.co URLs read from whisper.cpp's own download-ggml-model.sh / download-vad-model.sh, not guessed ones", () => {
  const byName = Object.fromEntries(WHISPER_MODELS.map((m) => [m.name, m]));
  assert.equal(byName["ggml-base.en-q5_1.bin"]?.url, "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en-q5_1.bin");
  assert.equal(byName["ggml-silero-v5.1.2.bin"]?.url, "https://huggingface.co/ggml-org/whisper-vad/resolve/main/ggml-silero-v5.1.2.bin");
  // Both floors must reject an HTML error page (a few KB) while allowing the real file (tens of MB / ~1MB).
  for (const m of WHISPER_MODELS) assert.ok(m.minBytes > 50_000, `${m.name}'s minBytes floor is too low to catch a truncated/error-page download`);
});

test("WHISPER_MODEL_SHA256 has no invented pins — real values can only come from a run that actually downloaded the file, which this sandbox cannot do", () => {
  // This is a deliberate negative control on the PIN ITSELF, not just the code that checks it:
  // every value must be null (not pinned) until a trusted run with real network access records
  // the real hash here. A non-null value that was never actually measured would be worse than no
  // check at all — it would look like tamper protection while verifying nothing.
  for (const [name, hash] of Object.entries(WHISPER_MODEL_SHA256)) {
    assert.equal(hash, null, `${name} must stay unpinned until a real download from this exact URL has measured its hash`);
  }
});

test("a built whisper-cli actually transcribes end-to-end against whisper.cpp's own tiny test fixtures", async (t) => {
  const bin = path.join(root, "resources", "bin", process.platform === "win32" ? "whisper-cli.exe" : "whisper-cli");
  if (!existsSync(bin)) {
    return t.skip("resources/bin/whisper-cli not bundled in this run (npm run build:electron / --whisper-only not run here) — same skip pattern as a missing machine id in channelExportIsolation.test.ts");
  }
  const model = path.join(root, "scripts", "__fixtures__", "whisper", "for-tests-ggml-base.en.bin");
  const wav = path.join(root, "scripts", "__fixtures__", "whisper", "jfk.wav");
  const outBase = path.join(mkdtempSync(path.join(tmpdir(), "whisper-cli-fixture-")), "out");
  try {
    const res = spawnSync(bin, ["-m", model, "-f", wav, "--no-prints", "-otxt", "-of", outBase], { encoding: "utf8" });
    assert.equal(res.status, 0, `whisper-cli exited ${res.status}: ${res.stderr}`);
    // whisper.cpp's own "for-tests" models carry random weights, not real speech weights (see
    // their README) — this is a smoke test that the whole pipeline (dynamic linking, model load,
    // miniaudio WAV decode, inference, output writer) runs end to end, not a transcription-quality
    // check, so we assert the output file exists rather than asserting its text.
    assert.ok(existsSync(`${outBase}.txt`), "whisper-cli must produce its -otxt output file on success");
  } finally {
    rmSync(path.dirname(outBase), { recursive: true, force: true });
  }
});
