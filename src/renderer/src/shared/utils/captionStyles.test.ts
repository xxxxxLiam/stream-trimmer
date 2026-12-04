/**
 * File: captionStyles.test.ts
 * Path: src/renderer/src/shared/utils/captionStyles.test.ts
 * Description: The saved caption styles and a campaign's caption limits: a good export becomes one named style
 *   (the same file again is the same style), a bad one gives the reader's sentence, the limits clamp, the example
 *   line follows the numbers, and a campaign keeps its own switch, style and limits (off by default).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { captionSampleExport } from "../../../../common/utils/captionLook.fixture";
import { GLOW_CAPTION_STYLE } from "../../../../common/utils/burnCaptionStyle";
import { createCampaign, normalizeCampaigns, updateCampaign } from "./campaigns";
import {
  CAPTION_EXAMPLE,
  GLOW_STYLE_ID,
  PURPLE_STYLE_ID,
  addCaptionStyle,
  burnStyleFor,
  captionCards,
  captionNameFromFile,
  captionStyleFor,
  captionStyleName,
  clampChars,
  clampWords,
  exampleChips,
  finalCutTitleSourceFor,
  normalizeCaptionStyles,
} from "./captionStyles";

const MOTI_FIXTURE = readFileSync(
  path.join(import.meta.dirname, "..", "..", "..", "..", "common", "utils", "__fixtures__", "moti", "purple-caption.moti"),
  "utf8",
);

const ids = () => "c-1";

test("a Final Cut export with a caption becomes a style named from the file, and the same file again is the same style", () => {
  const a = addCaptionStyle([], { fileName: "Glow.fcpxml", text: captionSampleExport() }, 5, ids);
  assert.ok(a.ok);
  if (!a.ok) return;
  assert.equal(a.saved.name, "Glow");
  if (a.saved.kind === "moti") return;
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

test("a malformed saved Motion style is dropped, a good one is kept", () => {
  const okMoti = { id: "c-1", name: "A", kind: "moti", addedAt: 1, burnStyle: { ...GLOW_CAPTION_STYLE, id: "c-1" } };
  const badMoti = { id: "c-2", name: "B", kind: "moti", addedAt: 1, burnStyle: { id: "c-2" } };
  const normalized = normalizeCaptionStyles([okMoti, badMoti]);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].id, "c-1");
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

test("the cards are the two built-in looks first, then every uploaded style; the chosen one is named", () => {
  const saved = [{ id: "c-1", name: "Neon" }];
  assert.deepEqual(captionCards([]), [{ id: GLOW_STYLE_ID, name: "Glow Caption" }, { id: PURPLE_STYLE_ID, name: "Purple Caption" }]);
  assert.deepEqual(captionCards(saved).map((c) => c.name), ["Glow Caption", "Purple Caption", "Neon"]);
  assert.equal(captionStyleName(GLOW_STYLE_ID, saved), "Glow Caption");
  assert.equal(captionStyleName("c-1", saved), "Neon");
  assert.equal(captionStyleName("c-gone", saved), null);
  assert.equal(captionStyleName(undefined, saved), null);
});

test("a Motion template becomes a style read off the file itself, not off an applied Final Cut title — and the same file again is the same style", () => {
  const a = addCaptionStyle([], { fileName: "Dr. Shadee Clips Subtitles.moti", text: MOTI_FIXTURE }, 5, ids);
  assert.ok(a.ok);
  if (!a.ok) return;
  assert.equal(a.saved.name, "Dr. Shadee Clips Subtitles");
  assert.equal(a.saved.kind, "moti");
  if (a.saved.kind !== "moti") return;
  assert.equal(a.saved.burnStyle.fontColor, "#7A3D88");
  assert.equal(a.saved.burnStyle.fontFamily, "Avenir Next Condensed Bold");
  const b = addCaptionStyle(a.styles, { fileName: "Dr. Shadee Clips Subtitles copy.moti", text: MOTI_FIXTURE }, 6, () => "c-2");
  assert.ok(b.ok);
  if (!b.ok) return;
  assert.equal(b.styles.length, 1, "re-adding the same template doesn't duplicate it");
  assert.equal(b.saved.id, a.saved.id);
});

test("burnStyleFor: Purple Caption and an uploaded Motion style both burn their own look; an uploaded Final Cut style and an unknown id fall back to Glow Caption", () => {
  const added = addCaptionStyle([], { fileName: "Mine.moti", text: MOTI_FIXTURE }, 5, ids);
  assert.ok(added.ok);
  if (!added.ok) return;
  const fcp = addCaptionStyle([], { fileName: "Glow.fcpxml", text: captionSampleExport() }, 5, () => "c-fcp");
  assert.ok(fcp.ok);
  if (!fcp.ok) return;
  assert.equal(burnStyleFor(PURPLE_STYLE_ID, []).id, "purple-caption");
  assert.equal(burnStyleFor("c-1", added.styles).fontColor, "#7A3D88");
  assert.equal(burnStyleFor("c-fcp", fcp.styles).id, GLOW_CAPTION_STYLE.id, "an uploaded Final Cut style has no burned-in look of its own, same as before .moti import existed");
  assert.equal(burnStyleFor("gone", []).id, GLOW_CAPTION_STYLE.id);
  assert.equal(burnStyleFor(undefined, []).id, GLOW_CAPTION_STYLE.id);
});

test("captionStyleFor: a real uploaded Final Cut style comes back for FCPXML titles; a Motion template or an unknown id comes back undefined (never fabricated)", () => {
  const added = addCaptionStyle([], { fileName: "Mine.moti", text: MOTI_FIXTURE }, 5, ids);
  assert.ok(added.ok);
  if (!added.ok) return;
  const fcp = addCaptionStyle([], { fileName: "Glow.fcpxml", text: captionSampleExport() }, 5, () => "c-fcp");
  assert.ok(fcp.ok);
  if (!fcp.ok) return;
  assert.equal(captionStyleFor("c-fcp", fcp.styles)?.version, fcp.saved.kind !== "moti" ? fcp.saved.style.version : undefined);
  assert.equal(captionStyleFor("c-1", added.styles), undefined, "a Motion-template style has no Final Cut title XML of its own");
  assert.equal(captionStyleFor(GLOW_STYLE_ID, []), undefined, "a built-in look is never fabricated into a Final Cut style");
  assert.equal(captionStyleFor("gone", fcp.styles), undefined);
  assert.equal(captionStyleFor(undefined, fcp.styles), undefined);
});

test("finalCutTitleSourceFor: Glow Caption (Clipr's one real shipped built-in) and an unknown/unset id use Glow's real exported effect; Purple Caption gets no synthesized title at all (Liam doesn't want it built in)", () => {
  const purple = finalCutTitleSourceFor(PURPLE_STYLE_ID, []);
  assert.equal(purple, undefined, "Purple Caption is not a built-in Final Cut title any more — only .srt unless Liam uploads a real export");
  const glow = finalCutTitleSourceFor(GLOW_STYLE_ID, []);
  assert.equal(glow?.kind, "glow");
  assert.equal(glow?.burnStyle.id, GLOW_CAPTION_STYLE.id);
  const unknown = finalCutTitleSourceFor("gone", []);
  assert.equal(unknown?.kind, "glow");
  const none = finalCutTitleSourceFor(undefined, []);
  assert.equal(none?.kind, "glow");
});

test("finalCutTitleSourceFor: a saved .moti style with a kept file name points at it; one saved before file names were kept falls back to Basic Title with its own look", () => {
  const added = addCaptionStyle([], { fileName: "My Template.moti", text: MOTI_FIXTURE }, 5, ids);
  assert.ok(added.ok);
  if (!added.ok) return;
  const withFile = finalCutTitleSourceFor("c-1", added.styles);
  assert.equal(withFile?.kind, "moti");
  if (withFile?.kind === "moti") {
    assert.equal(withFile.templateFileName, "My Template.moti");
    assert.equal(withFile.burnStyle.fontColor, "#7A3D88");
  }
  const noFileNameSaved = normalizeCaptionStyles([{ id: "c-old", name: "Old", kind: "moti", addedAt: 1, burnStyle: { ...GLOW_CAPTION_STYLE, id: "c-old" } }]);
  const fallback = finalCutTitleSourceFor("c-old", noFileNameSaved);
  assert.equal(fallback?.kind, "basic", "never guesses a file name that was never actually recorded");
  assert.equal(fallback?.burnStyle.id, "c-old");
});

test("a malformed Motion template is refused with a plain-words message, not accepted as a blank style", () => {
  const bad = addCaptionStyle([], { fileName: "x.moti", text: "<!DOCTYPE ozxmlscene><ozml></ozml>" });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.match(bad.message, /Motion template/);
});
