/**
 * File: SettingsAutoEdit.test.tsx
 * Path: src/renderer/src/features/settings/components/SettingsAutoEdit.test.tsx
 * Description: The Auto-edit row and page (canvas 03.8.1, 03.8.2): the row's summary for every combination, its place
 *   above Export settings, the page's rows and what they write to the campaign, and that a campaign that never turned
 *   anything on stores nothing new (the golden rule).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import SettingsAutoEdit, { type SettingsAutoEditProps } from "./SettingsAutoEdit";
import SettingsCampaign, { type SettingsCampaignProps } from "./SettingsCampaign";
import { autoEditSummary, lookSummary } from "../utils/autoEdit";
import { createCampaign, normalizeCampaigns, updateCampaign } from "../../../shared/utils/campaigns";

const noop = () => {};
const page: SettingsAutoEditProps = {
  campaignName: "Acme",
  pause: "off",
  captions: false,
  zooms: false,
  vertical: false,
  look: "No caption style yet · 16 letters · 3 words",
  onPause: noop,
  onCaptions: noop,
  onZooms: noop,
  onVertical: noop,
  onBack: noop,
  onClose: noop,
};
const html = (p: Partial<SettingsAutoEditProps>) => renderToStaticMarkup(<SettingsAutoEdit {...page} {...p} />);

test("the row summary lists what is on, Vertical last, and says Off when nothing is", () => {
  assert.equal(autoEditSummary({}), "Off");
  assert.equal(autoEditSummary({ pauseSetting: "natural", captionsOn: true, zoomsOn: true }), "Natural pauses · Captions · Zooms");
  assert.equal(autoEditSummary({ pauseSetting: "tight" }), "Tight pauses");
  assert.equal(autoEditSummary({ captionsOn: true, zoomsOn: true, verticalOn: true, pauseSetting: "natural" }), "Natural pauses · Captions · Zooms · Vertical");
  assert.equal(autoEditSummary({ verticalOn: true }), "Vertical");
});

test("the look line names the style, letters and words", () => {
  assert.equal(lookSummary("Glow Caption", 16, 3), "Glow Caption · 16 letters · 3 words");
  assert.equal(lookSummary(null, undefined, undefined), "No caption style yet · 16 letters · 3 words");
  assert.equal(lookSummary("Glow Caption", 99, 1), "Glow Caption · 40 letters · 1 word");
});

test("the campaign page shows the Auto-edit row just above Export settings, with its summary", () => {
  const base = {
    name: "Acme", prefs: { languages: ["original"] }, dubs: [], quota: 3, onQuota: noop, folderLabel: "Clipr/Acme", lengthRule: {}, onLengthRule: noop,
    editor: { label: "Final Cut Pro", summary: "x", onOpen: noop }, onPatch: noop, onToggleLanguage: noop, onOpenFolder: noop, onChangeFolder: async () => null,
    onRename: () => [], confirmingDelete: false, onDelete: noop, onBack: noop, onClose: noop,
  };
  const props = { ...base, autoEdit: { summary: "Natural pauses · Captions", onOpen: noop } } as SettingsCampaignProps;
  const h = renderToStaticMarkup(<SettingsCampaign {...props} />);
  assert.match(h, /aria-label="Auto-edit for Acme"/);
  assert.match(h, />Natural pauses · Captions</);
  assert.ok(h.indexOf("Auto-edit for Acme") < h.indexOf("Export settings"), "above Export settings");
  assert.ok(h.indexOf("Auto-edit for Acme") > h.indexOf("Open the Acme folder"), "below Folder");
});

test("the page: Cut pauses Off / Natural / Tight, Captions, Look, Zooms, Vertical 9:16, all off by default", () => {
  const h = html({});
  for (const t of ["Cut pauses", "Off", "Natural", "Tight", "Captions", "Words timed to the speech, in your look", "Look", "Zooms", "A punch-in at the start of a sentence", "Vertical 9:16", "Follows the speaker"]) {
    assert.ok(h.includes(t), t);
  }
  assert.match(h, /role="radio" aria-checked="true"[^>]*>Off</);
  assert.equal((h.match(/role="switch" aria-checked="false"/g) ?? []).length, 3);
  assert.doesNotMatch(h, /role="switch" aria-checked="true"/);
  assert.match(h, /aria-label="Back to Acme"/);
});

test("the page shows what is on", () => {
  const h = html({ pause: "tight", captions: true, zooms: true, vertical: true });
  assert.match(h, /role="radio" aria-checked="true"[^>]*>Tight</);
  assert.equal((h.match(/role="switch" aria-checked="true"/g) ?? []).length, 3);
});

test("the look line is a button to the Captions tab only when that tab can be opened", () => {
  assert.doesNotMatch(html({}), /Opens the Captions tab/);
  assert.match(html({ onOpenLook: noop }), /aria-label="Look: No caption style yet · 16 letters · 3 words\. Opens the Captions tab"/);
  assert.doesNotMatch(html({}), /Style|Characters|stepper/);
});

test("the settings drawer writes pauseSetting, captionsOn, zoomsOn and verticalOn, and an Off choice removes them", () => {
  const src = readFileSync(join(process.cwd(), "src/renderer/src/features/settings/components/SettingsDrawer.tsx"), "utf8");
  assert.match(src, /onPause=\{\(pause\) => c\.campaigns\.update\(campaign\.id, \{ pauseSetting: pause === "off" \? undefined : pause \}\)\}/);
  assert.match(src, /onCaptions=\{\(\) => c\.campaigns\.update\(campaign\.id, \{ captionsOn: campaign\.captionsOn === true \? undefined : true \}\)\}/);
  assert.match(src, /onZooms=\{\(\) => c\.campaigns\.update\(campaign\.id, \{ zoomsOn: campaign\.zoomsOn === true \? undefined : true \}\)\}/);
  assert.match(src, /onVertical=\{\(\) => c\.campaigns\.update\(campaign\.id, \{ verticalOn: campaign\.verticalOn === true \? undefined : true \}\)\}/);
  assert.match(src, /view\.kind === "autoedit" && campaign/);
  assert.match(src, /autoEdit=\{\{ summary: autoEditSummary\(campaign\), onOpen: \(\) => c\.setView\(\{ kind: "autoedit", id: campaign\.id \}\) \}\}/);
});

test("zoomsOn and verticalOn are stored per campaign only when true, and an untouched campaign stores neither", () => {
  const a = createCampaign([], { name: "Acme" });
  const b = createCampaign(a.campaigns, { name: "Nova" });
  const raw = JSON.stringify(b.campaigns);
  assert.doesNotMatch(raw, /zoomsOn|verticalOn|pauseSetting|captionsOn/);
  const next = updateCampaign(b.campaigns, a.campaign.id, { zoomsOn: true, verticalOn: true });
  const back = normalizeCampaigns(JSON.parse(JSON.stringify(next)));
  assert.deepEqual([back[0].zoomsOn, back[0].verticalOn, back[1].zoomsOn, back[1].verticalOn], [true, true, undefined, undefined]);
  const off = normalizeCampaigns([{ ...back[0], zoomsOn: false, verticalOn: "yes" }]);
  assert.deepEqual([off[0].zoomsOn, off[0].verticalOn], [undefined, undefined]);
});

test("the master switch: on shows the whole page, off shows only the switch; no switch is drawn unless the page is given one", () => {
  assert.doesNotMatch(html({}), /Turn off to send clips untouched/, "without onEnabled there is no master row");
  const on = html({ enabled: true, onEnabled: noop });
  assert.match(on, /Auto-edit/);
  assert.match(on, /Cut pauses/);
  assert.equal((on.match(/role="switch" aria-checked="true"/g) ?? []).length, 1);
  const off = html({ enabled: false, onEnabled: noop, pause: "tight", captions: true, zooms: true, vertical: true });
  assert.match(off, /role="switch" aria-checked="false"/);
  assert.match(off, /Off: your clips are sent as they are/);
  assert.doesNotMatch(off, /Cut pauses|Zooms|Vertical 9:16|Captions/);
});

test("the master switch is stored only when off, keeps the toggles underneath, and the summary says Off", () => {
  assert.equal(autoEditSummary({ pauseSetting: "tight", captionsOn: true, autoEditOff: true }), "Off");
  assert.equal(autoEditSummary({ pauseSetting: "tight", captionsOn: true }), "Tight pauses · Captions");
  const made = createCampaign([], { name: "Acme" });
  const id = made.campaign.id;
  const off = updateCampaign(updateCampaign(made.campaigns, id, { pauseSetting: "tight", captionsOn: true }), id, { autoEditOff: true });
  const stored = normalizeCampaigns(JSON.parse(JSON.stringify(off)))[0];
  assert.equal(stored.autoEditOff, true);
  assert.equal(stored.pauseSetting, "tight", "the toggles keep their values");
  const back = normalizeCampaigns(JSON.parse(JSON.stringify(updateCampaign(off, id, { autoEditOff: undefined }))))[0];
  assert.equal("autoEditOff" in back, false, "back on stores nothing");
});

test("the drawer wires the master switch to the campaign", () => {
  const src = readFileSync(join(process.cwd(), "src/renderer/src/features/settings/components/SettingsDrawer.tsx"), "utf8");
  assert.match(src, /onEnabled=\{\(\) => c\.campaigns\.update\(campaign\.id, \{ autoEditOff: campaign\.autoEditOff === true \? undefined : true \}\)\}/);
});
