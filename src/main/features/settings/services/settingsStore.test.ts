/**
 * File: settingsStore.test.ts
 * Path: src/main/features/settings/services/settingsStore.test.ts
 * Description: Verifies saved settings survive a simulated app relaunch.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  createSettingsStore,
}: {
  createSettingsStore: (filePath: string) => {
    load: () => Record<string, unknown>;
    all: () => Record<string, unknown>;
    set: (key: string, value: unknown) => boolean;
    persist: () => boolean;
    onChange: (cb: (key: string, value: unknown) => void) => () => boolean;
  };
} = require("./settingsStore.ts");

function tempFile(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clipper-settings-"));
  return path.join(dir, "settings.json");
}

test("saved folders survive a relaunch", () => {
  const file = tempFile();

  const first = createSettingsStore(file);
  first.load();
  first.set("clipper.saveDirs", ["/Users/me/Clips", "/Users/me/Desktop"]);
  first.set("clipper.saveDir", "/Users/me/Clips");
  first.set("clipper.authSource", "app");
  first.persist(); // writes are coalesced; this is what "quit" does for whatever is still pending

  // Relaunch: a brand-new store reading the same file.
  const second = createSettingsStore(file);
  const restored = second.load();
  assert.deepEqual(restored["clipper.saveDirs"], [
    "/Users/me/Clips",
    "/Users/me/Desktop",
  ]);
  assert.equal(restored["clipper.saveDir"], "/Users/me/Clips");
  assert.equal(restored["clipper.authSource"], "app");
});

test("a fresh store never blanks keys it has not loaded", () => {
  const file = tempFile();
  const first = createSettingsStore(file);
  first.load();
  first.set("clipper.saveDirs", ["/Users/me/Clips"]);
  first.persist();

  // The startup-order bug: a store that writes before load() must not wipe
  // the keys already on disk.
  const racing = createSettingsStore(file);
  racing.set("clipper.cookieBrowser", "chrome");
  racing.persist();

  const after = createSettingsStore(file);
  const restored = after.load();
  assert.deepEqual(restored["clipper.saveDirs"], ["/Users/me/Clips"]);
  assert.equal(restored["clipper.cookieBrowser"], "chrome");
});

test("a removed key stays removed, and corrupt files do not throw", () => {
  const file = tempFile();
  const store = createSettingsStore(file);
  store.load();
  store.set("clipper.saveDir", "/tmp/a");
  store.set("clipper.saveDir", null);
  assert.equal(createSettingsStore(file).load()["clipper.saveDir"], undefined);

  fs.rmSync(`${file}.bak`, { force: true }); // with a good copy it would be restored (settingsSafety.test.ts)
  fs.writeFileSync(file, "{ not json");
  // Nothing of the person's comes back (only main's own bookkeeping keys).
  const loaded = createSettingsStore(file).load();
  assert.deepEqual(Object.keys(loaded).filter((k) => !/^clipper\.(settingsWritten|startFreshAnswered)$/.test(k)), []);
});

test("onChange hears each saved write, and stops when asked", () => {
  const store = createSettingsStore(tempFile());
  store.load();
  const heard: unknown[] = [];
  const stop = store.onChange((key, value) => heard.push([key, value]));
  store.set("clipper.autoUpdate", false);
  store.persist();
  stop();
  store.set("clipper.autoUpdate", true);
  store.persist();
  assert.deepEqual(heard, [["clipper.autoUpdate", false]]);
});

test("storage-efficiency item 5: a burst of sets is coalesced into one write, and every value survives after it", () => {
  const file = tempFile();
  const store = createSettingsStore(file);
  store.load();
  const origWriteSync = fs.writeSync;
  let writes = 0;
  (fs as any).writeSync = (...args: unknown[]) => {
    writes += 1;
    return (origWriteSync as any)(...args);
  };
  try {
    for (let i = 0; i < 50; i += 1) store.set(`clipper.burst${i}`, i);
    assert.equal(writes, 0, "nothing hits disk before the flush");
    store.persist(); // what both the debounce timer and quit call
    assert.equal(writes, 1, "one write for the whole burst");
  } finally {
    (fs as any).writeSync = origWriteSync;
  }
  const reloaded = createSettingsStore(file).load();
  for (let i = 0; i < 50; i += 1) assert.equal(reloaded[`clipper.burst${i}`], i, `clipper.burst${i}`);
});

test("storage-efficiency item 5: settings.json is written compact, not pretty-printed", () => {
  const file = tempFile();
  const store = createSettingsStore(file);
  store.load();
  store.set("clipper.saveDir", "/x");
  store.persist();
  const text = fs.readFileSync(file, "utf8");
  assert.ok(!text.includes("\n  "), "a pretty-printed file would indent with two spaces after a newline");
});

test("storage-efficiency item 5: only the newest 3 settings.json.corrupt-* backups are kept", () => {
  const file = tempFile();
  const first = createSettingsStore(file);
  first.load();
  first.set("clipper.saveDir", "/tmp/a");
  first.persist(); // a good .bak to restore from, so every corrupt load below finds something to keep

  for (let i = 0; i < 5; i += 1) {
    fs.writeFileSync(file, `{ not json, distinct ${i}`); // a different hash each time -> a new corrupt-* file
    createSettingsStore(file).load();
  }
  const dir = path.dirname(file);
  const corrupt = fs.readdirSync(dir).filter((n) => n.startsWith(`${path.basename(file)}.corrupt-`));
  assert.equal(corrupt.length, 3, "5 distinct corrupt copies were made; only the newest 3 should remain");
});
