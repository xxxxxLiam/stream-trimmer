#!/usr/bin/env node
/**
 * File: script-cuts-e2e.cjs
 * Path: audit/harness/script-cuts-e2e.cjs
 * Description: Script-cut plan §4 "end to end". Boots the real packaged-shape app (needs `npm run build`
 *   and the engine/main bundles in out/), with a banked moment whose section carries a script, a stubbed
 *   yt-dlp and a stubbed whisper-cli that returns scripted word times. Presses the bottom Clip with the
 *   moment loaded, destination Final Cut, then reads the .fcpxml the app wrote: the pieces, the captions
 *   and the DTD. Run it twice over: once with the script (expected: only the script's words) and once
 *   without (the control: the same stub words give pauses cut and every word captioned).
 *
 *   xvfb-run -a --server-args="-screen 0 1440x900x24" node audit/harness/script-cuts-e2e.cjs
 *
 *   Not covered, on purpose: real whisper (the stub answers), real YouTube, real Final Cut (Mac pass).
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const { launchApp } = require("./app.cjs");

const REPO = path.resolve(__dirname, "..", "..");
const DTD = path.join(REPO, "src/renderer/src/shared/utils/fixtures/fcpxml-1.10.dtd");

// Words in the clip file's own time: chatter, a filler, the script's words, then an aside.
const WORDS = [
  ["hello", 0.2, 0.5], ["there", 0.5, 0.9],
  ["so", 1.7, 2.0], ["the", 2.0, 2.3], ["um", 2.4, 2.6],
  ["plan", 3.0, 3.5], ["works", 3.6, 4.0], ["well", 4.1, 4.5],
  ["anyway", 5.0, 5.5], ["honestly", 5.5, 6.0],
].map(([text, start, end]) => ({ text, start, end }));

function makeStub(root) {
  execFileSync("node", [path.join(__dirname, "make-stub-root.cjs"), root], { stdio: "ignore" });
  fs.copyFileSync(path.join(REPO, "audit/fixtures/fixture.mp4"), path.join(root, "fixture.mp4"));
  fs.mkdirSync(path.join(root, "resources/models"), { recursive: true });
  for (const m of ["ggml-base.en-q5_1.bin", "ggml-silero-v5.1.2.bin"]) fs.writeFileSync(path.join(root, "resources/models", m), "stub");
  const stubPath = path.join(root, "stub.json");
  const stub = JSON.parse(fs.readFileSync(stubPath, "utf8"));
  stub.info.duration = 30;
  fs.writeFileSync(stubPath, JSON.stringify(stub, null, 2));
  fs.writeFileSync(path.join(root, "whisper.json"), JSON.stringify(WORDS));
  const bin = path.join(root, "resources/bin/whisper-cli");
  fs.writeFileSync(bin, `#!/usr/bin/env node
const fs = require("fs"), path = require("path");
const a = process.argv, of = a[a.indexOf("-of") + 1];
const root = path.resolve(__dirname, "..", "..");
const words = JSON.parse(fs.readFileSync(path.join(root, "whisper.json"), "utf8"));
fs.appendFileSync(path.join(root, "whisper-calls.log"), JSON.stringify(a.slice(2)) + "\\n");
const ms = (s) => Math.round(s * 1000);
fs.writeFileSync(of + ".json", JSON.stringify({ transcription: words.map((w) => ({ text: " " + w.text, offsets: { from: ms(w.start), to: ms(w.end) }, tokens: [{ text: " " + w.text, offsets: { from: ms(w.start), to: ms(w.end) } }] })) }));
`);
  fs.chmodSync(bin, 0o755);
}

const sec = (v) => { const m = /^(\d+)(?:\/(\d+))?s$/.exec(v); return Number(m[1]) / Number(m[2] || 1); };

async function run(label, withScript) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `sc-${label}-`));
  const stub = path.join(root, "stub");
  const clips = path.join(root, "Clips");
  const data = path.join(root, "Data");
  for (const d of [stub, clips, data]) fs.mkdirSync(d);
  makeStub(stub);
  const camp = { id: "c-e2e", name: "E2E", targetMinSec: 5, targetMaxSec: 60, hardMaxSec: 120, clipIdPattern: "{prefix}-{videoId}-{nn}", prefix: "E2", clipsDir: clips, dataDir: data, usedRanges: {}, dailyQuota: 3, captionsOn: true, pauseSetting: "natural" };
  const segment = { start: 8, end: 20, ...(withScript ? { script: "so the plan works well" } : {}) };
  const bank = { "c-e2e": { stub0000001: [{ id: "B01", label: "Scripted hook", status: "banked", segments: [segment], ...(withScript ? { hook: "He waited ten years" } : {}) }] } };
  const a = await launchApp({ label: `script-cuts-${label}`, cwd: stub, seed: { "clipper.dataDirConfirmed": true, "clipper.clipDestination": "finalcut", "clipper.campaigns": [camp], "clipper.activeCampaign": "c-e2e", "clipper.bank": bank, "clipper.clipsDir": clips, "clipper.dataDir": data, "clipper.saveDir": clips } });
  try {
    await a.win.waitForTimeout(5000);
    const box = a.win.locator("#ui-topbar-link, #ui-cold-start-link").first();
    await box.fill("https://www.youtube.com/watch?v=stub0000001");
    await box.press("Enter");
    await a.win.waitForTimeout(8000);
    await a.win.click('button:has-text("Turn off tips")').catch(() => undefined);
    await a.win.waitForTimeout(500);
    await a.win.click("text=Scripted hook");
    await a.win.waitForTimeout(1500);
    await a.win.click("#ui-cut");
    let saved = false;
    for (let i = 0; i < 60 && !saved; i++) {
      await a.win.waitForTimeout(1000);
      saved = await a.win.evaluate(() => /Clip saved/.test(document.body.innerText));
    }
    assert.ok(saved, "the clip was saved");
    let file;
    for (let i = 0; i < 20 && !file; i++) {
      file = fs.readdirSync(clips).find((f) => f.endsWith(".fcpxml"));
      if (!file) await a.win.waitForTimeout(500);
    }
    assert.ok(file, `an .fcpxml was written (${fs.readdirSync(clips)})`);
    const xmlPath = path.join(clips, file);
    const xml = fs.readFileSync(xmlPath, "utf8");
    const py = `
import sys,json,xml.etree.ElementTree as E
r=E.fromstring(sys.stdin.buffer.read())
pieces=[[c.get('start'),c.get('duration')] for c in r.iter('asset-clip') if c.get('offset') is not None]
titles=[' '.join(''.join(t.itertext()).split()) for t in r.iter('title')]
print(json.dumps({'pieces':pieces,'titles':titles,'hookBox':[t.get('name') for t in r.iter('title') if any(ts.get('backgroundColor') for ts in t.iter('text-style'))],'markers':[m.get('value') for m in r.iter('marker')]}))`;
    const tree = JSON.parse(execFileSync("python3", ["-I", "-c", py], { input: xml, encoding: "utf8" }));
    const lint = spawnSync("xmllint", ["--noout", "--dtdvalid", DTD, "-"], { input: xml.replace(/<fcpxml version="[\d.]+">/, '<fcpxml version="1.10">'), encoding: "utf8" });
    return { tree, dtd: lint.status === 0 ? "" : lint.stderr, calls: fs.readFileSync(path.join(stub, "whisper-calls.log"), "utf8").trim().split("\n").length, logs: a.logs };
  } finally {
    await a.close();
  }
}

(async () => {
  const scripted = await run("scripted", true);
  console.log("scripted:", JSON.stringify(scripted.tree), "whisper runs:", scripted.calls);
  // Frames at 25 fps: "so" 1.7 less the 0.15 lead = 1.55 -> frame 38 (floor); the piece ends where the cut "um" starts, 2.4 (frame 60);
  // "plan" 3.0 less the 0.1 pad = 2.9 -> frame 72; "well" ends 4.5 plus the 0.3 tail = 4.8 -> frame 120.
  const t = scripted.tree;
  assert.equal(t.pieces.length, 2, JSON.stringify(t.pieces));
  const [a, b] = t.pieces.map(([s, d]) => ({ start: sec(s), end: sec(s) + sec(d) }));
  assert.ok(Math.abs(a.start - 1.52) < 0.045 && Math.abs(a.end - 2.4) < 0.045, JSON.stringify(a));
  assert.ok(Math.abs(b.start - 2.88) < 0.045 && Math.abs(b.end - 4.8) < 0.045, JSON.stringify(b));
  assert.deepEqual(t.titles, ["so the", "He waited ten years", "plan works well"], "captions are the script's words only, and the hook is one extra title on the first piece");
  assert.equal(t.hookBox.length, 1, "one white-box title");
  assert.match(t.hookBox[0], /^Hook/);
  assert.equal(scripted.dtd, "", scripted.dtd);
  assert.equal(scripted.calls, 1, "whisper ran once on the clip");

  const plain = await run("plain", false);
  console.log("plain (control):", JSON.stringify(plain.tree));
  assert.ok(plain.tree.titles.join(" ").includes("hello there") && plain.tree.titles.join(" ").includes("anyway"), "without a script every spoken word is captioned");
  assert.notDeepEqual(plain.tree.pieces, t.pieces, "the control is cut differently");
  assert.equal(plain.tree.hookBox.length, 0, "the control has no hook, so no white box");
  assert.equal(plain.dtd, "", plain.dtd);
  console.log("OK: script cut end to end, control differs");
})().catch((e) => { console.error(e); process.exit(1); });
