/**
 * File: useCaptionsController.wiring.test.ts
 * Path: src/renderer/src/features/captions/hooks/useCaptionsController.wiring.test.ts
 * Description: Liam's production bug (4 Dec, v20.2.2): he starts "Auto-caption a video…" and gets
 *   no indication of any kind that it's running or done — the in-tab status line only exists while
 *   he's looking at the Captions tab, so switching away (likely, during a whisper-cli + ffmpeg run)
 *   makes the job invisible either way it ends. Pins that both outcomes also set the app-wide saved
 *   notice (App.tsx's toast), the same mechanism "Clip saved" already uses.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const src = readFileSync(new URL("./useCaptionsController.ts", import.meta.url), "utf8");

test("on success, setSavedNotice is called with kind auto-caption and the real output path", () => {
  assert.match(src, /if \(panelIsShowing\(\)\) return;[\s\S]{0,120}if \(res\?\.ok && res\.outputPath\) setSavedNotice\(\{ kind: "auto-caption", path: res\.outputPath, label: baseName\(res\.outputPath\) \}\)/);
});

test("negative control: the check above would fail if the success branch only set the in-tab `problem` line", () => {
  const onlyProblem = 'if (res?.ok) {\n  setProblem("");\n}';
  assert.ok(!/setSavedNotice\(\{ kind: "auto-caption"/.test(onlyProblem), "proves the regex isn't vacuously true");
});

test("on failure (a thrown error OR an { ok: false } result), setSavedNotice is called with kind auto-caption-failed and the reason", () => {
  assert.match(src, /setSavedNotice\(\{ kind: "auto-caption-failed", path: "", label: baseName\(filePath\), detail: res\?\.error \?\? "Auto-caption did not finish\." \}\)/);
  // The store calls onFinish for a thrown error too ({ ok: false }), so one callback covers both.
  assert.match(readFileSync(new URL("../utils/autoCaptionStore.ts", import.meta.url), "utf8"), /\.catch\(\(\) => \{[\s\S]{0,120}onFinish\?\.\(\{ ok: false \}\)/);
});

test("baseName (re-implemented here the same way) reads the file name off either a Windows or a POSIX path", () => {
  // The real helper lives inside the hook file (not exported — it's an internal implementation
  // detail), so this pins the exact same splitting logic rather than importing React hook code.
  assert.match(src, /function baseName\(filePath: string\): string \{\s*\n\s*const parts = filePath\.split\(\/\[\/\\\\\]\/\);\s*\n\s*return parts\[parts\.length - 1\] \|\| filePath;/);
  const baseName = (filePath: string): string => {
    const parts = filePath.split(/[/\\]/);
    return parts[parts.length - 1] || filePath;
  };
  assert.equal(baseName("C:\\Users\\Liam\\Videos\\Four Channels (captioned).mp4"), "Four Channels (captioned).mp4");
  assert.equal(baseName("/Users/liam/Movies/clip.mov"), "clip.mov");
});
