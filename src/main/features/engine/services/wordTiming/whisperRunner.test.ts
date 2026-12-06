import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { runWhisperOnVideo } from "./whisperRunner";

const root = process.cwd();
const whisperBin = path.join(root, "resources", "bin", process.platform === "win32" ? "whisper-cli.exe" : "whisper-cli");
const model = path.join(root, "scripts", "__fixtures__", "whisper", "for-tests-ggml-base.en.bin");
const wav = path.join(root, "scripts", "__fixtures__", "whisper", "jfk.wav");

test("runWhisperOnVideo runs the real bundled whisper-cli end-to-end and returns an array (shape, not transcription quality)", async (t) => {
  if (!fs.existsSync(whisperBin) || !fs.existsSync(model) || !fs.existsSync(wav)) {
    return t.skip("whisper-cli / its test fixtures are not bundled in this run — same skip pattern as bundleBinaries.test.ts");
  }
  const workDir = mkdtempSync(path.join(tmpdir(), "whisper-runner-"));
  try {
    // whisper.cpp's own "for-tests" model carries random weights (see their README), so this is a
    // real end-to-end smoke test of ffmpeg extraction -> whisper-cli -> JSON parse, not a
    // transcription-quality check (the production model that would do real speech can't be
    // downloaded from this sandbox — see PR #370).
    const words = await runWhisperOnVideo(wav, workDir, { whisperBin, modelPath: model, vadModelPath: null });
    assert.ok(Array.isArray(words));
    for (const w of words) {
      assert.equal(typeof w.text, "string");
      assert.equal(typeof w.start, "number");
      assert.equal(typeof w.end, "number");
      assert.ok(w.end >= w.start);
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
});

test("no whisper deps bundled: throws a plain-words error rather than failing silently", async () => {
  await assert.rejects(() => runWhisperOnVideo("/no/such/file.wav", "/tmp/doesnt-matter", null), /word-timing engine isn't bundled/);
});

test("negative control: a whisper-cli that fails (bad model path) throws a plain-words error instead of returning an empty success", async (t) => {
  if (!fs.existsSync(whisperBin) || !fs.existsSync(wav)) {
    return t.skip("whisper-cli / its test fixtures are not bundled in this run");
  }
  const workDir = mkdtempSync(path.join(tmpdir(), "whisper-runner-fail-"));
  try {
    await assert.rejects(() => runWhisperOnVideo(wav, workDir, { whisperBin, modelPath: "/no/such/model.bin", vadModelPath: null }));
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
});

test("a multilingual model detects the language and has no English-only --dtw preset; the base model keeps both as before", async () => {
  const { whisperArgs } = await import("./whisperRunner");
  const large = whisperArgs("a.wav", "out", "/m/large.bin", null, true);
  assert.deepEqual(large.slice(large.indexOf("-l"), large.indexOf("-l") + 2), ["-l", "auto"]);
  assert.equal(large.includes("--dtw"), false);
  const base = whisperArgs("a.wav", "out", "/m/base.bin", null);
  assert.equal(base.includes("-l"), false, "the base model is English only");
  assert.deepEqual(base.slice(base.indexOf("--dtw"), base.indexOf("--dtw") + 2), ["--dtw", "base.en"]);
});

test("detectSilences asks the voice detector when one is bundled, and falls back to loudness when it fails", async (t) => {
  const { detectSilences } = await import("./whisperRunner");
  const { resolveFfmpegPathNow } = await import("../binaries");
  if (!resolveFfmpegPathNow()) return t.skip("no ffmpeg here");
  const dir = mkdtempSync(path.join(tmpdir(), "vad-"));
  try {
    const fixture = path.resolve(process.cwd(), "audit/fixtures/fixture.mp4");
    const wav = path.join(dir, "a.wav");
    const { extractAudioWav } = await import("./whisperRunner");
    await extractAudioWav(fixture, wav);
    const fake = path.join(dir, "vad.cjs");
    fs.writeFileSync(fake, '#!/usr/bin/env node\nconsole.log("Speech segment 0: start = 100.00, end = 200.00");\n');
    fs.chmodSync(fake, 0o755);
    const spans = await detectSilences(wav, { bin: fake, model: "m" });
    assert.deepEqual(spans[0], { start: 0, end: 1 }, "quiet before the one voice span");
    assert.ok(spans.length >= 2 && spans[1].start === 2, "and after it");
    const broken = path.join(dir, "broken.cjs");
    fs.writeFileSync(broken, "#!/usr/bin/env node\nprocess.exit(3);\n");
    fs.chmodSync(broken, 0o755);
    const fallback = await detectSilences(wav, { bin: broken, model: "m" });
    assert.ok(Array.isArray(fallback), "a failing detector falls back, never throws");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
