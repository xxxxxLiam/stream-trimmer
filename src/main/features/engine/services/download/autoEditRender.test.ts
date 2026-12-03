/**
 * File: autoEditRender.test.ts
 * Path: src/main/features/engine/services/download/autoEditRender.test.ts
 * Description: Tests for the auto-edit phase 1 second render pass (item 5): cutting pauses
 *   out of the finished clip's own bytes and burning in captions, against a fake ffmpeg.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { renderAutoEdit } from "./autoEditRender";
import type { JoinDeps } from "../segments";

function harness(opts: { trimCode?: number; joinCode?: number; burnCode?: number } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auto-edit-render-"));
  const input = path.join(dir, "input.mp4");
  fs.writeFileSync(input, "source");
  const calls: string[] = [];
  const deps: JoinDeps = {
    async run(args) {
      const out = args[args.length - 1];
      if (args.includes("-vf")) {
        calls.push("burn");
        const code = opts.burnCode ?? 0;
        if (code === 0) fs.writeFileSync(out, "burned");
        return { code, stderr: code === 0 ? "" : "burn failed" };
      }
      if (args.includes("-t")) {
        calls.push("trim");
        const code = opts.trimCode ?? 0;
        if (code === 0) fs.writeFileSync(out, "piece");
        return { code, stderr: code === 0 ? "" : "trim failed" };
      }
      // the concat join: copy attempt then (if needed) re-encode, exactly like a real download's join
      const isEncode = args.includes("libx264");
      calls.push(isEncode ? "join-encode" : "join-copy");
      const code = opts.joinCode ?? 0;
      if (code === 0) fs.writeFileSync(out, "joined");
      return { code, stderr: code === 0 ? "" : "join failed" };
    },
    probeDuration: () => 4,
    log: () => {},
  };
  return { dir, input, calls, deps };
}

test("no cut, no captions: the file is copied through unchanged, nothing is run", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const r = await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 4 }] }, output, h.dir, h.deps);
  assert.deepEqual(r, { cut: false, captioned: false });
  assert.deepEqual(h.calls, []);
  assert.equal(fs.readFileSync(output, "utf8"), "source");
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("a pause cut trims every kept range and joins them, writing the join's own output as the result", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const r = await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 4 }] }, output, h.dir, h.deps);
  assert.deepEqual(r, { cut: true, captioned: false });
  assert.deepEqual(h.calls, ["trim", "trim", "join-copy"]);
  assert.equal(fs.readFileSync(output, "utf8"), "joined");
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("captions alone (no cut) burn straight from the original file", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const assPath = path.join(h.dir, "captions.ass");
  fs.writeFileSync(assPath, "[Script Info]\n");
  const r = await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 4 }], assPath }, output, h.dir, h.deps);
  assert.deepEqual(r, { cut: false, captioned: true });
  assert.deepEqual(h.calls, ["burn"]);
  assert.equal(fs.readFileSync(output, "utf8"), "burned");
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("a cut AND captions run in order: trim, join, then burn from the joined file", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const assPath = path.join(h.dir, "captions.ass");
  fs.writeFileSync(assPath, "[Script Info]\n");
  const r = await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 4 }], assPath }, output, h.dir, h.deps);
  assert.deepEqual(r, { cut: true, captioned: true });
  assert.deepEqual(h.calls, ["trim", "trim", "join-copy", "burn"]);
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("negative control: today's own clip file is never written to — only the work dir and the output path are", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const before = fs.readFileSync(h.input, "utf8");
  await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 4 }] }, output, h.dir, h.deps);
  assert.equal(fs.readFileSync(h.input, "utf8"), before, "the original finished clip is untouched");
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("a failed trim throws a flagged error and never writes the output", async () => {
  const h = harness({ trimCode: 1 });
  const output = path.join(h.dir, "out.mp4");
  await assert.rejects(
    renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 4 }] }, output, h.dir, h.deps),
    (e: any) => e.autoEditFailed === true,
  );
  assert.equal(fs.existsSync(output), false);
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("a failed caption burn throws a flagged error", async () => {
  const h = harness({ burnCode: 1 });
  const output = path.join(h.dir, "out.mp4");
  const assPath = path.join(h.dir, "captions.ass");
  fs.writeFileSync(assPath, "[Script Info]\n");
  await assert.rejects(
    renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 4 }], assPath }, output, h.dir, h.deps),
    (e: any) => e.autoEditFailed === true,
  );
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("onStep fires once per active stage, in order, naming each as it starts", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const assPath = path.join(h.dir, "captions.ass");
  fs.writeFileSync(assPath, "[Script Info]\n");
  const seen: string[] = [];
  await renderAutoEdit(
    { file: h.input, keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 4 }], assPath },
    output,
    h.dir,
    h.deps,
    (label) => seen.push(label),
  );
  assert.deepEqual(seen, ["Cutting pauses", "Adding captions"]);
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("onStep is never called when there is nothing to do (no cut, no captions)", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const seen: string[] = [];
  await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 4 }] }, output, h.dir, h.deps, (label) => seen.push(label));
  assert.deepEqual(seen, []);
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("beforeCaptions runs after any cut but before captions burn, and its return value is what gets captioned", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const assPath = path.join(h.dir, "captions.ass");
  fs.writeFileSync(assPath, "[Script Info]\n");
  const transformed = path.join(h.dir, "transformed.mp4");
  const seen: string[] = [];
  const beforeCaptions = async (current: string) => {
    seen.push(`beforeCaptions:${path.basename(current)}`);
    fs.writeFileSync(transformed, "transformed");
    return transformed;
  };
  const spyRun = h.deps.run.bind(h.deps);
  const spiedArgs: string[][] = [];
  const spyDeps: JoinDeps = { ...h.deps, async run(args) { spiedArgs.push(args); return spyRun(args); } };
  await renderAutoEdit(
    { file: h.input, keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 4 }], assPath },
    output,
    h.dir,
    spyDeps,
    (label) => seen.push(`step:${label}`),
    beforeCaptions,
  );
  // The hook fired after the join (it saw the just-joined file), before the burn step started.
  assert.deepEqual(seen, ["step:Cutting pauses", "beforeCaptions:auto-edit-cut.mp4", "step:Adding captions"]);
  const burnCall = spiedArgs.find((a) => a.includes("-vf"))!;
  assert.equal(burnCall[burnCall.indexOf("-i") + 1], transformed, "captions burned onto the hook's output, not the joined file");
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("negative control for beforeCaptions: with no hook given, captions burn straight onto the cut file as before", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const assPath = path.join(h.dir, "captions.ass");
  fs.writeFileSync(assPath, "[Script Info]\n");
  const spiedArgs: string[][] = [];
  const spyRun = h.deps.run.bind(h.deps);
  const spyDeps: JoinDeps = { ...h.deps, async run(args) { spiedArgs.push(args); return spyRun(args); } };
  await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 1 }, { start: 1.5, end: 4 }], assPath }, output, h.dir, spyDeps);
  const burnCall = spiedArgs.find((a) => a.includes("-vf"))!;
  assert.equal(burnCall[burnCall.indexOf("-i") + 1], path.join(h.dir, "auto-edit-cut.mp4"));
  fs.rmSync(h.dir, { recursive: true, force: true });
});

test("a Windows-style path with a drive letter is escaped for the ass filter (colon doubled, backslashes forward)", async () => {
  const h = harness();
  const output = path.join(h.dir, "out.mp4");
  const assPath = "C:\\Users\\liam\\captions.ass";
  await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 4 }], assPath }, output, h.dir, h.deps);
  // Re-run with a spy to inspect the actual args passed to ffmpeg for the burn step.
  const seen: string[][] = [];
  const spyDeps: JoinDeps = {
    ...h.deps,
    async run(args) {
      seen.push(args);
      return h.deps.run(args);
    },
  };
  await renderAutoEdit({ file: h.input, keptRanges: [{ start: 0, end: 4 }], assPath }, output, h.dir, spyDeps);
  const burnCall = seen.find((a) => a.includes("-vf"))!;
  const vfArg = burnCall[burnCall.indexOf("-vf") + 1];
  assert.equal(vfArg, "ass=C\\:/Users/liam/captions.ass");
  fs.rmSync(h.dir, { recursive: true, force: true });
});
