/**
 * File: captionStyles.test.ts
 * Path: src/renderer/src/shared/utils/captionStyles.test.ts
 * Description: The saved caption styles and a campaign's caption limits: a good export becomes one named style
 *   (the same file again is the same style), a bad one gives the reader's sentence, the limits clamp, the example
 *   line follows the numbers, and a campaign keeps its own switch, style and limits (off by default).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { captionSampleExport } from "../../../../common/utils/captionLook.fixture";
import { createCampaign, normalizeCampaigns, updateCampaign } from "./campaigns";
import { CAPTION_EXAMPLE, GLOW_STYLE_ID, addCaptionStyle, captionCards, captionNameFromFile, captionStyleName, clampChars, clampWords, exampleChips, normalizeCaptionStyles } from "./captionStyles";

const ids = () => "c-1";

test("a Final Cut export with a caption becomes a style named from the file, and the same file again is the same style", () => {
  const a = addCaptionStyle([], { fileName: "Glow.fcpxml", text: captionSampleExport() }, 5, ids);
  assert.ok(a.ok);
  if (!a.ok) return;
  assert.equal(a.saved.name, "Glow");
  assert.deepEqual(a.saved.style.found, ["Glow Caption, Avenir Next Condensed"]);
  const b = addCaptionStyle(a.styles, { fileName: "Glow copy.fcpxml", text: captionSampleExport() }, 6, () => "c-2");
  assert.ok(b.ok);
  if (!b.ok) return;
  assert.equal(b.styles.length, 1);
  assert.equal(b.saved.id, "c-1");
});

test("a file that is not a caption export gives the reader's one sentence, and a huge file is refused", () => {
  const bad = addCaptionStyle([], { fileName: "x.txt", text: "hello" });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.match(bad.message, /Final Cut XML export/);
  const big = addCaptionStyle([], { fileName: "x.xml", text: captionSampleExport(), size: 6 * 1024 * 1024 });
  assert.equal(big.ok, false);
});

test("file names: extension and ' copy' go, a bare app name says nothing", () => {
  assert.equal(captionNameFromFile("Neon pop copy 2.fcpxml"), "Neon pop");
  assert.equal(captionNameFromFile("TextEdit.rtf"), "My caption style");
});

test("limits clamp: characters 6 to 40 (16 by default), words 1 to 6 (3 by default)", () => {
  assert.equal(clampChars(undefined), 16);
  assert.equal(clampChars(2), 6);
  assert.equal(clampChars(99), 40);
  assert.equal(clampWords(undefined), 3);
  assert.equal(clampWords(0), 1);
  assert.equal(clampWords(9), 6);
});

test("the example line is split by the real splitter and changes with the numbers", () => {
  const def = exampleChips(undefined, undefined);
  assert.equal(def.join(" "), CAPTION_EXAMPLE);
  assert.ok(def.every((c) => c.length <= 16 || !c.includes(" ")), "no caption passes 16 characters");
  const wide = exampleChips(40, 6);
  assert.ok(wide.length < def.length, "more room means fewer captions");
  assert.notDeepEqual(exampleChips(40, 1), wide, "words still caps the group even with room to spare in chars");
});

test("a malformed saved style is dropped, a good one is kept", () => {
  const ok = { id: "c-1", name: "A", addedAt: 1, style: { version: "1.13", effect: "e", title: "t", role: "r", lane: "1", found: ["x"] } };
  assert.equal(normalizeCaptionStyles([ok, { id: "c-2", name: "B" }, "x"]).length, 1);
  assert.deepEqual(normalizeCaptionStyles("nope"), []);
});

test("captions are off by default and every setting is kept per campaign", () => {
  const made = createCampaign([], { name: "Acme" });
  const two = createCampaign(made.campaigns, { name: "Nova" });
  assert.equal(two.campaign.captionsOn, undefined);
  const next = updateCampaign(two.campaigns, made.campaign.id, { captionsOn: true, captionStyleId: "c-1", captionChars: 20, captionWords: 4 });
  const back = normalizeCampaigns(JSON.parse(JSON.stringify(next)));
  const acme = back.find((c) => c.name === "Acme")!;
  const nova = back.find((c) => c.name === "Nova")!;
  assert.deepEqual([acme.captionsOn, acme.captionStyleId, acme.captionChars, acme.captionWords], [true, "c-1", 20, 4]);
  assert.deepEqual([nova.captionsOn, nova.captionStyleId, nova.captionChars, nova.captionWords], [undefined, undefined, undefined, undefined]);
  const wild = normalizeCampaigns([{ ...acme, captionChars: 500, captionWords: -3 }]);
  assert.deepEqual([wild[0].captionChars, wild[0].captionWords], [40, 1]);
});

test("the cards are Glow Caption first, then every uploaded style; the chosen one is named", () => {
  const saved = [{ id: "c-1", name: "Neon" }];
  assert.deepEqual(captionCards([]), [{ id: GLOW_STYLE_ID, name: "Glow Caption" }]);
  assert.deepEqual(captionCards(saved).map((c) => c.name), ["Glow Caption", "Neon"]);
  assert.equal(captionStyleName(GLOW_STYLE_ID, saved), "Glow Caption");
  assert.equal(captionStyleName("c-1", saved), "Neon");
  assert.equal(captionStyleName("c-gone", saved), null);
  assert.equal(captionStyleName(undefined, saved), null);
});
