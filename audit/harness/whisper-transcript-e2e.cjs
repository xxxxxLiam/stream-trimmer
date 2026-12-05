#!/usr/bin/env node
/**
 * File: whisper-transcript-e2e.cjs
 * Path: audit/harness/whisper-transcript-e2e.cjs
 * Description: Script-cut plan §3 step 0 end to end. Boots the real packaged-shape app (needs `npm run build`
 *   and the engine/main bundles in out/) with a stubbed yt-dlp (YouTube's own transcript says "youtube
 *   caption only"; the audio download writes the fixture) and a stubbed whisper-cli that answers fixed
 *   words. Opens a video and checks the Transcript tab ends up showing the WHISPER words, not YouTube's,
 *   in phrase lines. Control: with the whisper program missing, the tab keeps YouTube's transcript and says why.
 *
 *   xvfb-run -a --server-args="-screen 0 1440x900x24" node audit/harness/whisper-transcript-e2e.cjs
 *
 *   Not covered, on purpose: real whisper, real YouTube, the 574 MB model download (Mac checks).
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { launchApp } = require("./app.cjs");

const REPO = path.resolve(__dirname, "..", "..");
const WORDS = [["welcome", 0.2, 0.6], ["to", 0.6, 0.8], ["the", 0.8, 1.0], ["whisper", 1.0, 1.5], ["transcript", 1.5, 2.2], ["and", 3.2, 3.4], ["here", 3.4, 3.8], ["is", 3.8, 3.9], ["more", 3.9, 4.4]].map(([text, start, end]) => ({ text, start, end }));
const VTT = "WEBVTT\n\n00:00:00.000 --> 00:00:04.000\nyoutube caption only\n";

function makeStub(root, withWhisper) {
  execFileSync("node", [path.join(__dirname, "make-stub-root.cjs"), root], { stdio: "ignore" });
  fs.copyFileSync(path.join(REPO, "audit/fixtures/fixture.mp4"), path.join(root, "fixture.mp4"));
  fs.mkdirSync(path.join(root, "resources/models"), { recursive: true });
  for (const m of ["ggml-base.en-q5_1.bin", "ggml-silero-v5.1.2.bin"]) fs.writeFileSync(path.join(root, "resources/models", m), "stub");
  const stubPath = path.join(root, "stub.json");
  const stub = JSON.parse(fs.readFileSync(stubPath, "utf8"));
  stub.info.duration = 30;
  stub.vtt = VTT;
  stub.writeMedia = true;
  fs.writeFileSync(stubPath, JSON.stringify(stub, null, 2));
  fs.writeFileSync(path.join(root, "whisper.json"), JSON.stringify(WORDS));
  const bin = path.join(root, "resources/bin/whisper-cli");
  if (!withWhisper) { fs.rmSync(bin, { force: true }); return; }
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

async function run(label, withWhisper) {
  // Finished transcripts are cached by video in the temp folder; a stale one would hide the run.
  for (const f of fs.readdirSync(os.tmpdir())) if (f.startsWith("ytwhisper-")) fs.rmSync(path.join(os.tmpdir(), f), { force: true });
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `wt-${label}-`));
  const stub = path.join(root, "stub");
  const data = path.join(root, "Data");
  const clips = path.join(root, "Clips");
  for (const d of [stub, data, clips]) fs.mkdirSync(d);
  makeStub(stub, withWhisper);
  const camp = { id: "c-e2e", name: "E2E", targetMinSec: 5, targetMaxSec: 60, hardMaxSec: 120, clipIdPattern: "{prefix}-{videoId}-{nn}", prefix: "E2", clipsDir: clips, dataDir: data, usedRanges: {}, dailyQuota: 3 };
  const a = await launchApp({ label: `whisper-transcript-${label}`, cwd: stub, seed: { "clipper.dataDirConfirmed": true, "clipper.campaigns": [camp], "clipper.activeCampaign": "c-e2e", "clipper.clipsDir": clips, "clipper.dataDir": data, "clipper.saveDir": clips } });
  try {
    await a.win.waitForTimeout(5000);
    const box = a.win.locator("#ui-topbar-link, #ui-cold-start-link").first();
    await box.fill("https://www.youtube.com/watch?v=stub0000001");
    await box.press("Enter");
    await a.win.waitForTimeout(6000);
    await a.win.click('button:has-text("Turn off tips")').catch(() => undefined);
    await a.win.getByRole("tab", { name: "Transcript" }).first().click().catch(() => undefined);
    let text = "";
    for (let i = 0; i < 40; i++) {
      await a.win.waitForTimeout(1000);
      text = await a.win.evaluate(() => document.body.innerText);
      if (withWhisper ? /whisper transcript/i.test(text) : /youtube caption only/.test(text) && /did not work/.test(text)) break;
    }
    const status = await a.win.evaluate(async () => {
      try { return await (await fetch("/api/whisper-transcript?videoId=stub0000001")).text(); } catch (e) { return String(e); }
    });
    console.log(label, "status:", status.slice(0, 300));
    const calls = fs.existsSync(path.join(stub, "whisper-calls.log")) ? fs.readFileSync(path.join(stub, "whisper-calls.log"), "utf8").trim().split("\n").length : 0;
    return { text, calls, logs: a.logs };
  } finally {
    await a.close();
  }
}

(async () => {
  const on = await run("whisper", true);
  assert.match(on.text, /welcome to the whisper transcript/i, "the tab shows whisper's words in a phrase line");
  assert.match(on.text, /smaller one for now/, "the tab says the bigger model was not available and the smaller one was used");
  assert.doesNotMatch(on.text, /youtube caption only/, "YouTube's transcript was replaced");
  assert.equal(on.calls, 1, "whisper ran once, on the whole video's audio");
  const off = await run("control", false);
  console.log(String(Array.isArray(off.logs) ? off.logs.join("\n") : off.logs).split("\n").filter((l) => /whisper|transcript|model/i.test(l)).slice(0, 12).join("\n"));
  assert.match(off.text, /youtube caption only/, "control: without whisper the tab keeps YouTube's transcript");
  assert.doesNotMatch(off.text, /welcome to the whisper transcript/i);
  assert.match(off.text, /own transcript did not work/, "and says Clipr's own transcript did not work");
  console.log("OK: whisper transcript replaces YouTube's; control keeps it");
})().catch((e) => { console.error(e); process.exit(1); });
