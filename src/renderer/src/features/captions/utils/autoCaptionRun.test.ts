import test from "node:test";
import assert from "node:assert/strict";
import { finishRun, needFolder, runPercent, startRun, stepLine, withStep } from "./autoCaptionRun";
import { folderStartAt, folderStartCampaign } from "../../../shared/utils/folderSetupRequest";

test("steps only move forward and unknown labels are ignored", () => {
  let r = startRun("/v/clip.mp4");
  assert.deepEqual(r, { phase: "running", fileName: "clip.mp4", step: 0 });
  r = withStep(r, "Adding captions");
  assert.equal((r as { step: number }).step, 2);
  assert.equal((withStep(r, "Timing words") as { step: number }).step, 2);
  assert.equal((withStep(r, "Cutting pauses") as { step: number }).step, 2);
});

test("finish: ok becomes done with the saved name, a failure keeps one sentence", () => {
  const r = startRun("/v/clip.mp4");
  assert.deepEqual(finishRun(r, { ok: true, outputPath: "/out/clip captioned.mp4" }), { phase: "done", fileName: "clip captioned.mp4", outputPath: "/out/clip captioned.mp4" });
  assert.deepEqual(finishRun(r, { ok: false, error: "No words." }), { phase: "failed", fileName: "clip.mp4", message: "No words." });
  assert.equal((finishRun(r, undefined) as { message: string }).message, "Auto-caption did not finish.");
  assert.equal(finishRun(needFolder("/v/a.mp4"), { ok: true, outputPath: "/x" }).phase, "needsFolder");
});

test("bar and step line", () => {
  assert.equal(stepLine(1), "Timing words · step 2 of 4");
  assert.ok(runPercent(0) < runPercent(3) && runPercent(3) < 100);
});

test("the Final Cut choice (mode) survives needsFolder -> running -> done, and is absent (not undefined) for an ordinary burn run", () => {
  const picked = needFolder("/v/a.mp4", "finalcut");
  assert.equal(picked.phase, "needsFolder");
  assert.equal((picked as { mode?: string }).mode, "finalcut");
  const running = startRun("/v/a.mp4", (picked as { mode?: "finalcut" }).mode);
  assert.equal((running as { mode?: string }).mode, "finalcut");
  const done = finishRun(running, { ok: true, outputPath: "/out/a.srt" });
  assert.deepEqual(done, { phase: "done", fileName: "a.srt", outputPath: "/out/a.srt", mode: "finalcut" });

  const ordinary = startRun("/v/a.mp4");
  assert.deepEqual(ordinary, { phase: "running", fileName: "a.mp4", step: 0 });
  assert.ok(!("mode" in ordinary), "an ordinary run must not carry a stray `mode: undefined` key");
});

test("folder start-at round trips", () => {
  assert.equal(folderStartCampaign(folderStartAt("c1")), "c1");
  assert.equal(folderStartCampaign("c1"), null);
});
